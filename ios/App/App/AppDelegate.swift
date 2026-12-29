import UIKit
import Capacitor
import AVFoundation

class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // サイレントスイッチ（消音）に従い、他アプリの音楽も止めない。iOS 16.4 以上は Web 側の
        // navigator.audioSession.type = 'ambient'（src/shell/audio-engine.ts）も同じことをする。
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        // 戻ったとき・電話などが終わったとき・音の仕組みが作り直されたときは、音声セッションを有効にし直してから
        // 画面側（src/shell/audio-engine.ts）に知らせる。画面側はこの合図で音の出口を作り直す（2026-12-25）。
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(audioBack(_:)), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(audioBack(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        center.addObserver(self, selector: #selector(audioBack(_:)), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
        return true
    }

    @objc private func audioBack(_ notification: Notification) {
        if notification.name == AVAudioSession.interruptionNotification {
            let raw = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard raw == AVAudioSession.InterruptionType.ended.rawValue else { return }
        }
        DispatchQueue.main.async {
            guard UIApplication.shared.applicationState == .active else { return }
            try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
            try? AVAudioSession.sharedInstance().setActive(true)
            guard let view = CapacitorView.current, view.webView?.isLoading == false else { return }
            view.reportFrame()
            view.bridge?.triggerDocumentJSEvent(eventName: "npbaudio")
        }
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        ApplicationDelegateProxy.shared.application(application, supportedInterfaceOrientationsFor: window)
    }
}
