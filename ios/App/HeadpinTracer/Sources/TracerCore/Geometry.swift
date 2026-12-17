import Foundation

// Points, 3 by 3 matrices and homographies: `homography.ts`, line for line.
// Matrices are row-major, as `Mat3` is there.

public struct Point: Equatable, Codable, Sendable {
    public var x: Double
    public var y: Double
    @inlinable public init(_ x: Double, _ y: Double) {
        self.x = x
        self.y = y
    }
}

public struct Mat3: Equatable, Sendable {
    public var m: [Double]
    @inlinable public init(_ m: [Double]) {
        precondition(m.count == 9, "a 3 by 3 matrix has 9 entries")
        self.m = m
    }
    @inlinable public subscript(i: Int) -> Double {
        get { m[i] }
        set { m[i] = newValue }
    }
    public static let identity = Mat3([1, 0, 0, 0, 1, 0, 0, 0, 1])
    @inlinable public var isFinite: Bool { m.allSatisfy { $0.isFinite } }
}

extension Mat3: Codable {
    public init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        self.init(try c.decode([Double].self))
    }
    public func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        try c.encode(m)
    }
}

public enum GeometryError: Error {
    case singular(String)
}

/// JavaScript's `Math.round`: halves go up.
@inlinable public func jsRound(_ x: Double) -> Double { (x + 0.5).rounded(.down) }

@inlinable public func apply(_ H: Mat3, _ p: Point) -> Point {
    let m = H.m
    let w = m[6] * p.x + m[7] * p.y + m[8]
    return Point((m[0] * p.x + m[1] * p.y + m[2]) / w, (m[3] * p.x + m[4] * p.y + m[5]) / w)
}

/// How much `H` scales lengths at `p` (`scaleAt`).
public func scaleAt(_ H: Mat3, _ p: Point) -> Double {
    let m = H.m
    let w = m[6] * p.x + m[7] * p.y + m[8]
    let det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])
    return (abs(det / (w * w * w))).squareRoot()
}

public func multiply(_ A: Mat3, _ B: Mat3) -> Mat3 {
    let a = A.m, b = B.m
    var out = [Double](repeating: 0, count: 9)
    for r in 0..<3 {
        for c in 0..<3 {
            out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
        }
    }
    return Mat3(out)
}

public func invert(_ M: Mat3) throws -> Mat3 {
    let m = M.m
    let (a, b, c, d, e, f, g, h, i) = (m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8])
    let A = e * i - f * h
    let B = -(d * i - f * g)
    let C = d * h - e * g
    let det = a * A + b * B + c * C
    if abs(det) < 1e-300 { throw GeometryError.singular("singular matrix") }
    let s = 1 / det
    return Mat3([
        A * s, -(b * i - c * h) * s, (b * f - c * e) * s,
        B * s, (a * i - c * g) * s, -(a * f - c * d) * s,
        C * s, -(a * h - b * g) * s, (a * e - b * d) * s
    ])
}

/// `invert` where JavaScript would have thrown out of the whole trace: the
/// tracer never hands a singular matrix here in practice.
@inlinable public func inverted(_ M: Mat3) -> Mat3 {
    (try? invert(M)) ?? Mat3([Double](repeating: .nan, count: 9))
}

public func transpose(_ M: Mat3) -> Mat3 {
    let m = M.m
    return Mat3([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]])
}

public func normalize(_ M: Mat3) -> Mat3 {
    var s = M.m[8]
    if abs(s) < 1e-12 { s = M.m.map { abs($0) }.max()! }
    return Mat3(M.m.map { $0 / s })
}

/// Solve A x = b by Gaussian elimination with partial pivoting.
public func solveLinear(_ A: [[Double]], _ b: [Double]) throws -> [Double] {
    let n = b.count
    var M = A.enumerated().map { i, row in row + [b[i]] }
    for col in 0..<n {
        var piv = col
        for r in (col + 1)..<max(col + 1, n) where abs(M[r][col]) > abs(M[piv][col]) { piv = r }
        if abs(M[piv][col]) < 1e-12 { throw GeometryError.singular("singular system") }
        M.swapAt(col, piv)
        for r in (col + 1)..<max(col + 1, n) {
            let f = M[r][col] / M[col][col]
            if f == 0 { continue }
            for c in col...n { M[r][c] -= f * M[col][c] }
        }
    }
    var x = [Double](repeating: 0, count: n)
    for r in stride(from: n - 1, through: 0, by: -1) {
        var s = M[r][n]
        for c in (r + 1)..<max(r + 1, n) { s -= M[r][c] * x[c] }
        x[r] = s / M[r][r]
    }
    return x
}

private func normalizer(_ pts: [Point]) -> Mat3 {
    let n = Double(pts.count)
    var cx = 0.0, cy = 0.0
    for p in pts { cx += p.x }
    cx /= n
    for p in pts { cy += p.y }
    cy /= n
    var md = 0.0
    for p in pts { md += jsHypot(p.x - cx, p.y - cy) }
    md /= n
    let k = md > 0 ? 2.0.squareRoot() / md : 1
    return Mat3([k, 0, -k * cx, 0, k, -k * cy, 0, 0, 1])
}

/// The homography taking each `src` point to its `dst` point (`solveHomography`).
public func solveHomography(_ src: [Point], _ dst: [Point], weights: [Double]? = nil) throws -> Mat3 {
    if src.count != dst.count || src.count < 4 { throw GeometryError.singular("need 4 or more point pairs") }
    let Ts = normalizer(src)
    let Td = normalizer(dst)
    var AtA = [[Double]](repeating: [Double](repeating: 0, count: 8), count: 8)
    var Atb = [Double](repeating: 0, count: 8)
    func addRow(_ row: [Double], _ rhs: Double, _ w: Double) {
        for i in 0..<8 {
            Atb[i] += w * row[i] * rhs
            for j in 0..<8 { AtA[i][j] += w * row[i] * row[j] }
        }
    }
    for i in 0..<src.count {
        let s = apply(Ts, src[i])
        let d = apply(Td, dst[i])
        let (x, y, X, Y) = (s.x, s.y, d.x, d.y)
        let w = weights?[i] ?? 1
        addRow([x, y, 1, 0, 0, 0, -X * x, -X * y], X, w)
        addRow([0, 0, 0, x, y, 1, -Y * x, -Y * y], Y, w)
    }
    let h = try solveLinear(AtA, Atb)
    let Hn = Mat3([h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1])
    return normalize(multiply(try invert(Td), multiply(Hn, Ts)))
}

/// Homogeneous line ax + by + c = 0.
public typealias Line3 = (Double, Double, Double)

public func lineDistance(_ l: Line3, _ p: Point) -> Double {
    (l.0 * p.x + l.1 * p.y + l.2) / jsHypot(l.0, l.1)
}

public func mapLine(_ H: Mat3, _ l: Line3) -> Line3 {
    let M = transpose(inverted(H)).m
    return (M[0] * l.0 + M[1] * l.1 + M[2] * l.2, M[3] * l.0 + M[4] * l.1 + M[5] * l.2, M[6] * l.0 + M[7] * l.1 + M[8] * l.2)
}

public func horizon(_ H: Mat3) -> Line3 { mapLine(H, (0, 0, 1)) }

/// "Down" on the lane surface at an image point below the horizon (`downAt`).
public func downAt(_ H: Mat3, _ p: Point) -> Point {
    let hz = horizon(H)
    let n = jsHypot(hz.0, hz.1)
    if n < 1e-12 { return Point(0, 1) }
    var dx = hz.0 / n
    var dy = hz.1 / n
    if lineDistance(hz, p) < 0 {
        dx = -dx
        dy = -dy
    }
    return Point(dx, dy)
}
