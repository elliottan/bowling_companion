import XCTest
@testable import TracerCore

final class StampTests: XCTestCase {
    func testNearestWithinTolerance() {
        // 60 fps stamps, as mp4.ts writes them.
        let m = StampMatcher(sorted: [0, 16667, 33333, 50000, 66667])
        XCTAssertEqual(m.index(of: 16667), 1)
        XCTAssertEqual(m.index(of: 33000), 2)
        XCTAssertEqual(m.index(of: 50000 + 6000), 3)
        XCTAssertEqual(m.index(of: 50000 + 7000), -1)
        XCTAssertEqual(m.index(of: -10000), -1)
        XCTAssertEqual(m.index(of: 6000), 0)
        XCTAssertEqual(m.index(of: 8333), -1)
    }

    func testOneStamp() {
        XCTAssertEqual(StampMatcher(sorted: [1000]).index(of: 900_000), 0)
        XCTAssertEqual(StampMatcher(sorted: []).index(of: 0), -1)
    }
}
