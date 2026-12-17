// swift-tools-version:5.9
import PackageDescription

// The shot tracer's slow parts in Swift (ADR-284): lining each frame up with
// the calibration frame, steadying it onto the empty lane and finding the
// ball's candidates on it. A port of `src/lib/shotTrack` (registration.ts,
// background.ts, ballDetect.ts and what they use), run as the same jobs
// (`TraceJob` in pipeline.ts). `TracerCore` has no Apple framework in it, so
// it builds and is tested on Linux; the iPhone app links it
// (`HeadpinTracerPlugin.swift`), and `tracer-host` runs it for the Node
// harness that compares it with the TypeScript tracer
// (`scripts/shot-tracker/native-compare.ts`).
let package = Package(
    name: "HeadpinTracer",
    platforms: [.iOS(.v15), .macOS(.v12)],
    products: [
        .library(name: "TracerCore", targets: ["TracerCore"]),
        .executable(name: "tracer-host", targets: ["TracerHost"])
    ],
    targets: [
        .target(name: "TracerCore"),
        .executableTarget(name: "TracerHost", dependencies: ["TracerCore"]),
        .testTarget(name: "TracerCoreTests", dependencies: ["TracerCore"])
    ]
)
