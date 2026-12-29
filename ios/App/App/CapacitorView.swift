import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    /// いま画面に出ている WebView（AppDelegate が音の合図を送る相手）
    @MainActor static weak var current: GameViewController?

    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        let controller = GameViewController()
        CapacitorView.current = controller
        return controller
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// 絵を必ず画面の一番上から見せる。
/// Xcode 27 で作ったアプリでは、iPhone がスクロールする部品の上の端（時計の後ろ）を地の色で塗りつぶす
/// （iOS 26 からの「スクロールの縁の効果」）。ゲームの画面はスクロールしないので、上下とも消す。
/// 画面側（CSS）からは消せない。2026-12-29、TestFlight のビルド 11 の写真で分かった。
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        showToTheEdge()
        let device = "iOS \(UIDevice.current.systemVersion)・\(Bundle.main.infoDictionary?["DTSDKName"] as? String ?? "?")"
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: "window.npbDevice='\(device)'", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // 広告などが上に重なって戻ったあとも、同じ形に保つ
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        showToTheEdge()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        showToTheEdge()
        for wait in [6.0, 12.0] { // 最初の画面が出そろったころに、枠の位置を渡す
            DispatchQueue.main.asyncAfter(deadline: .now() + wait) { [weak self] in self?.reportFrame() }
        }
    }

    private func showToTheEdge() {
        guard #available(iOS 26.0, *), let scroll = webView?.scrollView else { return }
        #if targetEnvironment(simulator)
        // 点検用（tools/ios/sim）: hard = 帯をわざと出す、before = 直しを入れない
        let mode = ProcessInfo.processInfo.environment["NPB_EDGE"] ?? ""
        if mode.contains("hard") { scroll.topEdgeEffect.style = .hard }
        if mode.contains("before") { return }
        #endif
        scroll.topEdgeEffect.isHidden = true
        scroll.bottomEdgeEffect.isHidden = true
    }

    /// 「テスト用」の「画面:」の行に、WebView の実際の位置を渡す
    func reportFrame() {
        guard let web = webView, let window = web.window else { return }
        let f = web.convert(web.bounds, to: window), i = web.scrollView.adjustedContentInset
        var edge = "-"
        if #available(iOS 26.0, *) { edge = web.scrollView.topEdgeEffect.isHidden ? "なし" : "あり" }
        web.evaluateJavaScript("window.npbFrame='枠\(Int(f.minY))〜\(Int(f.maxY))・余白\(Int(i.top))・帯\(edge)'")
    }
}
