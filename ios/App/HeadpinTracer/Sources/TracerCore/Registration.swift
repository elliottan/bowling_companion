import Foundation

// Carrying the calibration from the calibration frame to every other frame:
// `registration.ts`, ported to the same arithmetic. Read the comments there
// for why each step is what it is; the ones here say only where the port
// differs. It differs in three ways, none on purpose in what it measures:
// the patches of a frame are matched side by side on every core (each
// patch's match is its own, so the order of the results is the same), the
// sines, cosines and logarithms are the platform's (fdlibm's agree to the
// last bit or two), and a solve that would have thrown out of the whole
// trace in TypeScript gives up on that one fit instead.

/// Runs `body` for 0..<count on every core and returns the results in order.
func parallelMap<R>(_ count: Int, _ body: (Int) -> R) -> [R] {
    if count == 0 { return [] }
    if count < 4 { return (0..<count).map(body) }
    var out = [R?](repeating: nil, count: count)
    out.withUnsafeMutableBufferPointer { slots in
        let base = slots.baseAddress!
        DispatchQueue.concurrentPerform(iterations: count) { i in
            (base + i).pointee = body(i)
        }
    }
    return out.map { $0! }
}

// MARK: - The whole picture's shift (`globalShift`)

/// The mean absolute difference of `a` and `b` shifted by (dx, dy) over the box (`sad`).
private func sad<T: PixelValue>(_ a: Frame<T>, _ b: Frame<T>, _ dx: Int, _ dy: Int, _ x0: Int, _ x1: Int, _ y0: Int, _ y1: Int, _ stride: Int, _ bound: Double = .infinity) -> Double {
    var ny = 0
    var y = y0
    while y < y1 {
        if y + dy >= 0 && y + dy < b.height { ny += 1 }
        y += stride
    }
    var nx = 0
    var x = x0
    while x < x1 {
        if x + dx >= 0 && x + dx < b.width { nx += 1 }
        x += stride
    }
    let n = Double(nx * ny)
    if n == 0 { return .infinity }
    var s = 0.0
    a.data.withUnsafeBufferPointer { ad in
        b.data.withUnsafeBufferPointer { bd in
            var y = y0
            while y < y1 {
                let yb = y + dy
                if yb < 0 || yb >= b.height {
                    y += stride
                    continue
                }
                let ra = y * a.width
                let rb = yb * b.width + dx
                var x = x0
                while x < x1 {
                    let xb = x + dx
                    if xb >= 0 && xb < b.width { s += abs(ad[ra + x].double - bd[rb + x].double) }
                    x += stride
                }
                if s / n > bound { return }
                y += stride
            }
        }
    }
    return s / n
}

private let shiftBlock = 8

/// Each shift's cost, kept for the sub-pixel step (`bestShift`'s grid).
private final class Grid {
    var v: [Double]
    init(_ n: Int) { v = [Double](repeating: .nan, count: n) }
    subscript(k: Int) -> Double {
        get { v[k] }
        set { v[k] = newValue }
    }
}

private struct Shift {
    var dx: Int
    var dy: Int
    var e: Double
    var cost: (Int, Int) -> Double?
}

/// The shift of least `sad` within +-r of (cx, cy) (`bestShift`).
private func bestShift<T: PixelValue>(_ a: Frame<T>, _ b: Frame<T>, _ cx: Int, _ cy: Int, _ r: Int, _ box: (Int, Int, Int, Int), _ stride: Int) -> Shift {
    let (x0, x1, y0, y1) = box
    let w = 2 * r + 1
    let grid = Grid(w * w)
    var bound: ((Int, Int) -> Double)? = nil
    if stride == 1 && x1 > x0 && y1 > y0 {
        var xs: [Int] = []
        var x = x0
        while x < x1 {
            xs.append(x)
            x += shiftBlock
        }
        xs.append(x1)
        var ys: [Int] = []
        var y = y0
        while y < y1 {
            ys.append(y)
            y += shiftBlock
        }
        ys.append(y1)
        var sums: [Double] = []
        for j in 0..<(ys.count - 1) {
            for i in 0..<(xs.count - 1) {
                var t = 0.0
                for yy in ys[j]..<ys[j + 1] { for xx in xs[i]..<xs[i + 1] { t += a.data[yy * a.width + xx].double } }
                sums.append(t)
            }
        }
        let I = b.integral()
        let IW = b.width + 1
        let n = Double((x1 - x0) * (y1 - y0))
        bound = { dx, dy in
            if x0 + dx < 0 || x1 + dx > b.width || y0 + dy < 0 || y1 + dy > b.height { return -.infinity }
            var lb = 0.0
            var k = 0
            for j in 0..<(ys.count - 1) {
                let top = (ys[j] + dy) * IW
                let bottom = (ys[j + 1] + dy) * IW
                for i in 0..<(xs.count - 1) {
                    let left = xs[i] + dx
                    let right = xs[i + 1] + dx
                    lb += abs(sums[k] - (I[bottom + right] - I[top + right] - I[bottom + left] + I[top + left]))
                    k += 1
                }
            }
            return (lb / n) * (1 - 1e-9) - 1e-9
        }
    }
    var best = (dx: cx, dy: cy, e: sad(a, b, cx, cy, x0, x1, y0, y1, stride), k: r * w + r)
    grid[best.k] = best.e
    for dy in (cy - r)...(cy + r) {
        for dx in (cx - r)...(cx + r) {
            let k = (dy - cy + r) * w + dx - cx + r
            if k == r * w + r { continue }
            if let bound = bound, bound(dx, dy) > best.e { continue }
            let e = sad(a, b, dx, dy, x0, x1, y0, y1, stride, best.e)
            if e <= best.e { grid[k] = e }
            if e < best.e || (e == best.e && e < .infinity && k < best.k) { best = (dx, dy, e, k) }
        }
    }
    let cost: (Int, Int) -> Double? = { dx, dy in
        if abs(dx - cx) > r || abs(dy - cy) > r { return nil }
        let k = (dy - cy + r) * w + dx - cx + r
        if grid[k].isNaN { grid[k] = sad(a, b, dx, dy, x0, x1, y0, y1, stride) }
        return grid[k]
    }
    return Shift(dx: best.dx, dy: best.dy, e: best.e, cost: cost)
}

/// The shift of the picture from `a` to `b` by block matching its top third (`globalShift`).
public func globalShift(_ a: ByteFrame, _ b: ByteFrame, range: Int = 40, _ qa: FloatFrame, _ qb: FloatFrame) -> Point {
    let qbox = (Int(jsRound(Double(qa.width) * 0.1)), Int(jsRound(Double(qa.width) * 0.9)), 2, Int(jsRound(Double(qa.height) / 3)))
    let coarse = bestShift(qa, qb, 0, 0, Int((Double(range) / 4).rounded(.up)), qbox, 1)
    let box = (Int(jsRound(Double(a.width) * 0.1)), Int(jsRound(Double(a.width) * 0.9)), 8, Int(jsRound(Double(a.height) / 3)))
    let fine = bestShift(a, b, coarse.dx * 4, coarse.dy * 4, 4, box, 3)
    let e = { (dx: Int, dy: Int) in fine.cost(dx, dy) ?? fine.e }
    func sub(_ l: Double, _ m: Double, _ r: Double) -> Double {
        let den = l - 2 * m + r
        return den > 0 ? max(-0.5, min(0.5, (0.5 * (l - r)) / den)) : 0
    }
    return Point(
        Double(fine.dx) + sub(e(fine.dx - 1, fine.dy), fine.e, e(fine.dx + 1, fine.dy)),
        Double(fine.dy) + sub(e(fine.dx, fine.dy - 1), fine.e, e(fine.dx, fine.dy + 1))
    )
}

// MARK: - Patches

/// A textured square of a key frame, matched in every other frame.
public struct Patch: Equatable, Sendable {
    public var x: Int
    public var y: Int
    /// Half-size, pixels.
    public var h: Int
    public var point: Point { Point(Double(x), Double(y)) }
}

/// Textured patches over a picture (`choosePatches`).
public func choosePatches<T: PixelValue>(_ f: Frame<T>, size: Double? = nil, keep: ((Point) -> Bool)? = nil, max maxCount: Int = 220) -> [Patch] {
    let h = Int(jsRound((size ?? max(12, Double(min(f.width, f.height)) / 36)) / 2))
    let step = keep != nil ? h : 2 * h + max(4, Int(jsRound(Double(h) * 1.5)))
    var out: [(p: Patch, e: Double, k: Int)] = []
    f.data.withUnsafeBufferPointer { d in
        var y = h + 8
        while y < f.height - h - 8 {
            var x = h + 8
            while x < f.width - h - 8 {
                defer { x += step }
                if let keep = keep, !keep(Point(Double(x), Double(y))) { continue }
                var xx = 0.0, yy = 0.0, xy = 0.0
                var n = 0.0
                for j in -h..<h {
                    for i in -h..<h {
                        let k = (y + j) * f.width + x + i
                        let dx = d[k + 1].double - d[k].double
                        let dy = d[k + f.width].double - d[k].double
                        xx += dx * dx
                        yy += dy * dy
                        xy += dx * dy
                        n += 1
                    }
                }
                let tr = (xx + yy) / 2
                let half = (xx - yy) / 2
                let lam = tr - max(0, half * half + xy * xy).squareRoot()
                out.append((Patch(x: x, y: y, h: h), (max(0, lam) / n).squareRoot(), out.count))
            }
            y += step
        }
    }
    let sortedE = out.map { $0.e }.sorted()
    let typical = sortedE.isEmpty ? 0 : sortedE[sortedE.count >> 1]
    let floor = max(4, 1.5 * typical)
    // A stable sort, highest first, as JavaScript's sort is stable.
    let kept = out.filter { $0.e > floor }.sorted { $0.e != $1.e ? $0.e > $1.e : $0.k < $1.k }
    return kept.prefix(maxCount).map { $0.p }
}

/// Blocks a patch is cut into across and down for the match's bound.
let blocks = 4

/// A patch of a key frame as `matchPatch` reads it, made once (`prepare`).
public struct Prepared: Sendable {
    let patch: Patch
    let tpl: [Double]
    /// The template as whole numbers, for a picture of bytes: exact, and several times quicker to sum.
    let tplInt: [Int32]?
    let edges: [Int]
    let sumsA: [Double]
    let sizes: [Double]
    let sumsA2: [Double]
    let sizes2: [Double]
}

public func prepare<T: PixelValue>(_ c0: Frame<T>, _ p: Patch) -> Prepared {
    let aw = c0.width
    let h = p.h
    let side = 2 * h
    var tpl = [Double](repeating: 0, count: side * side)
    for j in 0..<side { for i in 0..<side { tpl[j * side + i] = c0.data[(p.y - h + j) * aw + p.x - h + i].double } }
    var edges: [Int] = []
    for k in 0...blocks { edges.append(-h + Int(jsRound(Double(2 * h * k) / Double(blocks)))) }
    var sumsA = [Double](repeating: 0, count: blocks * blocks)
    var sizes = [Double](repeating: 0, count: blocks * blocks)
    for by in 0..<blocks {
        for bx in 0..<blocks {
            var t = 0.0
            for j in edges[by]..<edges[by + 1] { for i in edges[bx]..<edges[bx + 1] { t += c0.data[(p.y + j) * aw + p.x + i].double } }
            sumsA[by * blocks + bx] = t
            sizes[by * blocks + bx] = Double((edges[by + 1] - edges[by]) * (edges[bx + 1] - edges[bx]))
        }
    }
    let H2 = blocks / 2
    var sumsA2 = [Double](repeating: 0, count: 4)
    var sizes2 = [Double](repeating: 0, count: 4)
    for k in 0..<(blocks * blocks) {
        let q = (k / blocks >= H2 ? 2 : 0) + (k % blocks >= H2 ? 1 : 0)
        sumsA2[q] += sumsA[k]
        sizes2[q] += sizes[k]
    }
    let tplInt: [Int32]? = T.isByte ? tpl.map { Int32($0) } : nil
    return Prepared(patch: p, tpl: tpl, tplInt: tplInt, edges: edges, sumsA: sumsA, sizes: sizes, sumsA2: sumsA2, sizes2: sizes2)
}

/// The key frame's patches, each prepared for matching.
public struct PatchSet: Sendable {
    public let patches: [Patch]
    let prepared: [Prepared]
    public init<T: PixelValue>(_ frame: Frame<T>, _ patches: [Patch]) {
        self.patches = patches
        self.prepared = patches.map { prepare(frame, $0) }
    }
}

private var orders: [Int: [Int]] = [:]
private let ordersLock = NSLock()

/// The shifts of a +-r search but its middle, the eight around the middle first (`searchOrder`).
private func searchOrder(_ r: Int) -> [Int] {
    ordersLock.lock()
    defer { ordersLock.unlock() }
    if let known = orders[r] { return known }
    let w = 2 * r + 1
    var ring: [Int] = []
    var rest: [Int] = []
    for k in 0..<(w * w) {
        let dx = k % w - r
        let dy = k / w - r
        if dx == 0 && dy == 0 { continue }
        if abs(dx) <= 1 && abs(dy) <= 1 { ring.append(k) } else { rest.append(k) }
    }
    let order = ring + rest
    orders[r] = order
    return order
}

/// Where a prepared patch lies in frame `f`, searched +-r around `guess`, sub-pixel (`matchPatch`).
/// `I` is `f.integral()`, made once for all of a frame's patches.
///
/// The bound that passes over a shift without summing it is computed here
/// as there; it only ever passes over shifts that cannot win, so how it is
/// computed changes how long the search takes and never where it ends.
public func matchPatch<T: PixelValue>(_ prep: Prepared, _ f: Frame<T>, _ I: [Double], _ guess: Point, r: Int = 6) -> Point? {
    guard guess.x.isFinite && guess.y.isFinite else { return nil }
    let gx = Int(jsRound(guess.x))
    let gy = Int(jsRound(guess.y))
    let h = prep.patch.h
    if gx - h - r < 1 || gy - h - r < 1 || gx + h + r >= f.width - 1 || gy + h + r >= f.height - 1 { return nil }
    let bw = f.width
    let side = 2 * h
    let order = searchOrder(r)
    let IW = bw + 1
    // The blocks' edges, from the patch's middle, and their sums and sizes.
    let e0 = prep.edges[0], e1 = prep.edges[1], e2 = prep.edges[2], e3 = prep.edges[3], e4 = prep.edges[4]
    let ex = [e0, e1, e2, e3, e4]
    return f.data.withUnsafeBufferPointer { b -> Point? in
        prep.tpl.withUnsafeBufferPointer { tpl -> Point? in
            I.withUnsafeBufferPointer { Ib -> Point? in
                prep.sumsA.withUnsafeBufferPointer { sumsA -> Point? in
                    prep.sizes.withUnsafeBufferPointer { sizes -> Point? in
                        ex.withUnsafeBufferPointer { edges -> Point? in
                            let I = Ib.baseAddress!
                            let q0 = prep.sumsA2[0], q1 = prep.sumsA2[1], q2 = prep.sumsA2[2], q3 = prep.sumsA2[3]
                            let z0 = prep.sizes2[0], z1 = prep.sizes2[1], z2 = prep.sizes2[2], z3 = prep.sizes2[3]
                            let bytes: UnsafeBufferPointer<UInt8>? = T.isByte ? UnsafeRawBufferPointer(b).bindMemory(to: UInt8.self) : nil
                            let ints = prep.tplInt
                            func err(_ dx: Int, _ dy: Int, _ bound: Double) -> Double {
                                let at = (gy + dy - h) * bw + gx + dx - h
                                if let bytes = bytes, let ti = ints {
                                    return ti.withUnsafeBufferPointer { ti in ssdBytes(ti, bytes, side, at, bw, bound) }
                                }
                                var e = 0.0
                                var r0 = 0
                                var r1 = at
                                // Summed one pixel at a time in row order, as `ssdFloats` sums (the order is the rounding).
                                for _ in 0..<side {
                                    for i in 0..<side {
                                        let d = tpl[r0 + i] - b[r1 + i].double
                                        e += d * d
                                    }
                                    if e > bound { return e }
                                    r0 += side
                                    r1 += bw
                                }
                                return e
                            }
                            @inline(__always) func box(_ top: Int, _ bottom: Int, _ left: Int, _ right: Int) -> Double {
                                I[bottom + right] - I[top + right] - I[bottom + left] + I[top + left]
                            }
                            @inline(__always) func under(_ lb: Double) -> Double { lb * (1 - 1e-9) - 1e-6 }
                            func lowest(_ dx: Int, _ dy: Int, _ bound: Double) -> Double {
                                let x0 = gx + dx
                                let y0 = gy + dy
                                let t0 = (y0 + e0) * IW, t2 = (y0 + e2) * IW, t4 = (y0 + e4) * IW
                                let l0 = x0 + e0, l2 = x0 + e2, l4 = x0 + e4
                                var lb = 0.0
                                var d = q0 - box(t0, t2, l0, l2)
                                lb += (d * d) / z0
                                d = q1 - box(t0, t2, l2, l4)
                                lb += (d * d) / z1
                                d = q2 - box(t2, t4, l0, l2)
                                lb += (d * d) / z2
                                d = q3 - box(t2, t4, l2, l4)
                                lb += (d * d) / z3
                                if under(lb) > bound { return lb }
                                lb = 0
                                for by in 0..<4 {
                                    let top = (y0 + edges[by]) * IW
                                    let bottom = (y0 + edges[by + 1]) * IW
                                    for bx in 0..<4 {
                                        let k = by * 4 + bx
                                        let diff = sumsA[k] - box(top, bottom, x0 + edges[bx], x0 + edges[bx + 1])
                                        lb += (diff * diff) / sizes[k]
                                    }
                                }
                                return under(lb)
                            }
                            let w = 2 * r + 1
                            var best = r * w + r
                            var bestE = err(0, 0, .infinity)
                            for k in order {
                                let dx = k % w - r
                                let dy = k / w - r
                                if lowest(dx, dy, bestE) > bestE { continue }
                                let e = err(dx, dy, bestE)
                                if e < bestE || (e == bestE && k < best) {
                                    bestE = e
                                    best = k
                                }
                            }
                            let bx = best % w - r
                            let by = best / w - r
                            if abs(bx) == r || abs(by) == r { return nil }
                            return Point(
                                Double(gx + bx) + parabolaPeak(-err(bx - 1, by, .infinity), -bestE, -err(bx + 1, by, .infinity)),
                                Double(gy + by) + parabolaPeak(-err(bx, by - 1, .infinity), -bestE, -err(bx, by + 1, .infinity))
                            )
                        }
                    }
                }
            }
        }
    }
}

/// The squared differences of a byte patch and a picture of bytes, given up after the first row past `bound` (`ssdBytes`).
@inline(__always) private func ssdBytes(_ tpl: UnsafeBufferPointer<Int32>, _ b: UnsafeBufferPointer<UInt8>, _ side: Int, _ at: Int, _ width: Int, _ bound: Double) -> Double {
    var e = 0
    var r0 = 0
    var r1 = at
    let t = tpl.baseAddress!
    let p = b.baseAddress!
    for _ in 0..<side {
        var row: Int32 = 0
        for i in 0..<side {
            let d = t[r0 + i] &- Int32(p[r1 + i])
            row = row &+ d &* d
        }
        e += Int(row)
        if Double(e) > bound { return Double(e) }
        r0 += side
        r1 += width
    }
    return Double(e)
}

/// Matches already made in one frame, by patch and by the whole pixel
/// searched around: a match depends on its guess only through that pixel,
/// so a second guess that rounds the same reuses it.
final class MatchMemo {
    var done: [Int: Point?] = [:]
    func key(_ k: Int, _ gx: Int, _ gy: Int) -> Int { (k &* 1_000_003 &+ gx) &* 1_000_003 &+ gy }
}

/// Every patch of `set` matched in `f` around where `guess` puts it, side by side; nil where not found.
/// `integral` is `f.integral()`, when already made for the frame.
func matchAll<T: PixelValue>(_ set: PatchSet, _ f: Frame<T>, integral: [Double]? = nil, memo: MatchMemo? = nil, guess: (Patch) -> Point, r: Int = 6) -> [Point?] {
    let I = integral ?? f.integral()
    let guesses = set.patches.map(guess)
    guard let memo = memo else {
        return parallelMap(set.prepared.count) { k in matchPatch(set.prepared[k], f, I, guesses[k], r: r) }
    }
    let keys: [Int?] = guesses.enumerated().map { k, g in
        g.x.isFinite && g.y.isFinite ? memo.key(k, Int(jsRound(g.x)), Int(jsRound(g.y))) : nil
    }
    let todo = (0..<guesses.count).filter { k in keys[k].map { memo.done[$0] == nil } ?? false }
    let made = parallelMap(todo.count) { j in matchPatch(set.prepared[todo[j]], f, I, guesses[todo[j]], r: r) }
    for (j, k) in todo.enumerated() { memo.done[keys[k]!] = .some(made[j]) }
    return keys.map { key in key.flatMap { memo.done[$0] ?? nil } }
}

// MARK: - The camera's turn

public struct Lens: Codable, Equatable, Sendable {
    public var f: Double
    public var cx: Double
    public var cy: Double
}

/// A rotation matrix from a rotation vector (Rodrigues).
public func rotation(_ r: [Double]) -> [Double] {
    let th = jsHypot(r[0], r[1], r[2])
    if th < 1e-12 { return [1, -r[2], r[1], r[2], 1, -r[0], -r[1], r[0], 1] }
    let (x, y, z) = (r[0] / th, r[1] / th, r[2] / th)
    let c = DetMath.cos(th)
    let s = DetMath.sin(th)
    let C = 1 - c
    return [
        c + x * x * C, x * y * C - z * s, x * z * C + y * s,
        y * x * C + z * s, c + y * y * C, y * z * C - x * s,
        z * x * C - y * s, z * y * C + x * s, c + z * z * C
    ]
}

/// H = K' R K^-1 for a camera that turns by p[0...2] and zooms by exp(p[3]).
public func turnHomography(_ lens: Lens, _ p: [Double]) -> Mat3 {
    let R = rotation([p[0], p[1], p[2]])
    let fz = lens.f * DetMath.exp(p[3])
    let K2 = Mat3([fz, 0, lens.cx, 0, fz, lens.cy, 0, 0, 1])
    let Ki = Mat3([1 / lens.f, 0, -lens.cx / lens.f, 0, 1 / lens.f, -lens.cy / lens.f, 0, 0, 1])
    return normalize(multiply(K2, multiply(Mat3(R), Ki)))
}

/// Each P taken through the turn, less its Q, x then y, into `out`.
@inline(__always) private func residuals(_ lens: Lens, _ p: [Double], _ P: [Point], _ Q: [Point], into out: inout [Double]) {
    let m = turnHomography(lens, p).m
    let (m0, m1, m2, m3, m4, m5, m6, m7, m8) = (m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8])
    for i in 0..<P.count {
        let x = P[i].x, y = P[i].y
        let w = m6 * x + m7 * y + m8
        out[2 * i] = (m0 * x + m1 * y + m2) / w - Q[i].x
        out[2 * i + 1] = (m3 * x + m4 * y + m5) / w - Q[i].y
    }
}

/// Least squares turn and zoom taking each P to its Q (Gauss-Newton, damped; `fitTurn`).
public func fitTurn(_ lens: Lens, _ start: [Double], _ P: [Point], _ Q: [Point], iterations: Int = 12) -> (p: [Double], rms: Double) {
    let m = 2 * P.count
    var p = start
    var r0 = [Double](repeating: 0, count: m)
    residuals(lens, p, P, Q, into: &r0)
    var cost = 0.0
    for v in r0 { cost += v * v }
    var lambda = 1e-4
    var J = [[Double]](repeating: [Double](repeating: 0, count: m), count: 4)
    var rq = [Double](repeating: 0, count: m)
    var r1 = [Double](repeating: 0, count: m)
    for _ in 0..<iterations {
        for j in 0..<4 {
            var q = p
            q[j] += 1e-6
            residuals(lens, q, P, Q, into: &rq)
            for k in 0..<m { J[j][k] = (rq[k] - r0[k]) / 1e-6 }
        }
        var A = [[Double]](repeating: [0, 0, 0, 0], count: 4)
        var g = [0.0, 0, 0, 0]
        for i in 0..<4 {
            for j in 0..<4 {
                var t = 0.0
                for k in 0..<m { t += J[i][k] * J[j][k] }
                A[i][j] = t
            }
            var t = 0.0
            for k in 0..<m { t += J[i][k] * r0[k] }
            g[i] = -t
        }
        var stepped = false
        for _ in 0..<6 {
            var damped = A
            for i in 0..<4 { damped[i][i] = A[i][i] * (1 + lambda) + 1e-9 }
            guard let d = try? solveLinear(damped, g) else {
                lambda *= 10
                continue
            }
            let q = [p[0] + d[0], p[1] + d[1], p[2] + d[2], p[3] + d[3]]
            residuals(lens, q, P, Q, into: &r1)
            var c = 0.0
            for v in r1 { c += v * v }
            if c <= cost {
                let small = max(abs(d[0]), abs(d[1]), abs(d[2]), abs(d[3])) < 1e-9
                p = q
                swap(&r0, &r1)
                cost = c
                lambda = max(1e-9, lambda / 10)
                stepped = !small
                break
            }
            lambda *= 10
        }
        if !stepped { break }
    }
    return (p, (cost / Double(max(1, P.count))).squareRoot())
}

/// The turn and zoom from calibration pixels to this frame's, robustly (`robustTurn`).
public func robustTurn(_ lens: Lens, _ guess: [Double], _ P: [Point], _ Q: [Point], tol: Double = 1.5) -> (p: [Double], inliers: [Int])? {
    let n = P.count
    if n < 4 { return nil }
    func support(_ p: [Double]) -> [Int] {
        let H = turnHomography(lens, p)
        var inl: [Int] = []
        for k in 0..<n {
            let r = apply(H, P[k])
            if jsHypot(r.x - Q[k].x, r.y - Q[k].y) < tol { inl.append(k) }
        }
        return inl
    }
    var best = support(guess)
    var bestP = guess
    let trials = min(60, n * 2)
    let nd = Double(n)
    // The trials side by side, then taken in order as one after another would.
    let tried: [(p: [Double], inl: [Int])?] = parallelMap(trials) { t in
        let td = Double(t)
        let idx = [fmod(td * 7, nd), fmod(td * 13 + nd / 3, nd), fmod(td * 29 + (2 * nd) / 3, nd)].map { Int($0.rounded(.down)) }
        if Set(idx).count < 3 { return nil }
        let fit = fitTurn(lens, guess, idx.map { P[$0] }, idx.map { Q[$0] }, iterations: 6)
        return (fit.p, support(fit.p))
    }
    for case let (p, inl)? in tried where inl.count > best.count {
        best = inl
        bestP = p
    }
    if best.count < 4 { return nil }
    var p = bestP
    for _ in 0..<3 {
        p = fitTurn(lens, p, best.map { P[$0] }, best.map { Q[$0] }).p
        let inl = support(p)
        if inl.count < 4 { break }
        best = inl
    }
    return (p, best)
}

// MARK: - The picture's registration (`RegisterPass`)

public struct RegisterOptions: Codable, Equatable, Sendable {
    public var maxJump: Double?
    public var tolerance: Double?
    public var focal: Double?
    public init(maxJump: Double? = nil, tolerance: Double? = nil, focal: Double? = nil) {
        self.maxJump = maxJump
        self.tolerance = tolerance
        self.focal = focal
    }
}

/// One frame's patch matches against the calibration frame (`Matches`).
public struct Matches: Codable, Sendable {
    public var index: Int
    public var P: [Point]
    public var Q: [Point]
    public var inliers: [Int]
    public var p: [Double]
    public var ok: Bool
    public var reason: String?
    public var patches: Int?
}

public let rekeyZoom = 0.05
public let rekeyInView = 0.6
public let giveUpS = 0.5

private func startLens(_ width: Int, _ height: Int, _ opts: RegisterOptions) -> Lens {
    Lens(f: opts.focal ?? 1.5 * Double(max(width, height)), cx: Double(width - 1) / 2, cy: Double(height - 1) / 2)
}

private func jumpedTurn(_ prev: [Double], _ next: [Double], _ f: Double, _ w: Int, _ h: Int, _ maxJump: Double) -> Bool {
    let pan = jsHypot(next[0] - prev[0], next[1] - prev[1]) * f
    return pan > maxJump * Double(max(w, h)) || abs(next[3] - prev[3]) > maxJump || abs(next[2] - prev[2]) > maxJump
}

/// One direction of the picture's registration, a frame at a time (`RegisterPass`).
public final class RegisterPass {
    private struct KeyFrame {
        var frame: ByteFrame
        var set: PatchSet
        var back: Mat3?
        var p: [Double]
    }

    private let lens0: Lens
    private let tol: Double
    private let maxJump: Double
    public let patchCount: Int
    private var key: KeyFrame
    private var prev: [Double] = [0, 0, 0, 0]
    private var prevFrame: ByteFrame
    private var qPrev: FloatFrame
    private var lostAt: Double?
    public private(set) var rekeyed = 0

    public init(_ c0: ByteFrame, _ opts: RegisterOptions = RegisterOptions()) {
        lens0 = startLens(c0.width, c0.height, opts)
        let patches = choosePatches(c0)
        key = KeyFrame(frame: c0, set: PatchSet(c0, patches), back: nil, p: [0, 0, 0, 0])
        patchCount = patches.count
        tol = opts.tolerance ?? 1.5
        maxJump = opts.maxJump ?? 0.05
        prevFrame = c0
        qPrev = downsample(c0, 4)
    }

    public func step(_ i: Int, _ f: ByteFrame) -> Matches {
        let key = self.key
        let keyPatches = key.set.patches.count
        if let lostAt = lostAt, abs(f.t - lostAt) >= giveUpS {
            return Matches(index: i, P: [], Q: [], inliers: [], p: prev, ok: false, reason: "lane-left", patches: key.back != nil ? keyPatches : nil)
        }
        let q = downsample(f, 4)
        let g = globalShift(prevFrame, f, range: 40, qPrev, q)
        qPrev = q
        prevFrame = f
        let prevH = turnHomography(lens0, prev)
        let guess = [prev[0] - g.y / lens0.f, prev[1] + g.x / lens0.f, prev[2], prev[3]]
        let guessH = multiply(Mat3([1, 0, g.x, 0, 1, g.y, 0, 0, 1]), prevH)
        let fromKey = key.back.map { multiply(guessH, $0) } ?? guessH
        let found = matchAll(key.set, f, guess: { apply(fromKey, $0.point) })
        var P: [Point] = []
        var Q: [Point] = []
        for (k, m) in found.enumerated() {
            guard let m = m else { continue }
            let pt = key.set.patches[k].point
            P.append(key.back.map { apply($0, pt) } ?? pt)
            Q.append(m)
        }
        let fit = robustTurn(lens0, guess, P, Q, tol: tol)
        let share = fit.map { Double($0.inliers.count) / Double(max(1, keyPatches)) } ?? 0
        let patches = key.back != nil ? keyPatches : nil
        guard let fit = fit, fit.inliers.count >= 8, share >= 0.15 else {
            prev = guess
            if lostAt == nil { lostAt = f.t }
            return Matches(index: i, P: P, Q: Q, inliers: self.lastInliers(fit), p: guess, ok: false, reason: "lane-lost", patches: patches)
        }
        lostAt = nil
        let bad = jumpedTurn(prev, fit.p, lens0.f, f.width, f.height, maxJump)
        prev = fit.p
        if !bad && moveKey(fit.p, f) {
            let newPatches = choosePatches(f)
            self.key = KeyFrame(frame: f, set: PatchSet(f, newPatches), back: inverted(turnHomography(lens0, fit.p)), p: fit.p)
            rekeyed += 1
        }
        return Matches(index: i, P: P, Q: Q, inliers: fit.inliers, p: fit.p, ok: !bad, reason: bad ? "jump" : nil, patches: patches)
    }

    private func lastInliers(_ fit: (p: [Double], inliers: [Int])?) -> [Int] { fit?.inliers ?? [] }

    private func moveKey(_ p: [Double], _ f: ByteFrame) -> Bool {
        if abs(p[3] - key.p[3]) > rekeyZoom { return true }
        let H = turnHomography(lens0, p)
        let toF = key.back.map { multiply(H, $0) } ?? H
        var inside = 0
        for pt in key.set.patches {
            let r = apply(toF, pt.point)
            let h = Double(pt.h)
            if r.x - h >= 0 && r.y - h >= 0 && r.x + h < Double(f.width) && r.y + h < Double(f.height) { inside += 1 }
        }
        return Double(inside) < rekeyInView * Double(key.set.patches.count)
    }
}

// MARK: - The floor's registration (`PlanePass`)

/// One frame's geometry (`FrameGeometry`), as the tracer passes it between its stages.
public struct FrameGeometry: Codable, Sendable {
    public var index: Int
    public var ok: Bool
    public var reason: String?
    public var S: Mat3
    public var marks: LaneMarks
    public var H: Mat3
    public var share: Double
    public var turn: [Double]
    public var zoom: Double
    public var lens: Lens
    public var plane: Int?
}

public struct PlaneOptions: Codable, Equatable, Sendable {
    public var tolerance: Double?
    public var minPatches: Int?
    public var focal: Double?
    public init(tolerance: Double? = nil, minPatches: Int? = nil, focal: Double? = nil) {
        self.tolerance = tolerance
        self.minPatches = minPatches
        self.focal = focal
    }
}

public let floorAnchors: [(Double, Double)] = [(0.5, 0), (39.5, 0), (0.5, 60), (39.5, 60), (20, 30)]
public let floorPriorPatches = 12.0
public let floorAcrossBoards = 39.0
public let travelSpanS = 0.15
public let travelAheadS = 0.25

/// A homography held to a prior and moved off it by the patches that agree (`anchoredHomography`).
public func anchoredHomography(_ P: [Point], _ Q: [Point], _ prior: Mat3, _ controls: [Point], _ weight: Double, _ tol: Double) -> (H: Mat3, inliers: [Int]) {
    func near(_ H: Mat3, _ within: Double) -> [Int] {
        var inl: [Int] = []
        for k in 0..<P.count {
            let r = apply(H, P[k])
            if jsHypot(r.x - Q[k].x, r.y - Q[k].y) < within { inl.append(k) }
        }
        return inl
    }
    let pinned = controls.map { apply(prior, $0) }
    let w = weight / Double(controls.count)
    var H = prior
    for k in [4.0, 2, 1] {
        let inl = near(H, k * tol)
        if let next = try? solveHomography(inl.map { P[$0] } + controls, inl.map { Q[$0] } + pinned, weights: inl.map { _ in 1 } + controls.map { _ in w }) {
            H = next
        }
    }
    return (H, near(H, tol))
}

/// The floor's correction to the picture's registration, carried on (`FloorTrack`).
final class FloorTrack {
    private let controls: [Point]
    private var seen: [(t: Double, at: [Point])] = []

    init(_ controls: [Point]) { self.controls = controls }

    func add(_ t: Double, _ E: Mat3) {
        seen.append((t, controls.map { apply(E, $0) }))
        while seen.count > 2 && abs(t - seen[1].t) >= travelSpanS { seen.removeFirst() }
    }

    func clear() { seen.removeAll() }

    func predict(_ t: Double) -> Mat3? {
        let n = seen.count
        if n < 2 { return nil }
        let last = seen[n - 1]
        let first = seen[0]
        let dt = abs(last.t - first.t)
        if dt <= 0 { return nil }
        let ahead = min(abs(t - last.t), travelAheadS) / dt
        let moved = last.at.enumerated().map { j, p in Point(p.x + ahead * (p.x - first.at[j].x), p.y + ahead * (p.y - first.at[j].y)) }
        return try? solveHomography(controls, moved)
    }
}

private func spanOf(_ inliers: [Int], _ V: [Double]) -> Double {
    if inliers.isEmpty { return 0 }
    var lo = Double.infinity
    var hi = -Double.infinity
    for i in inliers {
        lo = min(lo, V[i])
        hi = max(hi, V[i])
    }
    return hi - lo
}

private func disagreement(_ A: Mat3, _ B: Mat3, _ H0: Mat3) -> Double {
    var d = 0.0
    for (u, v) in [(0.5, 0.0), (20, 0), (39.5, 0), (20, 30)] {
        let p = apply(H0, Point(u, v))
        let qa = apply(A, p)
        let qb = apply(B, p)
        d = max(d, jsHypot(qa.x - qb.x, qa.y - qb.y))
    }
    return d
}

/// A homography by RANSAC over evenly spread quadruples, refitted on the agreeing pairs (`robustHomography`).
public func robustHomography(_ P: [Point], _ Q: [Point], _ tol: Double) -> (H: Mat3, inliers: [Int])? {
    let n = P.count
    if n < 8 { return nil }
    func support(_ H: Mat3) -> [Int] {
        var inl: [Int] = []
        for k in 0..<n {
            let r = apply(H, P[k])
            if jsHypot(r.x - Q[k].x, r.y - Q[k].y) < tol { inl.append(k) }
        }
        return inl
    }
    let order = (0..<n).sorted { P[$0].y != P[$1].y ? P[$0].y < P[$1].y : $0 < $1 }
    let q = n / 4
    var best: [Int] = []
    // The trials side by side, then taken in order as one after another would.
    let tried: [[Int]?] = parallelMap(120) { t in
        var idx: [Int] = []
        for j in 0..<4 {
            let step: Int = (t * (7 + 6 * j) + j * 3) % max(1, q)
            idx.append(order[min(n - 1, j * q + step)])
        }
        if Set(idx).count < 4 { return nil }
        guard let H = try? solveHomography(idx.map { P[$0] }, idx.map { Q[$0] }), H.isFinite else { return nil }
        return support(H)
    }
    for case let inl? in tried where inl.count > best.count { best = inl }
    if best.count < 8 { return nil }
    guard var H = try? solveHomography(best.map { P[$0] }, best.map { Q[$0] }) else { return nil }
    for _ in 0..<2 {
        let inl = support(H)
        if inl.count < 8 { break }
        best = inl
        guard let next = try? solveHomography(best.map { P[$0] }, best.map { Q[$0] }) else { break }
        H = next
    }
    return (H, best)
}

/// One direction of the floor's registration, a frame at a time (`PlanePass`).
public final class PlanePass {
    private let c0: ByteFrame
    private let H0: Mat3
    private let tol: Double
    private let minPatches: Int
    private let focal: Double?
    private let set: PatchSet
    private let laneV: [Double]
    private let laneU: [Double]
    private let travelled: Double
    private let anchors: [Point]
    private var prevPlane = Mat3.identity
    private var prevPic = Mat3.identity
    private var lastFloor: Mat3?
    private let track: FloorTrack

    public init(_ c0: ByteFrame, _ H0: Mat3, _ opts: PlaneOptions = PlaneOptions()) {
        self.c0 = c0
        self.H0 = H0
        tol = opts.tolerance ?? 1.5
        minPatches = opts.minPatches ?? 12
        focal = opts.focal
        let G0 = inverted(H0)
        let g = G0.m
        let foul = apply(H0, Point(20, 0))
        let w0 = g[6] * foul.x + g[7] * foul.y + g[8]
        let onFloor = { (p: Point) -> Bool in
            let w = g[6] * p.x + g[7] * p.y + g[8]
            if !(w * w0 > 0) { return false }
            let q = apply(G0, p)
            return q.y > -12 && q.y < 64 && q.x > -260 && q.x < 300
        }
        let patches = choosePatches(c0, keep: onFloor, max: 260)
        set = PatchSet(c0, patches)
        let a = apply(H0, Point(20, 0))
        let b = apply(H0, Point(21, 0))
        travelled = max(1.5, 0.25 * jsHypot(b.x - a.x, b.y - a.y))
        laneV = patches.map { apply(G0, $0.point).y }
        laneU = patches.map { apply(G0, $0.point).x }
        anchors = floorAnchors.map { apply(H0, Point($0.0, $0.1)) }
        track = FloorTrack(anchors)
    }

    private struct Found {
        var P: [Point]
        var Q: [Point]
        var V: [Double]
        var U: [Double]
        var guess: Mat3
    }

    private func matchFrom(_ f: ByteFrame, _ I: [Double], _ guess: Mat3, _ memo: MatchMemo) -> Found {
        let found = matchAll(set, f, integral: I, memo: memo, guess: { apply(guess, $0.point) })
        var out = Found(P: [], Q: [], V: [], U: [], guess: guess)
        for (n, m) in found.enumerated() {
            guard let m = m else { continue }
            out.P.append(set.patches[n].point)
            out.Q.append(m)
            out.V.append(laneV[n])
            out.U.append(laneU[n])
        }
        return out
    }

    private func turnOf(_ g: FrameGeometry, _ lens: Lens, _ P: [Point], _ Q: [Point]) -> (turn: (p: [Double], inliers: [Int])?, St: Mat3, isPicture: Bool) {
        let turn = robustTurn(lens, [g.turn[0], g.turn[1], g.turn[2], DetMath.log(g.zoom)], P, Q, tol: tol)
        if let turn = turn, turn.inliers.count >= minPatches { return (turn, turnHomography(lens, turn.p), false) }
        return (turn, g.S, true)
    }

    private func with(_ g: FrameGeometry, S: Mat3, lens: Lens? = nil, plane: Int? = nil) -> FrameGeometry {
        var out = g
        let H = normalize(multiply(S, H0))
        out.S = S
        out.H = H
        out.marks = laneMarksOf(H)
        if let lens = lens { out.lens = lens }
        if let plane = plane { out.plane = plane }
        return out
    }

    public func step(_ g: FrameGeometry, _ f: ByteFrame) -> FrameGeometry {
        if g.reason == "lane-left" { return g }
        let chained = normalize(multiply(multiply(g.S, inverted(prevPic)), prevPlane))
        prevPic = g.S
        var lens = g.lens
        if let focal = focal { lens.f = focal }
        let I = f.integral()
        if lastFloor != nil { return follow(g, f, I, chained, lens) }
        let m = matchFrom(f, I, chained, MatchMemo())
        let fit = robustHomography(m.P, m.Q, tol)
        let t = turnOf(g, lens, m.P, m.Q)
        var planeOk = false
        if let fit = fit {
            let turnInliers = Double(t.turn?.inliers.count ?? 0)
            planeOk = fit.inliers.count >= minPatches && spanOf(fit.inliers, m.V) >= 20 && Double(fit.inliers.count) >= 1.3 * turnInliers
        }
        if !planeOk || disagreement(t.St, fit!.H, H0) < travelled {
            prevPlane = t.St
            return with(g, S: t.St, lens: lens)
        }
        return measured(g, f, fit!.H, fit!.inliers.count)
    }

    private func measured(_ g: FrameGeometry, _ f: ByteFrame, _ S: Mat3, _ patches: Int) -> FrameGeometry {
        prevPlane = S
        let floor = normalize(multiply(inverted(g.S), S))
        lastFloor = floor
        track.add(f.t, floor)
        return with(g, S: S, plane: patches)
    }

    private func follow(_ g: FrameGeometry, _ f: ByteFrame, _ I: [Double], _ chained: Mat3, _ lens: Lens) -> FrameGeometry {
        var guesses = [chained, normalize(multiply(g.S, lastFloor!))]
        if let E = track.predict(f.t) { guesses.append(normalize(multiply(g.S, E))) }
        let memo = MatchMemo()
        var best = matchFrom(f, I, guesses[0], memo)
        for guess in guesses.dropFirst() {
            let other = matchFrom(f, I, guess, memo)
            if other.P.count > best.P.count { best = other }
        }
        let fit = anchoredHomography(best.P, best.Q, best.guess, anchors, floorPriorPatches, tol)
        let S = normalize(fit.H)
        if fit.inliers.count < minPatches || spanOf(fit.inliers, best.V) < 20 || spanOf(fit.inliers, best.U) < floorAcrossBoards {
            prevPlane = S
            return with(g, S: S, lens: lens)
        }
        let t = turnOf(g, lens, best.P, best.Q)
        if !t.isPicture && disagreement(t.St, S, H0) < travelled {
            lastFloor = nil
            track.clear()
            prevPlane = t.St
            return with(g, S: t.St, lens: lens)
        }
        return measured(g, f, S, fit.inliers.count)
    }
}

// MARK: - A steadied frame onto the empty lane (`alignTo`)

/// A picture with NaN as -1000, so a patch over it cannot match (`cleaned`).
public func cleaned(_ f: FloatFrame) -> FloatFrame {
    FloatFrame(width: f.width, height: f.height, t: f.t, data: f.data.map { $0.isFinite ? $0 : -1000 })
}

/// `alignTo`'s reference, cleaned, and its patches: made once for every frame aligned to it.
public struct AlignReference: Sendable {
    let a: FloatFrame
    let set: PatchSet
    let width: Int
    let height: Int

    public init(_ ref: FloatFrame) {
        a = cleaned(ref)
        width = ref.width
        height = ref.height
        let size = Double(max(8, min(16, Int(jsRound(Double(min(ref.width, ref.height)) / 12)))))
        let data = ref.data
        let w = ref.width
        let patches = choosePatches(a, size: size, keep: { p in
            let h = size / 2 + 1
            for (dx, dy) in [(-h, -h), (h, -h), (-h, h), (h, h)] {
                let yy = Int(jsRound(p.y + dy))
                let xx = Int(jsRound(p.x + dx))
                let i = yy * w + xx
                if xx < 0 || yy < 0 || i < 0 || i >= data.count || !data[i].isFinite { return false }
            }
            return true
        }, max: 160)
        set = PatchSet(a, patches)
    }
}

/// The homography taking the reference's pixels to `img`'s, or nil (`alignTo`).
public func alignTo(_ ref: AlignReference, _ img: FloatFrame, tol: Double = 0.8) -> Mat3? {
    let b = cleaned(img)
    let I = b.integral()
    var P: [Point] = []
    var Q: [Point] = []
    for (k, prep) in ref.set.prepared.enumerated() {
        let pt = ref.set.patches[k].point
        if let m = matchPatch(prep, b, I, pt, r: 4) {
            P.append(pt)
            Q.append(m)
        }
    }
    guard let fit = robustHomography(P, Q, tol), fit.inliers.count >= 12 else { return nil }
    var most = 0.0
    let W = Double(ref.width), Hh = Double(ref.height)
    for (x, y) in [(0.0, 0.0), (W, 0), (0, Hh), (W, Hh), (W / 2, Hh / 2)] {
        let q = apply(fit.H, Point(x, y))
        most = max(most, jsHypot(q.x - x, q.y - y))
    }
    return most < 0.5 ? nil : fit.H
}
