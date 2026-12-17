import XCTest
@testable import TracerCore

final class GeometryTests: XCTestCase {
    func testSolveHomographyRoundTrips() throws {
        let H = Mat3([1.2, 0.1, 30, -0.05, 0.9, 12, 0.0004, 0.0002, 1])
        let src = [Point(0, 0), Point(100, 0), Point(0, 80), Point(100, 80), Point(50, 40)]
        let dst = src.map { apply(H, $0) }
        let G = try solveHomography(src, dst)
        for i in 0..<9 { XCTAssertEqual(G[i], H[i], accuracy: 1e-9) }
    }
}
