import XCTest
@testable import TracerCore

/// The fdlibm port against `detMath.ts`, to the bit: the expected bits were made by it.
final class DetMathTests: XCTestCase {
    static let rows: [(UInt64, UInt64, UInt64, UInt64, UInt64?)] = [
        (0x3e112e0be826d695, 0x3ff000000044b830, 0x3e112e0be826d695, 0x3ff0000000000000, 0xc034b927f32bffb8),
        (0xbe9421f5f40d8376, 0x3fefffff5ef051f5, 0xbe9421f5f40d8321, 0x3feffffffffffe6b, nil),
        (0x3f50624dd2f1a9fc, 0x3ff0041919b7ee34, 0x3f50624da5218a62, 0x3feffffef390876c, 0xc01ba18a998fffa0),
        (0xbf947ae147ae147b, 0x3fef5dc99badec5b, 0xbf947a87cda55867, 0x3feffe5c95658d96, nil),
        (0x3fd3333333333333, 0x3ff599058c8c1a96, 0x3fd2e9cd95baba33, 0x3fee921dd42f09ba, 0xbff34378fcbda721),
        (0x3fe921fb54442d18, 0x40018bd669471caa, 0x3fe6a09e667f3bcc, 0x3fe6a09e667f3bcd, 0xbfceeb95b094c193),
        (0x3ff0000000000000, 0x4005bf0a8b14576a, 0x3feaed548f090cee, 0x3fe14a280fb5068c, 0x0),
        (0xbff3333333333333, 0x3fd346c4167a12de, 0xbfedd343a21a55c4, 0x3fd730de943b79d4, nil),
        (0x4004000000000000, 0x40285d6fd931e0bb, 0x3fe326af0dcfcab0, 0xbfe9a2f7ef858b7d, 0x3fed5240f0e0e078),
        (0x400921f9f01b866e, 0x4037240068789162, 0x3ec6428a6aa44cd0, 0xbfefffffffff8420, 0x3ff250cf662abf9a),
        (0xc019333333333333, 0x3f5e16053d9ef831, 0xbf9137a9c2cb3e7e, 0x3feffed789fc7a41, nil),
        (0x4025000000000000, 0x40e1bb7015e84d3b, 0xbfec2677b8f04315, 0xbfde6f3270721e3a, 0x4002cf9dd4b12035),
        (0x4059100000000000, 0x48f8c39b9134bac4, 0xbfd1bf00980dc35c, 0x3feebec72ba6b0ec, 0x40126e4046808320),
        (0x40934a0000000000, 0x7ff0000000000000, 0x3fc29c531dfd031b, 0xbfefa8f2ceb78372, 0x401c79436f818745),
        (0x3fa999999999999a, 0x3ff0d201a422a433, 0x3fa996dea2ff643c, 0x3feff5c31b289258, 0xc007f7427b73e391),
        (0xbfa999999999999a, 0x3fee7078b0a726a6, 0xbfa996dea2ff643c, 0x3feff5c31b289258, nil),
        (0x3fbeb851eb851eb8, 0x3ff20a3a237e05ac, 0x3fbea5758f3ce5cd, 0x3fefc5169dc5b825, 0xc000f64cba970bae),
        (0x3ffb333333333333, 0x4015e552770df8a6, 0x3fefbbb7d72f98b6, 0xbfc07df9f4a26c86, 0x3fe0fae81914a991),
        (0x4085e00000000000, 0x7f0d945df4f8ec8e, 0x3fe16834defaadb0, 0xbfead9f150b2e096, 0x401a344e6741ebab),
        (0xc087200000000000, 0x55, 0x3fef9de0fd73ad9b, 0x3fc3c076a13099ff, nil)
    ]

    func testSameBitsAsTheWebTracer() {
        for (x, e, s, c, l) in Self.rows {
            let v = Double(bitPattern: x)
            XCTAssertEqual(DetMath.exp(v).bitPattern, e, "exp(\(v))")
            XCTAssertEqual(DetMath.sin(v).bitPattern, s, "sin(\(v))")
            XCTAssertEqual(DetMath.cos(v).bitPattern, c, "cos(\(v))")
            if let l = l { XCTAssertEqual(DetMath.log(v).bitPattern, l, "log(\(v))") }
        }
    }

    func testHypotAsV8() {
        XCTAssertEqual(jsHypot(3, 4), 5)
        XCTAssertEqual(jsHypot(0, 0), 0)
        XCTAssertEqual(jsHypot(-2, 0, 0), 2)
    }
}
