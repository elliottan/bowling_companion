import Foundation

// The empty lane and the ball's candidates on each steadied frame:
// `background.ts` (`steady`, `medianBackground`) and `ballDetect.ts`
// (`changeMap`, `findCandidates` and what they use), ported to the same
// arithmetic, Float32 where TypeScript keeps a Float32Array.

/// A frame's lane region in the calibration frame's pixels (`steady`).
public func steady(_ f: ByteFrame, _ S: Mat3, _ roi: Roi) -> FloatFrame {
    warp(f, S, roi.x0, roi.y0, roi.width, roi.height)
}

/// The empty lane and, per pixel, how much it varies over time (`Background`).
public final class Background: @unchecked Sendable {
    public let frame: FloatFrame
    public let spread: [Float]
    /// The 3 by 3 minimum and maximum (`envelope`), made once.
    public lazy var envelope: (lo: [Float], hi: [Float]) = makeEnvelope(frame)
    public init(frame: FloatFrame, spread: [Float]) {
        self.frame = frame
        self.spread = spread
    }
}

/// Per-pixel median of steadied frames and its spread, 1.4826 times the median absolute deviation (`medianBackground`).
public func medianBackground(_ frames: [FloatFrame]) -> Background {
    let width = frames[0].width
    let height = frames[0].height
    let n = width * height
    var out = [Float](repeating: 0, count: n)
    var spread = [Float](repeating: 0, count: n)
    // Rows in bands, side by side: the median is pixel by pixel.
    let bands = max(1, min(16, height))
    let rowsPer = (height + bands - 1) / bands
    out.withUnsafeMutableBufferPointer { o in
        spread.withUnsafeMutableBufferPointer { sp in
            let ob = o.baseAddress!
            let sb = sp.baseAddress!
            DispatchQueue.concurrentPerform(iterations: bands) { band in
                let col = UnsafeMutableBufferPointer<Double>.allocate(capacity: frames.count)
                defer { col.deallocate() }
                let from = band * rowsPer * width
                let to = min(n, (band + 1) * rowsPer * width)
                if from >= to { return }
                for i in from..<to {
                    var k = 0
                    for f in frames {
                        let v = f.data[i]
                        if v.isFinite {
                            col[k] = Double(v)
                            k += 1
                        }
                    }
                    if k == 0 {
                        ob[i] = .nan
                        continue
                    }
                    let m = medianOf(col, k)
                    ob[i] = Float(m)
                    // As a Float32Array holds them.
                    for j in 0..<k { col[j] = Double(Float(abs(col[j] - m))) }
                    sb[i] = Float(1.4826 * medianOf(col, k))
                }
            }
        }
    }
    return Background(frame: FloatFrame(width: width, height: height, t: 0, data: out), spread: spread)
}

private func makeEnvelope(_ bg: FloatFrame) -> (lo: [Float], hi: [Float]) {
    let w = bg.width, h = bg.height
    var lo = [Float](repeating: 0, count: w * h)
    var hi = [Float](repeating: 0, count: w * h)
    let data = bg.data
    for y in 0..<h {
        for x in 0..<w {
            var a = Float.infinity
            var b = -Float.infinity
            for j in max(0, y - 1)...min(h - 1, y + 1) {
                for i in max(0, x - 1)...min(w - 1, x + 1) {
                    let v = data[j * w + i]
                    if v < a { a = v }
                    if v > b { b = v }
                }
            }
            lo[y * w + x] = a
            hi[y * w + x] = b
        }
    }
    return (lo, hi)
}

public struct Box: Codable, Equatable, Sendable {
    public var x0: Int
    public var y0: Int
    public var x1: Int
    public var y1: Int
}

/// A blob that may be the ball (`Candidate`).
public struct Candidate: Codable, Equatable, Sendable {
    public var frame: Int
    public var t: Double
    public var x: Double
    public var y: Double
    public var r: Double
    public var u: Double
    public var v: Double
    public var box: Box
    public var area: Int
    public var narrow: Double?
}

/// Spreads from its own median at which a pixel counts as changed.
private let kSpread: Double = 5

/// How far each pixel is from the empty lane, and the level over which it counts as changed (`changeMap`).
public func changeMap(_ steadied: FloatFrame, _ bg: Background, k: Double = 4, floor: Double = 14) -> (diff: [Float], threshold: Double) {
    let n = steadied.width * steadied.height
    var diff = [Float](repeating: 0, count: n)
    var probe: [Double] = []
    probe.reserveCapacity(n / 7 + 1)
    let env = bg.envelope
    let data = steadied.data
    let bgData = bg.frame.data
    let spread = bg.spread
    for i in 0..<n {
        let p = Double(data[i])
        let sp = Double(spread[i])
        let own = sp.isFinite ? abs(p - Double(bgData[i])) - kSpread * (sp > 2 ? sp : 2) : 0
        var d = 0.0
        if p.isNaN || own.isNaN {
            d = .nan
        } else {
            let up = p - Double(env.hi[i])
            let down = Double(env.lo[i]) - p
            if up > d { d = up }
            if down > d { d = down }
            if own > d { d = own }
        }
        diff[i] = d.isFinite ? Float(d) : 0
        if i % 7 == 0 { probe.append(Double(diff[i])) }
    }
    let noise = 1.4826 * median(probe)
    return (diff, max(k * noise, floor))
}

/// A mask with gaps up to `2 * radius` pixels wide closed (`closeGaps`).
public func closeGaps(_ mask: [UInt8], _ w: Int, _ h: Int, _ radius: Int) -> [UInt8] {
    let full = 2 * radius + 1
    func anyIn(_ src: [UInt8]) -> [UInt8] {
        var any = [UInt8](repeating: 0, count: h)
        for y in 0..<h {
            for x in 0..<w where src[y * w + x] != 0 {
                any[y] = 1
                break
            }
        }
        return any
    }
    func rows(_ src: [UInt8], _ any: [UInt8], _ grow: Bool) -> [UInt8] {
        var out = [UInt8](repeating: 0, count: w * h)
        for y in 0..<h where any[y] != 0 {
            let base = y * w
            var count = 0
            for k in 0..<min(radius, w) { count += Int(src[base + k]) }
            for k in 0..<w {
                if k + radius < w { count += Int(src[base + k + radius]) }
                if k - radius - 1 >= 0 { count -= Int(src[base + k - radius - 1]) }
                if grow ? count > 0 : count == full { out[base + k] = 1 }
            }
        }
        return out
    }
    func cols(_ src: [UInt8], _ any: [UInt8], _ grow: Bool) -> [UInt8] {
        var out = [UInt8](repeating: 0, count: w * h)
        for y in 0..<h {
            let lo = y - radius
            let hi = y + radius
            var need = false
            if grow {
                var j = max(0, lo)
                while j <= min(h - 1, hi) && !need {
                    need = any[j] == 1
                    j += 1
                }
            } else {
                need = lo >= 0 && hi < h
                var j = lo
                while j <= hi && need {
                    need = any[j] == 1
                    j += 1
                }
            }
            if !need { continue }
            let base = y * w
            let jl = max(0, lo), jh = min(h - 1, hi)
            src.withUnsafeBufferPointer { sp in
                out.withUnsafeMutableBufferPointer { op in
                    for x in 0..<w {
                        var hit = !grow
                        var j = jl
                        while j <= jh {
                            if (sp[j * w + x] == 1) == grow {
                                hit = grow
                                break
                            }
                            j += 1
                        }
                        if hit { op[base + x] = 1 }
                    }
                }
            }
        }
        return out
    }
    let grownRows = rows(mask, anyIn(mask), true)
    let grown = cols(grownRows, anyIn(grownRows), true)
    let shrunkRows = rows(grown, anyIn(grown), false)
    return cols(shrunkRows, anyIn(shrunkRows), false)
}

private final class Blob {
    var x0: Int, x1: Int, y0: Int, y1: Int
    var area: Int
    var rowsX: [Int: [Int]]
    init(x0: Int, x1: Int, y0: Int, y1: Int, area: Int, rowsX: [Int: [Int]]) {
        self.x0 = x0
        self.x1 = x1
        self.y0 = y0
        self.y1 = y1
        self.area = area
        self.rowsX = rowsX
    }
}

private let minPiece = 6

/// A small piece of change straight above a wider one joined to it (`joinPieces`).
private func joinPieces(_ blobs: [Blob]) -> [Blob] {
    var gone = Set<ObjectIdentifier>()
    var out: [Blob] = []
    for low in blobs {
        if gone.contains(ObjectIdentifier(low)) { continue }
        let bw = low.x1 - low.x0 + 1
        var joined = low
        for top in blobs {
            if top === low || gone.contains(ObjectIdentifier(top)) || top.area >= low.area { continue }
            if top.x0 < low.x0 - 1 || top.x1 > low.x1 + 1 { continue }
            if top.y1 >= low.y0 || Double(low.y1 - top.y0 + 1) > 1.25 * Double(bw) { continue }
            gone.insert(ObjectIdentifier(top))
            var rowsX: [Int: [Int]] = [:]
            for b in [joined, top] { for (y, xs) in b.rowsX { rowsX[y, default: []].append(contentsOf: xs) } }
            joined = Blob(x0: low.x0, x1: low.x1, y0: min(joined.y0, top.y0), y1: low.y1, area: joined.area + top.area, rowsX: rowsX)
        }
        out.append(joined)
    }
    return out.filter { !gone.contains(ObjectIdentifier($0)) }
}

public let zoomPlace = 0.1

public func placedScale(_ k: Double) -> Double { k.isFinite && k > 0 && abs(k - 1) > zoomPlace ? k : 1 }

public func steadiedScale(_ k: Double, _ tol: Double) -> Double { k.isFinite && k > 0 && abs(1 / k - 1) > tol ? k : 1 }

/// Blobs that differ from the empty lane and are the size of a ball where they sit (`findCandidates`).
public func findCandidates(_ steadied: FloatFrame, _ bg: Background, _ roi: Roi, _ S: Mat3, _ H: Mat3, _ frame: Int, widthTolerance tol: Double = 0.35) -> [Candidate] {
    let w = steadied.width, h = steadied.height
    let n = w * h
    let (diff, thr) = changeMap(steadied, bg)
    var mask = [UInt8](repeating: 0, count: n)
    var hot = [UInt8](repeating: 0, count: n)
    var hotRow = [UInt8](repeating: 0, count: h)
    for y in 0..<h {
        // A mean over the threshold needs a pixel near it (a hair under, for the sum's rounding).
        for x in 0..<w where Double(diff[y * w + x]) >= thr * (1 - 1e-9) {
            hot[y * w + x] = 1
            hotRow[y] = 1
        }
    }
    if h > 2 && w > 2 {
        for y in 1..<(h - 1) {
            if hotRow[y - 1] == 0 && hotRow[y] == 0 && hotRow[y + 1] == 0 { continue }
            for x in 1..<(w - 1) {
                let c = y * w + x
                if (hot[c - w - 1] | hot[c - w] | hot[c - w + 1] | hot[c - 1] | hot[c] | hot[c + 1] | hot[c + w - 1] | hot[c + w] | hot[c + w + 1]) == 0 { continue }
                var s = 0.0
                for j in -1...1 { for i in -1...1 { s += Double(diff[(y + j) * w + x + i]) } }
                if s / 9 > thr { mask[c] = 1 }
            }
        }
    }

    func collect(_ mask: [UInt8]) -> [Candidate] {
        var out: [Candidate] = []
        var blobs: [Blob] = []
        var label = [Int32](repeating: 0, count: n)
        var stack: [Int] = []
        var next: Int32 = 0
        // Rows with nothing set are passed over: the change is a few blobs on an empty lane.
        var anyRow = [Bool](repeating: false, count: h)
        mask.withUnsafeBufferPointer { m in
            for y in 0..<h {
                let row = y * w
                for x in 0..<w where m[row + x] != 0 {
                    anyRow[y] = true
                    break
                }
            }
        }
        mask.withUnsafeBufferPointer { mask in
            label.withUnsafeMutableBufferPointer { label in
                for y0row in 0..<h where anyRow[y0row] {
                    for s0 in (y0row * w)..<((y0row + 1) * w) {
                        if mask[s0] == 0 || label[s0] != 0 { continue }
                        next += 1
                        label[s0] = next
                        stack.append(s0)
                        var x0 = w, x1 = -1, y0 = h, y1 = -1
                        var area = 0
                        var rowsX: [Int: [Int]] = [:]
                        while let p = stack.popLast() {
                            let x = p % w
                            let y = p / w
                            area += 1
                            if x < x0 { x0 = x }
                            if x > x1 { x1 = x }
                            if y < y0 { y0 = y }
                            if y > y1 { y1 = y }
                            rowsX[y, default: []].append(x)
                            if x > 0 && label[p - 1] == 0 && mask[p - 1] != 0 {
                                label[p - 1] = next
                                stack.append(p - 1)
                            }
                            if x < w - 1 && label[p + 1] == 0 && mask[p + 1] != 0 {
                                label[p + 1] = next
                                stack.append(p + 1)
                            }
                            if p - w >= 0 && label[p - w] == 0 && mask[p - w] != 0 {
                                label[p - w] = next
                                stack.append(p - w)
                            }
                            if p + w < n && label[p + w] == 0 && mask[p + w] != 0 {
                                label[p + w] = next
                                stack.append(p + w)
                            }
                        }
                        if area >= minPiece { blobs.append(Blob(x0: x0, x1: x1, y0: y0, y1: y1, area: area, rowsX: rowsX)) }
                    }
                }
            }
        }
        for blob in joinPieces(blobs) {
            let (x0, x1, y0, y1, area) = (blob.x0, blob.x1, blob.y0, blob.y1, blob.area)
            if area < 12 { continue }
            let bw = Double(x1 - x0 + 1)
            let bh = Double(y1 - y0 + 1)
            let k = scaleAt(S, Point(Double(x0 + x1) / 2 + Double(roi.x0), Double(y0 + roi.y0)))
            let own = steadiedScale(k, tol)
            let scale = placedScale(k)
            var r = 0.0, rCal = 0.0, rPlace = 0.0
            var cxCal = Double(x0 + x1) / 2
            var cyCal = Double(y0)
            for _ in 0..<4 {
                let top = apply(S, Point(cxCal + Double(roi.x0), Double(y0 + roi.y0)))
                let guess = r != 0 ? r : (scale * bw) / 2
                let lane = imageToLane(H, Point(top.x, top.y + 2 * guess))
                r = expectedRadiusPx(H, lane.u, lane.v)
                rCal = r / own
                rPlace = r / scale
                var lo = Int.max, hi = Int.min
                let lastRow = min(y1, y0 + Int(jsRound(1.4 * rPlace)))
                if lastRow >= y0 {
                    for y in y0...lastRow {
                        for x in blob.rowsX[y] ?? [] {
                            if x < lo { lo = x }
                            if x > hi { hi = x }
                        }
                    }
                }
                cxCal = lo <= hi ? Double(lo + hi) / 2 : cxCal
                cyCal = Double(y0) + rPlace
            }
            if !(rCal > 1) { continue }
            if abs(bw / (2 * rCal) - 1) > tol { continue }
            if bh < 1.4 * rCal || bh > 7 * rCal { continue }
            if Double(area) < 0.35 * bw * min(bh, 2 * rCal) { continue }
            let c = apply(S, Point(cxCal + Double(roi.x0), cyCal + Double(roi.y0)))
            let cp = contactPoint(H, c, r)
            if cp.u < -2.5 || cp.u > 42.5 || cp.v < 0 || cp.v > Lane.deckEndFt { continue }
            out.append(Candidate(
                frame: frame, t: steadied.t, x: c.x, y: c.y, r: r, u: cp.u, v: cp.v,
                box: Box(x0: x0 + roi.x0, y0: y0 + roi.y0, x1: x1 + roi.x0, y1: y1 + roi.y0),
                area: area, narrow: max(0, 1 - bw / (2 * rPlace))
            ))
        }
        return out
    }

    var out = collect(mask)
    for c in collect(closeGaps(mask, w, h, 2)) where !out.contains(where: { jsHypot($0.x - c.x, $0.y - c.y) < c.r }) {
        out.append(c)
    }
    return out
}
