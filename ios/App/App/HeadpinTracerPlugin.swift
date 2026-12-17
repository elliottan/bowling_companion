import AVFoundation
import Capacitor
import CoreVideo
import Foundation
import TracerCore

/// The shot tracer's slow parts, natively (ADR-284).
///
/// The page plans every read and runs the trace's decisions; this reads the
/// frames (AVAssetReader, the luma plane of each frame turned to the tracer's
/// grey by `TracerCore.planeGray`, the same bytes the page's own reader makes)
/// and runs the trace's heavy jobs (`TracerCore.TraceSession`) on the frames it
/// read, so no frame crosses the bridge one by one. The page gets each read's
/// frames once, as one file, for the lane search it runs itself.
///
/// Only a video with a path on this phone comes here: one the app's own camera
/// recorded. A video picked from the library is read by the page, as before.
@objc(HeadpinTracerPlugin)
public class HeadpinTracerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HeadpinTracerPlugin"
    public let jsName = "HeadpinTracer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSource", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "runJobs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pixels", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "release", returnType: CAPPluginReturnPromise)
    ]

    private let session = TraceSession()
    private let work = DispatchQueue(label: "app.headpin.tracer", qos: .userInitiated)

    /// Where the frames and pictures handed to the page are written; emptied on `release`.
    private lazy var folder: URL = {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("tracer", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }()

    private static func numbers(_ call: CAPPluginCall, _ key: String) -> [Int] {
        (call.getArray(key) ?? []).compactMap { ($0 as? NSNumber)?.intValue }
    }

    /// Reads the frames the page planned (`readPick`): `path` (a file URL or a
    /// path), `stamps` (every sample decoded, microseconds, ascending) with
    /// `places` (each one's place in the read, -1 for a frame not kept), the
    /// shown picture's `top` and `bottom` (fractions), the kept size `width`
    /// by `height` after its `turn`. Resolves `{read, path, width, height,
    /// times}`: the read's id, and its frames one after another in `path`.
    @objc func read(_ call: CAPPluginCall) {
        guard let raw = call.getString("path") else { return call.reject("no path") }
        let url = raw.hasPrefix("file:") ? URL(string: raw) : URL(fileURLWithPath: raw)
        guard let url else { return call.reject("not a file: \(raw)") }
        let stamps = Self.numbers(call, "stamps")
        let places = Self.numbers(call, "places")
        guard stamps.count == places.count, !stamps.isEmpty else { return call.reject("no frames asked for") }
        let top = call.getDouble("top") ?? 0
        let bottom = call.getDouble("bottom") ?? 0
        let width = call.getInt("width") ?? 0
        let height = call.getInt("height") ?? 0
        let turn = call.getInt("turn") ?? 0
        guard width > 0, height > 0 else { return call.reject("no size") }
        work.async { [weak self] in
            guard let self else { return }
            do {
                let began = Date()
                let frames = try Self.decode(url: url, stamps: stamps, places: places, top: top, bottom: bottom, width: width, height: height, turn: turn)
                let id = self.session.addRead(frames)
                var bytes = Data(capacity: frames.count * width * height)
                for f in frames { f.data.withUnsafeBufferPointer { bytes.append($0) } }
                let out = self.folder.appendingPathComponent("read-\(id).gray")
                try bytes.write(to: out)
                call.resolve([
                    "read": id,
                    "path": out.absoluteString,
                    "width": width,
                    "height": height,
                    "times": frames.map { $0.t },
                    "ms": Date().timeIntervalSince(began) * 1000
                ])
            } catch {
                call.reject("native read: \(error)")
            }
        }
    }

    enum ReadError: Error, CustomStringConvertible {
        case noTrack, reader(String), noFrames
        var description: String {
            switch self {
            case .noTrack: return "no video track"
            case let .reader(why): return "reader: \(why)"
            case .noFrames: return "no frame matched the planned times"
            }
        }
    }

    /// The planned frames of `url`, in the read's order (a frame the decoder never gave left out).
    static func decode(url: URL, stamps: [Int], places: [Int], top: Double, bottom: Double, width: Int, height: Int, turn: Int) throws -> [ByteFrame] {
        let asset = AVURLAsset(url: url)
        guard let track = asset.tracks(withMediaType: .video).first else { throw ReadError.noTrack }
        let reader = try AVAssetReader(asset: asset)
        // 4 ms either side of the first and last stamps; the reader starts at the keyframe before on its own.
        let start = CMTime(value: CMTimeValue(stamps[0] - 4000), timescale: 1_000_000)
        let end = CMTime(value: CMTimeValue(stamps[stamps.count - 1] + 4000), timescale: 1_000_000)
        reader.timeRange = CMTimeRange(start: CMTimeMaximum(.zero, start), end: end)
        // Video range: the luma plane as recorded, brought to full range as the page does.
        let output = AVAssetReaderTrackOutput(track: track, outputSettings: [
            kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange
        ])
        output.alwaysCopiesSampleData = false
        guard reader.canAdd(output) else { throw ReadError.reader("cannot add the output") }
        reader.add(output)
        guard reader.startReading() else { throw ReadError.reader(reader.error?.localizedDescription ?? "did not start") }

        let matcher = StampMatcher(sorted: stamps)
        let quarter = ((turn % 180) + 180) % 180 != 0
        let outW = quarter ? height : width
        let outH = quarter ? width : height
        let count = (places.max() ?? -1) + 1
        var made = [ByteFrame?](repeating: nil, count: count)
        let lock = NSLock()
        let group = DispatchGroup()
        let lanes = DispatchQueue(label: "app.headpin.tracer.gray", attributes: .concurrent)
        // A few frames turned to grey at once; the decoder's buffers are few, so no more are held.
        let inFlight = DispatchSemaphore(value: 4)
        while let sample = output.copyNextSampleBuffer() {
            let pts = CMSampleBufferGetPresentationTimeStamp(sample)
            guard pts.isNumeric, let buffer = CMSampleBufferGetImageBuffer(sample) else { continue }
            let at = Int((CMTimeGetSeconds(pts) * 1e6).rounded())
            let k = matcher.index(of: at)
            guard k >= 0, places[k] >= 0 else { continue }
            let place = places[k]
            let t = Double(stamps[k]) / 1e6
            inFlight.wait()
            group.enter()
            lanes.async {
                defer {
                    inFlight.signal()
                    group.leave()
                }
                CVPixelBufferLockBaseAddress(buffer, .readOnly)
                defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
                guard let base = CVPixelBufferGetBaseAddressOfPlane(buffer, 0) else { return }
                let planeW = CVPixelBufferGetWidthOfPlane(buffer, 0)
                let planeH = CVPixelBufferGetHeightOfPlane(buffer, 0)
                let stride = CVPixelBufferGetBytesPerRowOfPlane(buffer, 0)
                let crop = planeCrop(top: top, bottom: bottom, planeW: planeW, planeH: planeH, turn: turn)
                let gray = planeGray(base.assumingMemoryBound(to: UInt8.self), stride: stride, crop: crop, outW: outW, outH: outH, turn: turn, limited: true)
                lock.lock()
                made[place] = ByteFrame(width: width, height: height, t: t, data: gray)
                lock.unlock()
            }
        }
        group.wait()
        if reader.status == .failed { throw ReadError.reader(reader.error?.localizedDescription ?? "failed") }
        let frames = made.compactMap { $0 }
        if frames.isEmpty { throw ReadError.noFrames }
        return frames
    }

    /// The trace's frames: `reads` and `indexes`, each a read's frame and its place in it.
    @objc func setSource(_ call: CAPPluginCall) {
        let reads = Self.numbers(call, "reads")
        let indexes = Self.numbers(call, "indexes")
        guard reads.count == indexes.count else { return call.reject("reads and indexes differ") }
        work.async { [weak self] in
            guard let self else { return }
            do {
                try self.session.setSource(zip(reads, indexes).map { (read: $0, index: $1) })
                call.resolve()
            } catch {
                call.reject("\(error)")
            }
        }
    }

    /// One batch of the trace's jobs, `json` (`encodeJobs`); resolves `{json}`, their results in order.
    @objc func runJobs(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else { return call.reject("no jobs") }
        work.async { [weak self] in
            guard let self else { return }
            do {
                let out = try self.session.run(json: Data(json.utf8))
                call.resolve(["json": String(decoding: out, as: UTF8.self)])
            } catch {
                call.reject("\(error)")
            }
        }
    }

    /// A picture's pixels (`handle`, as the jobs named it), written to a file: resolves `{path}`.
    @objc func pixels(_ call: CAPPluginCall) {
        guard let id = call.getInt("native"), let width = call.getInt("width"), let height = call.getInt("height") else {
            return call.reject("no picture")
        }
        let handle = Handle(native: id, width: width, height: height, t: call.getDouble("t") ?? 0, background: call.getBool("background"))
        work.async { [weak self] in
            guard let self else { return }
            do {
                let data = try self.session.pixels(handle)
                let out = self.folder.appendingPathComponent("picture-\(id).f32")
                try data.write(to: out)
                call.resolve(["path": out.absoluteString])
            } catch {
                call.reject("\(error)")
            }
        }
    }

    /// Lets everything go: the reads, the pictures and their files.
    @objc func release(_ call: CAPPluginCall) {
        work.async { [weak self] in
            guard let self else { return }
            self.session.clear()
            try? FileManager.default.removeItem(at: self.folder)
            try? FileManager.default.createDirectory(at: self.folder, withIntermediateDirectories: true)
            call.resolve()
        }
    }
}
