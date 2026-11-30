import UIKit
import WebKit
import AVFAudio

final class GameViewController: UIViewController, WKNavigationDelegate {
    private var web: WKWebView!
    private var gameRoot: URL!
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation { .landscapeRight }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.16, green: 0.10, blue: 0.05, alpha: 1)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        web.scrollView.backgroundColor = view.backgroundColor
        web.scrollView.bounces = false
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        // Keep interactive HUD controls away from the notch and the home indicator.
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        ])
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Game", isDirectory: true),
              FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path) else {
            showFailure("游戏资源缺失，请重新安装完整构建。"); return
        }
        gameRoot = root.standardizedFileURL
        web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        NotificationCenter.default.addObserver(self, selector: #selector(pauseGame), name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(resumeGame), name: UIApplication.didBecomeActiveNotification, object: nil)
    }
    @objc private func pauseGame() {
        web?.evaluateJavaScript("document.dispatchEvent(new Event('mwNativePause'))", completionHandler: nil)
        web?.setAllMediaPlaybackSuspended(true, completionHandler: nil)
    }
    @objc private func resumeGame() {
        web?.setAllMediaPlaybackSuspended(false, completionHandler: nil)
        web?.evaluateJavaScript("document.dispatchEvent(new Event('mwNativeResume'))", completionHandler: nil)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.isFileURL, let root = gameRoot, url.standardizedFileURL.path.hasPrefix(root.path + "/") { decisionHandler(.allow) }
        else { decisionHandler(.cancel) }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showFailure("游戏载入失败：\(error.localizedDescription)")
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        showFailure("系统回收了游戏页面。确认后重新载入已保存的进度。", reload: true)
    }
    private func showFailure(_ message: String, reload: Bool = false) {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: "行军手札", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "确认", style: .default) { [weak self] _ in if reload { self?.web?.reload() } })
        present(alert, animated: true)
    }
    deinit { NotificationCenter.default.removeObserver(self) }
}
