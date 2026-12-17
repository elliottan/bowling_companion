import Foundation
import Capacitor
import UIKit
import AVFoundation
import CoreMotion

/// The shot tracer's own camera (ADR-283): a full-screen recorder that films
/// a shot the way the tracer reads best, rather than the system camera's way.
///
/// - Portrait, 1080p at 60 frames a second, H.264 (WebCodecs in the page
///   decodes it everywhere; HEVC it does not always), no sound.
/// - No video stabilisation: it warps the picture frame by frame, and the
///   tracer works out the camera's own movement from the lane itself.
/// - Focus, exposure and white balance follow the scene until recording
///   starts, then lock, so the lane does not brighten or blur mid-shot.
///   Exposure is kept short (1/240 s at most) so the ball is not a streak.
/// - An outline of the lane to line the shot up with, the same band of the
///   picture the tracer was tuned on (`DEFAULT_BAND` in `shotStart.ts`).
/// - A steadiness light from the gyroscope.
///
/// The page decides every word on the screen (`strings`, in the bowler's
/// language) and what to do with the file; this only films. `record` resolves
/// `{path, width, height, fps, duration}` for the file it wrote in the app's
/// temporary folder, or `{cancelled: true}`; it rejects with code "denied"
/// when the bowler has not allowed the camera.
@objc(HeadpinCameraPlugin)
public class HeadpinCameraPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HeadpinCameraPlugin"
    public let jsName = "HeadpinCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "record", returnType: CAPPluginReturnPromise)
    ]

    @objc func available(_ call: CAPPluginCall) {
        let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back)
        call.resolve(["available": camera != nil])
    }

    @objc func record(_ call: CAPPluginCall) {
        let strings = ShotCameraStrings(call.getObject("strings") ?? [:])
        let maxSeconds = call.getDouble("maxSeconds") ?? 15
        let present = { [weak self] in
            DispatchQueue.main.async {
                guard var top = self?.bridge?.viewController else {
                    call.reject("The camera has no screen to sit on")
                    return
                }
                while let presented = top.presentedViewController { top = presented }
                let camera = ShotCameraViewController(strings: strings, maxSeconds: maxSeconds) { outcome in
                    switch outcome {
                    case .cancelled:
                        call.resolve(["cancelled": true])
                    case .failed(let why):
                        call.reject(why)
                    case .recorded(let url, let size, let fps, let duration):
                        call.resolve([
                            "path": url.absoluteString,
                            "width": size.width,
                            "height": size.height,
                            "fps": fps,
                            "duration": duration
                        ])
                    }
                }
                camera.modalPresentationStyle = .fullScreen
                top.present(camera, animated: true)
            }
        }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            present()
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { granted in
                if granted { present() } else { call.reject("The camera is not allowed", "denied") }
            }
        default:
            call.reject("The camera is not allowed", "denied")
        }
    }
}

/// The words on the camera's screen, from the page.
struct ShotCameraStrings {
    let lineUp: String
    let steady: String
    let unsteady: String
    let recording: String
    let cancel: String
    let record: String
    let stop: String

    init(_ o: JSObject) {
        lineUp = o["lineUp"] as? String ?? "Line the lane up with the outline: the foul line on the bottom edge, the pins at the top."
        steady = o["steady"] as? String ?? "Steady"
        unsteady = o["unsteady"] as? String ?? "Hold the phone still"
        recording = o["recording"] as? String ?? "Recording. Stop once the pins fall."
        cancel = o["cancel"] as? String ?? "Cancel"
        record = o["record"] as? String ?? "Record"
        stop = o["stop"] as? String ?? "Stop"
    }
}

enum ShotCameraOutcome {
    case cancelled
    case failed(String)
    case recorded(URL, CGSize, Double, Double)
}

/// Where the outline sits, as shares of the picture's width and height (portrait):
/// the foul line across the bottom, the pin deck across the top, inside the
/// tracer's band (30% to 72% of the height), with the foul line clear of the
/// band's bottom fifth (`FOUL_LOW` in `readShot.ts`).
private enum Guide {
    static let foulY: CGFloat = 0.62
    static let foulHalfWidth: CGFloat = 0.27
    static let pinsY: CGFloat = 0.35
    static let pinsHalfWidth: CGFloat = 0.06
}

final class ShotCameraViewController: UIViewController, AVCaptureFileOutputRecordingDelegate {
    private let strings: ShotCameraStrings
    private let maxSeconds: Double
    private var done: ((ShotCameraOutcome) -> Void)?

    private let session = AVCaptureSession()
    private let queue = DispatchQueue(label: "app.headpin.camera")
    private let output = AVCaptureMovieFileOutput()
    private var device: AVCaptureDevice?
    private var fps: Double = 60
    private let preview = AVCaptureVideoPreviewLayer()
    private let outline = CAShapeLayer()
    private let motion = CMMotionManager()
    private var shake: Double = 0

    private let hint = UILabel()
    private let steadiness = UILabel()
    private let recordButton = UIButton(type: .custom)
    private let cancelButton = UIButton(type: .system)
    private var stopTimer: Timer?
    private var startedAt: Date?

    init(strings: ShotCameraStrings, maxSeconds: Double, done: @escaping (ShotCameraOutcome) -> Void) {
        self.strings = strings
        self.maxSeconds = maxSeconds
        self.done = done
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation { .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        // The whole picture, letterboxed: what is shown is what the tracer gets.
        preview.session = session
        preview.videoGravity = .resizeAspect
        view.layer.addSublayer(preview)

        outline.strokeColor = UIColor.white.withAlphaComponent(0.85).cgColor
        outline.fillColor = UIColor.white.withAlphaComponent(0.06).cgColor
        outline.lineWidth = 2
        outline.lineDashPattern = [8, 6]
        view.layer.addSublayer(outline)

        hint.text = strings.lineUp
        hint.textColor = .white
        hint.font = .preferredFont(forTextStyle: .subheadline)
        hint.adjustsFontForContentSizeCategory = true
        hint.numberOfLines = 0
        hint.textAlignment = .center
        hint.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(hint)

        steadiness.font = .preferredFont(forTextStyle: .footnote)
        steadiness.adjustsFontForContentSizeCategory = true
        steadiness.textAlignment = .center
        steadiness.layer.cornerRadius = 12
        steadiness.layer.masksToBounds = true
        steadiness.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(steadiness)

        cancelButton.setTitle(strings.cancel, for: .normal)
        cancelButton.tintColor = .white
        cancelButton.titleLabel?.font = .preferredFont(forTextStyle: .body)
        cancelButton.addTarget(self, action: #selector(cancel), for: .touchUpInside)
        cancelButton.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(cancelButton)

        recordButton.backgroundColor = .systemRed
        recordButton.layer.cornerRadius = 36
        recordButton.layer.borderColor = UIColor.white.cgColor
        recordButton.layer.borderWidth = 5
        recordButton.accessibilityLabel = strings.record
        recordButton.addTarget(self, action: #selector(toggleRecording), for: .touchUpInside)
        recordButton.translatesAutoresizingMaskIntoConstraints = false
        recordButton.isEnabled = false
        view.addSubview(recordButton)

        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            hint.topAnchor.constraint(equalTo: guide.topAnchor, constant: 12),
            hint.leadingAnchor.constraint(equalTo: guide.leadingAnchor, constant: 20),
            hint.trailingAnchor.constraint(equalTo: guide.trailingAnchor, constant: -20),
            steadiness.topAnchor.constraint(equalTo: hint.bottomAnchor, constant: 10),
            steadiness.centerXAnchor.constraint(equalTo: guide.centerXAnchor),
            steadiness.heightAnchor.constraint(equalToConstant: 24),
            steadiness.widthAnchor.constraint(greaterThanOrEqualToConstant: 96),
            recordButton.bottomAnchor.constraint(equalTo: guide.bottomAnchor, constant: -20),
            recordButton.centerXAnchor.constraint(equalTo: guide.centerXAnchor),
            recordButton.widthAnchor.constraint(equalToConstant: 72),
            recordButton.heightAnchor.constraint(equalToConstant: 72),
            cancelButton.centerYAnchor.constraint(equalTo: recordButton.centerYAnchor),
            cancelButton.leadingAnchor.constraint(equalTo: guide.leadingAnchor, constant: 24)
        ])

        queue.async { [weak self] in self?.configure() }
        startMotion()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        preview.frame = view.bounds
        drawOutline()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        motion.stopGyroUpdates()
        stopTimer?.invalidate()
        queue.async { [session] in session.stopRunning() }
    }

    // MARK: The session

    private func configure() {
        session.beginConfiguration()
        session.sessionPreset = .inputPriority
        guard let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
              let input = try? AVCaptureDeviceInput(device: camera),
              session.canAddInput(input), session.canAddOutput(output) else {
            session.commitConfiguration()
            finish(.failed("The camera could not be opened"))
            return
        }
        session.addInput(input)
        session.addOutput(output)
        device = camera
        chooseFormat(camera)

        if let connection = output.connection(with: .video) {
            if connection.isVideoStabilizationSupported { connection.preferredVideoStabilizationMode = .off }
            if #available(iOS 17.0, *) {
                if connection.isVideoRotationAngleSupported(90) { connection.videoRotationAngle = 90 }
            } else if connection.isVideoOrientationSupported {
                connection.videoOrientation = .portrait
            }
            if output.availableVideoCodecTypes.contains(.h264) {
                output.setOutputSettings([AVVideoCodecKey: AVVideoCodecType.h264], for: connection)
            }
        }
        session.commitConfiguration()
        session.startRunning()
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if #available(iOS 17.0, *) {
                if let c = self.preview.connection, c.isVideoRotationAngleSupported(90) { c.videoRotationAngle = 90 }
            } else if let c = self.preview.connection, c.isVideoOrientationSupported {
                c.videoOrientation = .portrait
            }
            self.recordButton.isEnabled = true
            self.drawOutline()
        }
    }

    /// 1920 x 1080 at 60 frames a second where the camera has it, else the
    /// fastest 1080p, else whatever the camera starts with.
    private func chooseFormat(_ camera: AVCaptureDevice) {
        let hd = camera.formats.filter {
            let d = CMVideoFormatDescriptionGetDimensions($0.formatDescription)
            return d.width == 1920 && d.height == 1080
        }
        func top(_ f: AVCaptureDevice.Format) -> Double { f.videoSupportedFrameRateRanges.map(\.maxFrameRate).max() ?? 0 }
        let pick = hd.first { top($0) >= 60 && top($0) < 120 } ?? hd.first { top($0) >= 60 } ?? hd.max { top($0) < top($1) }
        guard let format = pick, (try? camera.lockForConfiguration()) != nil else { return }
        camera.activeFormat = format
        fps = min(60, top(format))
        let frame = CMTime(value: 1, timescale: CMTimeScale(fps))
        camera.activeVideoMinFrameDuration = frame
        camera.activeVideoMaxFrameDuration = frame
        // A short exposure keeps the ball a ball rather than a streak.
        let shortest = CMTime(value: 1, timescale: 240)
        if CMTimeCompare(shortest, format.minExposureDuration) >= 0 && CMTimeCompare(shortest, format.maxExposureDuration) <= 0 {
            camera.activeMaxExposureDuration = shortest
        }
        if camera.isFocusModeSupported(.continuousAutoFocus) { camera.focusMode = .continuousAutoFocus }
        if camera.isExposureModeSupported(.continuousAutoExposure) { camera.exposureMode = .continuousAutoExposure }
        camera.unlockForConfiguration()
    }

    /// Focus, exposure and white balance held where they are for the shot.
    private func lockCamera(_ lock: Bool) {
        guard let camera = device, (try? camera.lockForConfiguration()) != nil else { return }
        if lock {
            if camera.isFocusModeSupported(.locked) { camera.focusMode = .locked }
            if camera.isExposureModeSupported(.locked) { camera.exposureMode = .locked }
            if camera.isWhiteBalanceModeSupported(.locked) { camera.whiteBalanceMode = .locked }
        } else {
            if camera.isFocusModeSupported(.continuousAutoFocus) { camera.focusMode = .continuousAutoFocus }
            if camera.isExposureModeSupported(.continuousAutoExposure) { camera.exposureMode = .continuousAutoExposure }
            if camera.isWhiteBalanceModeSupported(.continuousAutoWhiteBalance) { camera.whiteBalanceMode = .continuousAutoWhiteBalance }
        }
        camera.unlockForConfiguration()
    }

    // MARK: The outline and the steadiness light

    private func drawOutline() {
        // The picture's rectangle on screen (letterboxed), so the outline sits on the picture, not the screen.
        let picture = preview.layerRectConverted(fromMetadataOutputRect: CGRect(x: 0, y: 0, width: 1, height: 1))
        guard picture.width > 0, picture.height > 0 else { return }
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: picture.minX + x * picture.width, y: picture.minY + y * picture.height) }
        let path = UIBezierPath()
        path.move(to: at(0.5 - Guide.foulHalfWidth, Guide.foulY))
        path.addLine(to: at(0.5 + Guide.foulHalfWidth, Guide.foulY))
        path.addLine(to: at(0.5 + Guide.pinsHalfWidth, Guide.pinsY))
        path.addLine(to: at(0.5 - Guide.pinsHalfWidth, Guide.pinsY))
        path.close()
        outline.path = path.cgPath
    }

    private func startMotion() {
        guard motion.isGyroAvailable else {
            steadiness.isHidden = true
            return
        }
        motion.gyroUpdateInterval = 1.0 / 30
        motion.startGyroUpdates(to: .main) { [weak self] data, _ in
            guard let self = self, let r = data?.rotationRate else { return }
            let now = (r.x * r.x + r.y * r.y + r.z * r.z).squareRoot()
            // Smoothed over about half a second, so one twitch does not flash it.
            self.shake = 0.85 * self.shake + 0.15 * now
            self.showSteadiness(self.shake < 0.06)
        }
    }

    private func showSteadiness(_ steady: Bool) {
        steadiness.text = "  " + (steady ? strings.steady : strings.unsteady) + "  "
        steadiness.textColor = .black
        steadiness.backgroundColor = steady ? UIColor.systemGreen : UIColor.systemYellow
    }

    // MARK: Recording

    @objc private func toggleRecording() {
        if output.isRecording {
            stop()
            return
        }
        lockCamera(true)
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("shot-\(Int(Date().timeIntervalSince1970 * 1000)).mov")
        try? FileManager.default.removeItem(at: url)
        startedAt = Date()
        recordButton.layer.cornerRadius = 12
        recordButton.accessibilityLabel = strings.stop
        hint.text = strings.recording
        cancelButton.isHidden = true
        queue.async { [weak self] in
            guard let self = self else { return }
            self.output.startRecording(to: url, recordingDelegate: self)
        }
        // A shot is a few seconds; a recording left running is stopped rather than filling the phone.
        stopTimer = Timer.scheduledTimer(withTimeInterval: maxSeconds, repeats: false) { [weak self] _ in self?.stop() }
        UIApplication.shared.isIdleTimerDisabled = true
    }

    private func stop() {
        stopTimer?.invalidate()
        recordButton.isEnabled = false
        queue.async { [weak self] in self?.output.stopRecording() }
    }

    @objc private func cancel() {
        finish(.cancelled)
    }

    func fileOutput(_ output: AVCaptureFileOutput, didFinishRecordingTo url: URL, from connections: [AVCaptureConnection], error: Error?) {
        let size: CGSize
        if let d = device {
            let dims = CMVideoFormatDescriptionGetDimensions(d.activeFormat.formatDescription)
            // Portrait: the stored picture is the format turned a quarter.
            size = CGSize(width: Int(min(dims.width, dims.height)), height: Int(max(dims.width, dims.height)))
        } else {
            size = .zero
        }
        let duration = startedAt.map { Date().timeIntervalSince($0) } ?? 0
        // A recording stopped by the phone (a call, the storage full) still wrote what it had.
        let finished = (error as NSError?)?.userInfo[AVErrorRecordingSuccessfullyFinishedKey] as? Bool ?? (error == nil)
        DispatchQueue.main.async { [weak self] in
            UIApplication.shared.isIdleTimerDisabled = false
            self?.lockCamera(false)
            if finished {
                self?.finish(.recorded(url, size, self?.fps ?? 60, duration))
            } else {
                self?.finish(.failed(error?.localizedDescription ?? "The recording failed"))
            }
        }
    }

    private func finish(_ outcome: ShotCameraOutcome) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let done = self.done else { return }
            self.done = nil
            self.dismiss(animated: true) { done(outcome) }
        }
    }
}
