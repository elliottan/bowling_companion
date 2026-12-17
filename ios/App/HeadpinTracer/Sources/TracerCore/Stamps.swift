/// A decoded frame's timestamp to the sample it is (`nearestStamp` in
/// `src/lib/shotTrack/mp4.ts`): the nearest of the read's stamps, within 40% of
/// the shortest step between them, else none. A frame is matched by its time,
/// never by how many came before it.
public struct StampMatcher: Sendable {
    public let sorted: [Int]
    private let tolerance: Double

    /// `sorted`: the stamps of the samples decoded (microseconds, ascending).
    public init(sorted: [Int]) {
        self.sorted = sorted
        var step = Int.max
        if sorted.count > 1 {
            for i in 1..<sorted.count where sorted[i] > sorted[i - 1] { step = min(step, sorted[i] - sorted[i - 1]) }
        }
        tolerance = step == Int.max ? 1e6 : 0.4 * Double(step)
    }

    /// The index in `sorted` of the stamp `at` belongs to, or -1.
    public func index(of at: Int) -> Int {
        if sorted.isEmpty { return -1 }
        var lo = 0, hi = sorted.count - 1
        while lo < hi {
            let mid = (lo + hi) >> 1
            if sorted[mid] < at { lo = mid + 1 } else { hi = mid }
        }
        var best = lo
        if lo > 0 && abs(sorted[lo - 1] - at) <= abs(sorted[lo] - at) { best = lo - 1 }
        return Double(abs(sorted[best] - at)) <= tolerance ? best : -1
    }
}
