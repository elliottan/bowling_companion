import Foundation

// The tracer's slow jobs (`TraceJob` in pipeline.ts but "tail"), run on
// frames this side holds. The frames of a read stay here, and so do the
// pictures the jobs make (steadied frames, the empty lane): the other side
// is handed a small stand-in for each, `{"$native": id, width, height, t}`,
// which it passes back in later jobs, and fetches the pixels of only where it
// needs them (the empty lane, for the trace's last part).

/// A picture this side keeps, as the other side names it.
public struct Handle: Codable, Equatable, Sendable {
    public var native: Int
    public var width: Int
    public var height: Int
    public var t: Double
    public var background: Bool?

    public init(native: Int, width: Int, height: Int, t: Double, background: Bool? = nil) {
        self.native = native
        self.width = width
        self.height = height
        self.t = t
        self.background = background
    }

    enum CodingKeys: String, CodingKey {
        case native = "$native"
        case width, height, t, background
    }
}

public enum TraceJob: Decodable {
    case register(calibFrame: Int, frames: [Int], opts: RegisterOptions)
    case plane(calibFrame: Int, H0: Mat3, geos: [FrameGeometry], opts: PlaneOptions)
    case steady(index: Int, S: Mat3, roi: Roi)
    case median(frames: [Handle])
    case align(index: Int, S: Mat3, H: Mat3, plane: Bool, roi: Roi, bg0: Handle, bg: Handle?, picture: Handle?)

    enum Keys: String, CodingKey {
        case kind, calibFrame, frames, opts, H0, geos, index, S, roi, H, plane, bg0, bg, picture
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: Keys.self)
        let kind = try c.decode(String.self, forKey: .kind)
        switch kind {
        case "register":
            self = .register(calibFrame: try c.decode(Int.self, forKey: .calibFrame), frames: try c.decode([Int].self, forKey: .frames), opts: try c.decodeIfPresent(RegisterOptions.self, forKey: .opts) ?? RegisterOptions())
        case "plane":
            self = .plane(calibFrame: try c.decode(Int.self, forKey: .calibFrame), H0: try c.decode(Mat3.self, forKey: .H0), geos: try c.decode([FrameGeometry].self, forKey: .geos), opts: try c.decodeIfPresent(PlaneOptions.self, forKey: .opts) ?? PlaneOptions())
        case "steady":
            self = .steady(index: try c.decode(Int.self, forKey: .index), S: try c.decode(Mat3.self, forKey: .S), roi: try c.decode(Roi.self, forKey: .roi))
        case "median":
            self = .median(frames: try c.decode([Handle].self, forKey: .frames))
        case "align":
            self = .align(
                index: try c.decode(Int.self, forKey: .index), S: try c.decode(Mat3.self, forKey: .S), H: try c.decode(Mat3.self, forKey: .H),
                plane: try c.decode(Bool.self, forKey: .plane), roi: try c.decode(Roi.self, forKey: .roi), bg0: try c.decode(Handle.self, forKey: .bg0),
                bg: try c.decodeIfPresent(Handle.self, forKey: .bg), picture: try c.decodeIfPresent(Handle.self, forKey: .picture)
            )
        default:
            throw SessionError.bad("no job \(kind) here")
        }
    }
}

public enum SessionError: Error, CustomStringConvertible {
    case bad(String)
    public var description: String {
        switch self {
        case .bad(let why): return why
        }
    }
}

/// What an `align` job gives (`Aligned`).
public struct AlignedResult: Encodable {
    public var S: Mat3
    public var steadied: Handle
    public var candidates: [Candidate]?
}

public struct RegisterResult: Encodable {
    public var matches: [Matches]
    public var patches: Int
}

/// One job's result, as JSON.
public enum JobResult: Encodable {
    case register(RegisterResult)
    case plane([FrameGeometry])
    case picture(Handle)
    case aligned(AlignedResult)

    public func encode(to encoder: Encoder) throws {
        switch self {
        case .register(let r): try r.encode(to: encoder)
        case .plane(let g): try g.encode(to: encoder)
        case .picture(let h): try h.encode(to: encoder)
        case .aligned(let a): try a.encode(to: encoder)
        }
    }
}

/// The frames of the reads, the trace's source among them, and the pictures made from them.
public final class TraceSession: @unchecked Sendable {
    private let lock = NSLock()
    private var reads: [Int: [ByteFrame]] = [:]
    private var nextRead = 1
    private var source: [ByteFrame] = []
    private var pictures: [Int: FloatFrame] = [:]
    private var backgrounds: [Int: Background] = [:]
    private var references: [Int: AlignReference] = [:]
    private var nextHandle = 1

    public init() {}

    /// Keeps a read's frames; returns its id.
    public func addRead(_ frames: [ByteFrame]) -> Int {
        lock.lock()
        defer { lock.unlock() }
        let id = nextRead
        nextRead += 1
        reads[id] = frames
        return id
    }

    public func read(_ id: Int) -> [ByteFrame]? {
        lock.lock()
        defer { lock.unlock() }
        return reads[id]
    }

    /// The trace's frames, in its order: each a read's frame (read id, place in it).
    public func setSource(_ refs: [(read: Int, index: Int)]) throws {
        lock.lock()
        defer { lock.unlock() }
        source = try refs.map { ref in
            guard let frames = reads[ref.read], ref.index >= 0, ref.index < frames.count else { throw SessionError.bad("no frame \(ref.index) of read \(ref.read)") }
            return frames[ref.index]
        }
        pictures.removeAll()
        backgrounds.removeAll()
        references.removeAll()
    }

    /// The trace's frames given directly (the harness).
    public func setSource(_ frames: [ByteFrame]) {
        lock.lock()
        defer { lock.unlock() }
        source = frames
        pictures.removeAll()
        backgrounds.removeAll()
        references.removeAll()
    }

    /// Everything let go: the reads, the source, the pictures.
    public func clear() {
        lock.lock()
        defer { lock.unlock() }
        reads.removeAll()
        source.removeAll()
        pictures.removeAll()
        backgrounds.removeAll()
        references.removeAll()
    }

    private func frame(_ i: Int) throws -> ByteFrame {
        guard i >= 0 && i < source.count else { throw SessionError.bad("no frame \(i) in the trace's \(source.count)") }
        return source[i]
    }

    private func keep(_ f: FloatFrame) -> Handle {
        lock.lock()
        defer { lock.unlock() }
        let id = nextHandle
        nextHandle += 1
        pictures[id] = f
        return Handle(native: id, width: f.width, height: f.height, t: f.t, background: nil)
    }

    private func keep(_ b: Background) -> Handle {
        lock.lock()
        defer { lock.unlock() }
        let id = nextHandle
        nextHandle += 1
        backgrounds[id] = b
        return Handle(native: id, width: b.frame.width, height: b.frame.height, t: b.frame.t, background: true)
    }

    public func picture(_ h: Handle) throws -> FloatFrame {
        lock.lock()
        defer { lock.unlock() }
        if let f = pictures[h.native] { return f }
        if let b = backgrounds[h.native] { return b.frame }
        throw SessionError.bad("no picture \(h.native)")
    }

    public func background(_ h: Handle) throws -> Background {
        lock.lock()
        defer { lock.unlock() }
        guard let b = backgrounds[h.native] else { throw SessionError.bad("no empty lane \(h.native)") }
        return b
    }

    private func reference(_ h: Handle) throws -> AlignReference {
        lock.lock()
        if let r = references[h.native] {
            lock.unlock()
            return r
        }
        lock.unlock()
        let made = AlignReference(try picture(h))
        lock.lock()
        defer { lock.unlock() }
        if let r = references[h.native] { return r }
        references[h.native] = made
        return made
    }

    /// The pixels of a picture as little-endian Float32, and for an empty lane its spread after them.
    public func pixels(_ h: Handle) throws -> Data {
        var data = Data()
        let f = try picture(h)
        f.data.withUnsafeBytes { data.append(contentsOf: $0) }
        if h.background == true {
            let b = try background(h)
            b.spread.withUnsafeBytes { data.append(contentsOf: $0) }
        }
        return data
    }

    /// One batch of jobs, which do not depend on one another, side by side; results in the same order.
    public func run(_ jobs: [TraceJob]) throws -> [JobResult] {
        // An align job reads its reference's patches: made once, before the batch splits.
        for job in jobs { if case .align(_, _, _, _, _, let bg0, _, _) = job { _ = try reference(bg0) } }
        var results = [Result<JobResult, Error>?](repeating: nil, count: jobs.count)
        results.withUnsafeMutableBufferPointer { slots in
            let base = slots.baseAddress!
            DispatchQueue.concurrentPerform(iterations: jobs.count) { k in
                (base + k).pointee = Result { try self.runOne(jobs[k]) }
            }
        }
        return try results.map { try $0!.get() }
    }

    private func runOne(_ job: TraceJob) throws -> JobResult {
        switch job {
        case let .register(calibFrame, frames, opts):
            let pass = RegisterPass(try frame(calibFrame), opts)
            var matches: [Matches] = []
            for i in frames { matches.append(pass.step(i, try frame(i))) }
            return .register(RegisterResult(matches: matches, patches: pass.patchCount))
        case let .plane(calibFrame, H0, geos, opts):
            let pass = PlanePass(try frame(calibFrame), H0, opts)
            var out: [FrameGeometry] = []
            for g in geos { out.append(pass.step(g, try frame(g.index))) }
            return .plane(out)
        case let .steady(index, S, roi):
            return .picture(keep(steady(try frame(index), S, roi)))
        case let .median(frames):
            return .picture(keep(medianBackground(try frames.map { try picture($0) })))
        case let .align(index, S0, H, plane, roi, bg0, bg, picture):
            let f = try frame(index)
            var S = S0
            var steadied = try picture.map { try self.picture($0) } ?? steady(f, S0, roi)
            var handle = picture
            if plane, let R = alignTo(try reference(bg0), steadied) {
                let toRoi = Mat3([1, 0, Double(roi.x0), 0, 1, Double(roi.y0), 0, 0, 1])
                let fromRoi = Mat3([1, 0, -Double(roi.x0), 0, 1, -Double(roi.y0), 0, 0, 1])
                S = normalize(multiply(S0, multiply(toRoi, multiply(R, fromRoi))))
                steadied = steady(f, S, roi)
                handle = nil
            }
            let candidates = try bg.map { findCandidates(steadied, try background($0), roi, S, H, index) }
            return .aligned(AlignedResult(S: S, steadied: handle ?? keep(steadied), candidates: candidates))
        }
    }

    /// A batch as JSON, its results as JSON (NaN and the infinities as strings).
    public func run(json: Data) throws -> Data {
        let jobs = try Self.decoder.decode([TraceJob].self, from: json)
        return try Self.encoder.encode(try run(jobs))
    }

    public static let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.nonConformingFloatDecodingStrategy = .convertFromString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
        return d
    }()

    public static let encoder: JSONEncoder = {
        let e = JSONEncoder()
        e.nonConformingFloatEncodingStrategy = .convertToString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
        return e
    }()
}
