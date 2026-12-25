import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    /// いま画面に出ている WebView（AppDelegate が音の合図を送る相手）
    @MainActor static weak var current: CAPBridgeViewController?

    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        let controller = CAPBridgeViewController()
        CapacitorView.current = controller
        return controller
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
