import Foundation
import TracerCore

// The native tracer for the Node harness (`scripts/shot-tracker/native-compare.ts`):
// one JSON request a line on stdin, one JSON answer a line on stdout.
//
//   {"op":"load","path":"dump/shot-01.gray","width":962,"height":718,"times":[...]}
//       the frames `app-read.ts --dump` wrote become the trace's source
//   {"op":"jobs","jobs":[...]}   a batch of `TraceJob`s; answers {"ok":true,"results":[...],"ms":12}
//   {"op":"pixels","handle":{...}} a picture's Float32 pixels, base64 (an empty lane's spread after them)
//   {"op":"quit"}

let session = TraceSession()

func answer(_ object: [String: Any]) {
    let data = try! JSONSerialization.data(withJSONObject: object)
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write("\n".data(using: .utf8)!)
}

func answerRaw(_ prefix: String, _ json: Data, _ suffix: String) {
    FileHandle.standardOutput.write(prefix.data(using: .utf8)!)
    FileHandle.standardOutput.write(json)
    FileHandle.standardOutput.write((suffix + "\n").data(using: .utf8)!)
}

while let line = readLine(strippingNewline: true) {
    guard let request = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any], let op = request["op"] as? String else {
        answer(["ok": false, "error": "not a request"])
        continue
    }
    do {
        switch op {
        case "load":
            let path = request["path"] as! String
            let width = request["width"] as! Int
            let height = request["height"] as! Int
            let times = request["times"] as! [Double]
            let raw = try Data(contentsOf: URL(fileURLWithPath: path))
            let px = width * height
            guard raw.count >= px * times.count else { throw SessionError.bad("\(path) holds \(raw.count / px) frames, not \(times.count)") }
            let bytes = [UInt8](raw)
            let frames = times.enumerated().map { i, t in ByteFrame(width: width, height: height, t: t, data: Array(bytes[(i * px)..<((i + 1) * px)])) }
            session.setSource(frames)
            answer(["ok": true, "frames": frames.count])
        case "jobs":
            let jobs = try JSONSerialization.data(withJSONObject: request["jobs"]!)
            let began = Date()
            let out = try session.run(json: jobs)
            let ms = Date().timeIntervalSince(began) * 1000
            answerRaw("{\"ok\":true,\"ms\":\(ms),\"results\":", out, "}")
        case "pixels":
            let handle = try TraceSession.decoder.decode(Handle.self, from: try JSONSerialization.data(withJSONObject: request["handle"]!))
            answer(["ok": true, "data": try session.pixels(handle).base64EncodedString()])
        case "quit":
            answer(["ok": true])
            exit(0)
        default:
            throw SessionError.bad("no op \(op)")
        }
    } catch {
        answer(["ok": false, "error": "\(error)"])
    }
}
