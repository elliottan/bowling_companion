import Foundation

// `exp`, `log`, `sin` and `cos` as `detMath.ts` computes them (fdlibm 5.3 in
// plain double arithmetic), and `Math.hypot` as V8 computes it, so a turn
// fitted here has the same bits as one fitted in the web app. The platform's
// own differ in the last bit on many inputs, and the tracer carries such a
// bit into another decision now and then: with them, shot-03's board at the
// pins read half a board apart (pin frame 194 against 190).
//
// ====================================================
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//
// Developed at SunPro, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.
// ====================================================

public enum DetMath {
    @inline(__always) static func highOf(_ x: Double) -> Int32 { Int32(truncatingIfNeeded: Int64(bitPattern: x.bitPattern) >> 32) }
    @inline(__always) static func lowOf(_ x: Double) -> UInt32 { UInt32(truncatingIfNeeded: x.bitPattern) }
    @inline(__always) static func withHigh(_ x: Double, _ high: Int32) -> Double {
        Double(bitPattern: (UInt64(UInt32(bitPattern: high)) << 32) | (x.bitPattern & 0xffff_ffff))
    }
    @inline(__always) static func fromWords(_ high: Int32, _ low: UInt32) -> Double {
        Double(bitPattern: (UInt64(UInt32(bitPattern: high)) << 32) | UInt64(low))
    }

    static let ln2HI = [6.93147180369123816490e-1, -6.93147180369123816490e-1]
    static let ln2LO = [1.90821492927058770002e-10, -1.90821492927058770002e-10]
    static let invLn2 = 1.4426950408889634
    static let P1 = 1.66666666666666019037e-1
    static let P2 = -2.77777777770155933842e-3
    static let P3 = 6.61375632143793436117e-5
    static let P4 = -1.65339022054652515390e-6
    static let P5 = 4.13813679705723846039e-8
    static let huge = 1e300
    static let twom1000 = 9.33263618503218878990e-302

    /// e to the `x` (fdlibm `__ieee754_exp`).
    public static func exp(_ x0: Double) -> Double {
        var x = x0
        var hx = highOf(x)
        let xsb = Int((UInt32(bitPattern: hx) >> 31) & 1)
        hx &= 0x7fffffff
        var hi = 0.0, lo = 0.0
        var k: Int32 = 0
        if hx >= 0x40862e42 {
            if hx >= 0x7ff00000 {
                if ((UInt32(bitPattern: hx) & 0xfffff) | lowOf(x)) != 0 { return x + x }
                return xsb == 0 ? x : 0
            }
            if x > 7.09782712893383973096e2 { return huge * huge }
            if x < -7.45133219101941108420e2 { return twom1000 * twom1000 }
        }
        if hx > 0x3fd62e42 {
            if hx < 0x3ff0a2b2 {
                hi = x - ln2HI[xsb]
                lo = ln2LO[xsb]
                k = Int32(1 - xsb - xsb)
            } else {
                k = Int32(truncatingIfNeeded: Int64((invLn2 * x + (xsb != 0 ? -0.5 : 0.5)).rounded(.towardZero)))
                hi = x - Double(k) * ln2HI[0]
                lo = Double(k) * ln2LO[0]
            }
            x = hi - lo
        } else if hx < 0x3e300000 {
            if huge + x > 1 { return 1 + x }
        }
        let t = x * x
        let c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))))
        if k == 0 { return 1 - ((x * c) / (c - 2) - x) }
        let y = 1 - (lo - (x * c) / (2 - c) - hi)
        if k >= -1021 { return withHigh(y, highOf(y) &+ (k << 20)) }
        return withHigh(y, highOf(y) &+ ((k + 1000) << 20)) * twom1000
    }

    static let two54 = 1.8014398509481984e16
    static let Lg1 = 0.6666666666666735
    static let Lg2 = 3.999999999940941908e-1
    static let Lg3 = 2.857142874366239149e-1
    static let Lg4 = 2.222219843214978396e-1
    static let Lg5 = 1.818357216161805012e-1
    static let Lg6 = 1.531383769920937332e-1
    static let Lg7 = 1.479819860511658591e-1

    /// The natural logarithm (fdlibm `__ieee754_log`).
    public static func log(_ x0: Double) -> Double {
        var x = x0
        var hx = highOf(x)
        let lx = lowOf(x)
        var k: Int32 = 0
        if hx < 0x00100000 {
            if ((UInt32(bitPattern: hx) & 0x7fffffff) | lx) == 0 { return -.infinity }
            if hx < 0 { return .nan }
            k -= 54
            x *= two54
            hx = highOf(x)
        }
        if hx >= 0x7ff00000 { return x + x }
        k += (hx >> 20) - 1023
        hx &= 0x000fffff
        var i = (hx &+ 0x95f64) & 0x100000
        x = withHigh(x, hx | (i ^ 0x3ff00000))
        k += i >> 20
        let f = x - 1
        if (0x000fffff & (2 &+ hx)) < 3 {
            if f == 0 { return k == 0 ? 0 : Double(k) * ln2HI[0] + Double(k) * ln2LO[0] }
            let R = f * f * (0.5 - 0.3333333333333333 * f)
            return k == 0 ? f - R : Double(k) * ln2HI[0] - (R - Double(k) * ln2LO[0] - f)
        }
        let s = f / (2 + f)
        let dk = Double(k)
        let z = s * s
        i = hx &- 0x6147a
        let w = z * z
        let j = 0x6b851 &- hx
        let t1 = w * (Lg2 + w * (Lg4 + w * Lg6))
        let t2 = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7)))
        i |= j
        let R = t2 + t1
        if i > 0 {
            let hfsq = 0.5 * f * f
            return k == 0 ? f - (hfsq - s * (hfsq + R)) : dk * ln2HI[0] - (hfsq - (s * (hfsq + R) + dk * ln2LO[0]) - f)
        }
        return k == 0 ? f - s * (f - R) : dk * ln2HI[0] - (s * (f - R) - dk * ln2LO[0] - f)
    }

    static let S1 = -1.66666666666666324348e-1
    static let S2 = 8.33333333332248946124e-3
    static let S3 = -1.98412698298579493134e-4
    static let S4 = 2.75573137070700676789e-6
    static let S5 = -2.50507602534068634195e-8
    static let S6 = 1.58969099521155010221e-10

    /// `x | 0` in JavaScript: the number cut to 32 bits.
    @inline(__always) static func toInt32(_ x: Double) -> Int32 {
        if !x.isFinite { return 0 }
        let t = x.rounded(.towardZero)
        return Int32(truncatingIfNeeded: Int64(t.truncatingRemainder(dividingBy: 4294967296.0)))
    }

    static func kernelSin(_ x: Double, _ y: Double, _ iy: Int) -> Double {
        let ix = highOf(x) & 0x7fffffff
        if ix < 0x3e400000 && toInt32(x) == 0 { return x }
        let z = x * x
        let v = z * x
        let r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)))
        if iy == 0 { return x + v * (S1 + z * r) }
        return x - (z * (0.5 * y - v * r) - y - v * S1)
    }

    static let C1 = 4.16666666666666019037e-2
    static let C2 = -1.38888888888741095749e-3
    static let C3 = 2.48015872894767294178e-5
    static let C4 = -2.75573143513906633035e-7
    static let C5 = 2.08757232129817482790e-9
    static let C6 = -1.13596475577881948265e-11

    static func kernelCos(_ x: Double, _ y: Double) -> Double {
        let ix = highOf(x) & 0x7fffffff
        if ix < 0x3e400000 && toInt32(x) == 0 { return 1 }
        let z = x * x
        let r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))))
        if ix < 0x3fd33333 { return 1 - (0.5 * z - (z * r - x * y)) }
        let qx = ix > 0x3fe90000 ? 0.28125 : fromWords(ix - 0x00200000, 0)
        let hz = 0.5 * z - qx
        let a = 1 - qx
        return a - (hz - (z * r - x * y))
    }

    static let invPio2 = 6.36619772367581382433e-1
    static let pio2_1 = 1.57079632673412561417
    static let pio2_1t = 6.07710050650619224932e-11
    static let pio2_2 = 6.07710050630396597660e-11
    static let pio2_2t = 2.02226624879595063154e-21
    static let pio2_3 = 2.02226624871116645580e-21
    static let pio2_3t = 8.47842766036889956997e-32
    static let npio2HW: [Int32] = [
        0x3ff921fb, 0x400921fb, 0x4012d97c, 0x401921fb, 0x401f6a7a, 0x4022d97c, 0x4025fdbb, 0x402921fb, 0x402c463a, 0x402f6a7a, 0x4031475c, 0x4032d97c, 0x40346b9c, 0x4035fdbb,
        0x40378fdb, 0x403921fb, 0x403ab41b, 0x403c463a, 0x403dd85a, 0x403f6a7a, 0x40407e4c, 0x4041475c, 0x4042106c, 0x4042d97c, 0x4043a28c, 0x40446b9c, 0x404534ac, 0x4045fdbb,
        0x4046c6cb, 0x40478fdb, 0x404858eb, 0x404921fb
    ]

    /// `x` less the nearest multiple n of pi/2, as y0 + y1, and n; nil past 2^19 pi/2 (`remPio2`).
    static func remPio2(_ x: Double) -> (n: Int32, y0: Double, y1: Double)? {
        let hx = highOf(x)
        let ix = hx & 0x7fffffff
        if ix < 0x4002d97c {
            if hx > 0 {
                var z = x - pio2_1
                if ix != 0x3ff921fb {
                    let y0 = z - pio2_1t
                    return (1, y0, z - y0 - pio2_1t)
                }
                z -= pio2_2
                let y0 = z - pio2_2t
                return (1, y0, z - y0 - pio2_2t)
            }
            var z = x + pio2_1
            if ix != 0x3ff921fb {
                let y0 = z + pio2_1t
                return (-1, y0, z - y0 + pio2_1t)
            }
            z += pio2_2
            let y0 = z + pio2_2t
            return (-1, y0, z - y0 + pio2_2t)
        }
        if ix <= 0x413921fb {
            let t = abs(x)
            let n = toInt32(t * invPio2 + 0.5)
            let fn = Double(n)
            var r = t - fn * pio2_1
            var w = fn * pio2_1t
            var y0: Double
            if n < 32 && ix != npio2HW[Int(n) - 1] {
                y0 = r - w
            } else {
                let j = ix >> 20
                y0 = r - w
                var i = j - ((highOf(y0) >> 20) & 0x7ff)
                if i > 16 {
                    var t2 = r
                    w = fn * pio2_2
                    r = t2 - w
                    w = fn * pio2_2t - (t2 - r - w)
                    y0 = r - w
                    i = j - ((highOf(y0) >> 20) & 0x7ff)
                    if i > 49 {
                        t2 = r
                        w = fn * pio2_3
                        r = t2 - w
                        w = fn * pio2_3t - (t2 - r - w)
                        y0 = r - w
                    }
                }
            }
            let y1 = r - y0 - w
            if hx < 0 { return (-n, -y0, -y1) }
            return (n, y0, y1)
        }
        return nil
    }

    /// The sine (fdlibm `sin`).
    public static func sin(_ x: Double) -> Double {
        let ix = highOf(x) & 0x7fffffff
        if ix <= 0x3fe921fb { return kernelSin(x, 0, 0) }
        guard let r = remPio2(x) else { return Foundation.sin(x) }
        switch r.n & 3 {
        case 0: return kernelSin(r.y0, r.y1, 1)
        case 1: return kernelCos(r.y0, r.y1)
        case 2: return -kernelSin(r.y0, r.y1, 1)
        default: return -kernelCos(r.y0, r.y1)
        }
    }

    /// The cosine (fdlibm `cos`).
    public static func cos(_ x: Double) -> Double {
        let ix = highOf(x) & 0x7fffffff
        if ix <= 0x3fe921fb { return kernelCos(x, 0) }
        guard let r = remPio2(x) else { return Foundation.cos(x) }
        switch r.n & 3 {
        case 0: return kernelCos(r.y0, r.y1)
        case 1: return -kernelSin(r.y0, r.y1, 1)
        case 2: return -kernelCos(r.y0, r.y1)
        default: return kernelSin(r.y0, r.y1, 1)
        }
    }
}

/// `Math.hypot` as V8 computes it: scaled by the largest, summed with Kahan's compensation.
@inline(__always) public func jsHypot(_ a: Double, _ b: Double) -> Double {
    let x = abs(a), y = abs(b)
    if x == .infinity || y == .infinity { return .infinity }
    if x.isNaN || y.isNaN { return .nan }
    let m = max(x, y)
    if m == 0 { return 0 }
    var sum = 0.0
    var compensation = 0.0
    for v in [x, y] {
        let n = v / m
        let summand = n * n - compensation
        let preliminary = sum + summand
        compensation = (preliminary - sum) - summand
        sum = preliminary
    }
    return sum.squareRoot() * m
}

/// `Math.hypot` of three, as V8 computes it.
public func jsHypot(_ a: Double, _ b: Double, _ c: Double) -> Double {
    let vs = [abs(a), abs(b), abs(c)]
    if vs.contains(.infinity) { return .infinity }
    if vs.contains(where: { $0.isNaN }) { return .nan }
    let m = vs.max()!
    if m == 0 { return 0 }
    var sum = 0.0
    var compensation = 0.0
    for v in vs {
        let n = v / m
        let summand = n * n - compensation
        let preliminary = sum + summand
        compensation = (preliminary - sum) - summand
        sum = preliminary
    }
    return sum.squareRoot() * m
}
