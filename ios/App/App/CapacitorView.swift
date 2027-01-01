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
/// ねこパズル日和で直したもの（2026-12-29、実機で確認済み）と同じ。
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        showToTheEdge()
    }

    // 広告などが上に重なって戻ったあとも、同じ形に保つ
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        showToTheEdge()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        showToTheEdge()
    }

    private func showToTheEdge() {
        guard #available(iOS 26.0, *), let scroll = webView?.scrollView else { return }
        scroll.topEdgeEffect.isHidden = true
        scroll.bottomEdgeEffect.isHidden = true
    }
}
