import SwiftUI
import WebKit

private final class FlexSkinCoordinator: NSObject, WKNavigationDelegate {
    var payload = ""
    var ready = false

    func send(_ view: WKWebView) {
        guard ready, !payload.isEmpty else { return }
        view.evaluateJavaScript("setScene(..." + payload + ")")
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        ready = true
        send(webView)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.reload()
    }
}

#if os(iOS)
private typealias FlexSkinRepresentable = UIViewRepresentable
#else
private typealias FlexSkinRepresentable = NSViewRepresentable
#endif

private struct LocalFlexSkin: FlexSkinRepresentable {
    let payload: String

    func makeCoordinator() -> FlexSkinCoordinator { FlexSkinCoordinator() }

    func build(_ ctx: Context) -> WKWebView {
        let view = WKWebView(frame: .zero)
        view.navigationDelegate = ctx.coordinator
        #if os(iOS)
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.isScrollEnabled = false
        view.isUserInteractionEnabled = false
        #else
        view.setValue(false, forKey: "drawsBackground")
        #endif
        if let page = Bundle.module.url(forResource: "page", withExtension: "html", subdirectory: "FlexSkin")
            ?? Bundle.module.url(forResource: "page", withExtension: "html", subdirectory: "skin")
        {
            view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }
        return view
    }

    func update(_ view: WKWebView, _ ctx: Context) {
        guard ctx.coordinator.payload != payload else { return }
        ctx.coordinator.payload = payload
        ctx.coordinator.send(view)
    }

    #if os(iOS)
    func makeUIView(context: Context) -> WKWebView { build(context) }
    func updateUIView(_ view: WKWebView, context: Context) { update(view, context) }
    #else
    func makeNSView(context: Context) -> WKWebView { build(context) }
    func updateNSView(_ view: WKWebView, context: Context) { update(view, context) }
    #endif
}

/// Cross-platform pixel-identical offline SVG background view (renders all 20 frames, 107 charms,
/// 6 wink modes, per-corner offsets, and OFL rounded CN/EN label glyph paths identically to Web & Android).
public struct FlexSharedBubbleBackground: View {
    public var recipe: FlexBubbleRecipe
    public var isSender: Bool
    public var mirrorForSender: Bool

    public init(recipe: FlexBubbleRecipe, isSender: Bool = false, mirrorForSender: Bool = true) {
        self.recipe = recipe
        self.isSender = isSender
        self.mirrorForSender = mirrorForSender
    }

    public var body: some View {
        let json = (try? recipe.toJSON(prettyPrinted: false)) ?? "{}"
        let arguments = "[" + json + "," + String(isSender) + "," + String(mirrorForSender) + "]"
        GeometryReader { geo in
            LocalFlexSkin(payload: arguments)
                .frame(width: max(44, geo.size.width) + 168, height: max(30, geo.size.height) + 168)
                .offset(x: -84, y: -84)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
    }
}
