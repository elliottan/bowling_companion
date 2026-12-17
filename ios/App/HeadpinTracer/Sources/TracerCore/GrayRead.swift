import Foundation

// A decoded frame's luma plane to the tracer's grey, as `planeGray` and
// `toFullRange` make it in the web app (`marking.ts`, `grayRange.ts`): the
// band cropped, every output pixel the average of the area it covers
// (`resampleGray`, Float32 as there), turned for showing (`rotateGray`), and
// a limited range plane brought to full range. Byte for byte the same, so a
// frame read here is the frame the web app would have read.

/// The weights `resampleGray` lays `dst` cells over `src` cells with (`areaWeights`).
struct AreaWeights {
    let taps: Int
    let first: [Int]
    let weights: [Float]

    init(_ src: Int, _ dst: Int) {
        let k = Double(src) / Double(dst)
        let taps = min(src, Int(k.rounded(.up)) + 1)
        var first = [Int](repeating: 0, count: dst)
        var weights = [Float](repeating: 0, count: dst * taps)
        for i in 0..<dst {
            let a = Double(i) * k
            let b = min(Double(src), Double(i + 1) * k)
            first[i] = min(Int(a.rounded(.down)), max(0, src - taps))
            for t in 0..<taps {
                let j = Double(first[i] + t)
                weights[i * taps + t] = Float(max(0, min(b, j + 1) - max(a, j)) / (b - a))
            }
        }
        self.taps = taps
        self.first = first
        self.weights = weights
    }
}

/// What a Uint8ClampedArray stores for a number: rounded half to even, clamped to 0...255.
@inline(__always) func clampedByte(_ v: Float) -> UInt8 {
    if !(v > 0) { return 0 }
    if v >= 255 { return 255 }
    return UInt8(v.rounded(.toNearestOrEven))
}

/// A grey plane (`srcW` by `srcH`, `stride` bytes a row from `src`) scaled to `dstW` by `dstH` by area (`resampleGray`).
public func resampleGray(_ src: UnsafePointer<UInt8>, _ srcW: Int, _ srcH: Int, _ stride: Int, _ dstW: Int, _ dstH: Int) -> [UInt8] {
    let across = AreaWeights(srcW, dstW)
    let down = AreaWeights(srcH, dstH)
    var rows = [Float](repeating: 0, count: dstW * srcH)
    across.weights.withUnsafeBufferPointer { aw in
        across.first.withUnsafeBufferPointer { af in
            rows.withUnsafeMutableBufferPointer { out in
                for y in 0..<srcH {
                    let row = src + y * stride
                    let to = y * dstW
                    for x in 0..<dstW {
                        let at = row + af[x]
                        let w = x * across.taps
                        var sum = 0.0
                        for i in 0..<across.taps { sum += Double(aw[w + i]) * Double(at[i]) }
                        out[to + x] = Float(sum)
                    }
                }
            }
        }
    }
    var out = [UInt8](repeating: 0, count: dstW * dstH)
    var acc = [Float](repeating: 0, count: dstW)
    rows.withUnsafeBufferPointer { rows in
        for y in 0..<dstH {
            for x in 0..<dstW { acc[x] = 0 }
            for i in 0..<down.taps {
                let w = down.weights[y * down.taps + i]
                if w == 0 { continue }
                let from = (down.first[y] + i) * dstW
                let wd = Double(w)
                for x in 0..<dstW { acc[x] = Float(Double(acc[x]) + wd * Double(rows[from + x])) }
            }
            for x in 0..<dstW { out[y * dstW + x] = clampedByte(acc[x]) }
        }
    }
    return out
}

/// A grey picture `width` by `height` turned `degrees` clockwise (`rotateGray`).
public func rotateGray(_ src: [UInt8], _ width: Int, _ height: Int, _ degrees: Int) -> [UInt8] {
    let turn = ((degrees % 360) + 360) % 360
    if turn == 0 { return src }
    var out = [UInt8](repeating: 0, count: width * height)
    for y in 0..<height {
        for x in 0..<width {
            let v = src[y * width + x]
            if turn == 90 { out[x * height + (height - 1 - y)] = v }
            else if turn == 180 { out[(height - 1 - y) * width + (width - 1 - x)] = v }
            else { out[(width - 1 - x) * height + y] = v }
        }
    }
    return out
}

/// Limited range to full: 16 to 0, 235 to 255, rounded as `Math.round` does (`toFullRange`).
private let expand: [UInt8] = (0..<256).map { v in
    clampedByte(Float(jsRound(Double((v - 16) * 255) / 219)))
}

public func toFullRange(_ gray: inout [UInt8]) {
    for i in 0..<gray.count { gray[i] = expand[Int(gray[i])] }
}

/// The rectangle of a stored plane a band of the shown picture's rows is (`planeCrop`).
public func planeCrop(top: Double, bottom: Double, planeW: Int, planeH: Int, turn: Int) -> (x: Int, y: Int, w: Int, h: Int) {
    let t = ((turn % 360) + 360) % 360
    let across = t % 180 == 0 ? planeH : planeW
    var y = 0, h = across
    if bottom > top {
        y = max(0, min(across - 2, 2 * Int((top * Double(across) / 2).rounded(.down))))
        let end = min(across, 2 * Int((bottom * Double(across) / 2).rounded(.up)))
        h = max(2, end - y)
    }
    let from = t == 0 || t == 90 ? y : across - y - h
    return t % 180 == 0 ? (0, from, planeW, h) : (from, 0, h, planeH)
}

/// A frame's luma plane to the read's grey (`planeGray`, then `toFullRange` for a limited plane).
/// `outW` by `outH` is the picture before turning.
public func planeGray(_ plane: UnsafePointer<UInt8>, stride: Int, crop: (x: Int, y: Int, w: Int, h: Int), outW: Int, outH: Int, turn: Int, limited: Bool) -> [UInt8] {
    var g = rotateGray(resampleGray(plane + crop.y * stride + crop.x, crop.w, crop.h, stride, outW, outH), outW, outH, turn)
    if limited { toFullRange(&g) }
    return g
}
