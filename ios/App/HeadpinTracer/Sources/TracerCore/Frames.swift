import Foundation

// Grey pictures (`GrayFrame` in types.ts) and the pixel helpers of `image.ts`
// the slow parts use. A frame read from the video is bytes; a picture made
// from one (steadied, a median, a quarter-size copy) is floats, NaN where
// nothing was seen, as the Float32Arrays are in TypeScript.

public protocol PixelValue: Sendable {
    var double: Double { get }
    var float: Float { get }
    static var isByte: Bool { get }
}

extension UInt8: PixelValue {
    @inlinable public var double: Double { Double(self) }
    @inlinable public var float: Float { Float(self) }
    public static var isByte: Bool { true }
}

extension Float: PixelValue {
    @inlinable public var double: Double { Double(self) }
    @inlinable public var float: Float { self }
    public static var isByte: Bool { false }
}

public final class Frame<T: PixelValue>: @unchecked Sendable {
    public let width: Int
    public let height: Int
    public var t: Double
    public var data: [T]

    public init(width: Int, height: Int, t: Double, data: [T]) {
        precondition(data.count == width * height, "a frame's data is width by height")
        self.width = width
        self.height = height
        self.t = t
        self.data = data
    }

    /// The picture's sums over every rectangle from its top left corner,
    /// (width + 1) by (height + 1) (`integral`). Not kept: at 8 bytes a pixel,
    /// a clip's worth would not fit in a phone's memory.
    public func integral() -> [Double] {
        let w = width
        let W = w + 1
        var I = [Double](repeating: 0, count: W * (height + 1))
        data.withUnsafeBufferPointer { d in
            I.withUnsafeMutableBufferPointer { out in
                for y in 0..<height {
                    var row = 0.0
                    for x in 0..<w {
                        row += d[y * w + x].double
                        out[(y + 1) * W + x + 1] = out[y * W + x + 1] + row
                    }
                }
            }
        }
        return I
    }
}

public typealias ByteFrame = Frame<UInt8>
public typealias FloatFrame = Frame<Float>

/// The rectangle of the calibration frame the lane is steadied in (`Roi`).
public struct Roi: Codable, Equatable, Sendable {
    public var x0: Int
    public var y0: Int
    public var width: Int
    public var height: Int
    public init(x0: Int, y0: Int, width: Int, height: Int) {
        self.x0 = x0
        self.y0 = y0
        self.width = width
        self.height = height
    }
}

/// Fill a `width` by `height` picture whose pixel (x, y) is read from `src` at
/// `M (x + x0, y + y0)`, bilinear; NaN outside `src` (`warp`).
public func warp<T: PixelValue>(_ src: Frame<T>, _ M: Mat3, _ x0: Int, _ y0: Int, _ width: Int, _ height: Int) -> FloatFrame {
    var out = [Float](repeating: 0, count: width * height)
    let m = M.m
    let (m0, m1, m2, m3, m4, m5, m6, m7, m8) = (m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8])
    let sw = src.width
    let sh = src.height
    let xMax = Double(sw - 1)
    let yMax = Double(sh - 1)
    src.data.withUnsafeBufferPointer { d in
        out.withUnsafeMutableBufferPointer { o in
            for y in 0..<height {
                let py = Double(y + y0)
                for x in 0..<width {
                    let px = Double(x + x0)
                    let w = m6 * px + m7 * py + m8
                    let sx = (m0 * px + m1 * py + m2) / w
                    let sy = (m3 * px + m4 * py + m5) / w
                    if !(sx >= 0 && sy >= 0 && sx <= xMax && sy <= yMax) {
                        o[y * width + x] = .nan
                        continue
                    }
                    let ix = min(Int(sx.rounded(.down)), sw - 2)
                    let iy = min(Int(sy.rounded(.down)), sh - 2)
                    let fx = sx - Double(ix)
                    let fy = sy - Double(iy)
                    let i = iy * sw + ix
                    let a = d[i].double, b = d[i + 1].double, c = d[i + sw].double, e = d[i + sw + 1].double
                    let top = a + (b - a) * fx
                    let bot = c + (e - c) * fx
                    o[y * width + x] = Float(top + (bot - top) * fy)
                }
            }
        }
    }
    return FloatFrame(width: width, height: height, t: src.t, data: out)
}

/// Shrink by an integer factor, averaging each block (`downsample`).
public func downsample<T: PixelValue>(_ f: Frame<T>, _ k: Int) -> FloatFrame {
    let w = f.width / k
    let h = f.height / k
    var out = [Float](repeating: 0, count: w * h)
    let kk = Double(k * k)
    f.data.withUnsafeBufferPointer { d in
        out.withUnsafeMutableBufferPointer { o in
            for y in 0..<h {
                for x in 0..<w {
                    var s = 0.0
                    for j in 0..<k {
                        let row = (y * k + j) * f.width + x * k
                        for i in 0..<k { s += d[row + i].double }
                    }
                    o[y * w + x] = Float(s / kk)
                }
            }
        }
    }
    return FloatFrame(width: w, height: h, t: f.t, data: out)
}

/// Median of the first `n` values of `a`, reordering them (`medianOf`).
@inlinable public func medianOf(_ a: UnsafeMutableBufferPointer<Double>, _ n: Int) -> Double {
    let m = n >> 1
    select(a, n, m)
    if n % 2 == 1 { return a[m] }
    var below = a[0]
    if m > 1 { for i in 1..<m where a[i] > below { below = a[i] } }
    return (below + a[m]) / 2
}

/// Hoare's selection, as `select` in image.ts.
@inlinable public func select(_ a: UnsafeMutableBufferPointer<Double>, _ n: Int, _ k: Int) {
    var lo = 0
    var hi = n - 1
    while hi > lo {
        let mid = (lo + hi) >> 1
        if a[mid] < a[lo] { a.swapAt(mid, lo) }
        if a[hi] < a[lo] { a.swapAt(hi, lo) }
        if a[hi] < a[mid] { a.swapAt(hi, mid) }
        a.swapAt(lo, mid)
        let p = a[lo]
        var i = lo
        var j = hi + 1
        while true {
            repeat { i += 1 } while i <= hi && a[i] < p
            repeat { j -= 1 } while a[j] > p
            if i >= j { break }
            a.swapAt(i, j)
        }
        a.swapAt(lo, j)
        if j == k { return }
        if j < k { lo = j + 1 } else { hi = j - 1 }
    }
}

/// Median of the finite values; NaN when there are none (`median`).
public func median(_ values: [Double]) -> Double {
    var a = values.filter { $0.isFinite }
    if a.isEmpty { return .nan }
    let n = a.count
    return a.withUnsafeMutableBufferPointer { medianOf($0, n) }
}

/// Offset in [-0.5, 0.5] of a peak through three samples (`parabolaPeak`).
@inlinable public func parabolaPeak(_ left: Double, _ mid: Double, _ right: Double) -> Double {
    let den = left - 2 * mid + right
    if den == 0 || !den.isFinite { return 0 }
    return max(-0.5, min(0.5, (0.5 * (left - right)) / den))
}
