import AppKit
import WebKit

@main
struct FirstFloorStudio {
    @MainActor static func main() {
        let application = NSApplication.shared
        let delegate = StudioWindow()
        application.delegate = delegate
        application.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) { application.run() }
    }
}

@MainActor
final class StudioWindow: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    private let title = "First Floor Studio"
    private let page = Bundle.main.url(forResource: "index", withExtension: "html")
    private var window: NSWindow?
    private var downloads: [ObjectIdentifier: (staging: URL, destination: URL)] = [:]

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let page else {
            showError("Die Editor-Datei fehlt im App-Bundle.")
            NSApp.terminate(nil)
            return
        }

        makeMenus()
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(self, name: "studioAppearance")
        let web = WKWebView(frame: .zero, configuration: configuration)
        web.navigationDelegate = self
        web.uiDelegate = self
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1280, height: 820),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = title
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.contentMinSize = NSSize(width: 720, height: 540)
        window.contentView = web
        if !window.setFrameUsingName("StudioWindow") { window.center() }
        window.setFrameAutosaveName("StudioWindow")
        self.window = window
        applyAppearance("ton")

        web.loadFileURL(page, allowingReadAccessTo: page)
        window.makeKeyAndOrderFront(nil)
        if #available(macOS 14, *) { NSApp.activate() }
        else { NSApp.activate(ignoringOtherApps: true) }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "studioAppearance", message.frameInfo.isMainFrame, let palette = message.body as? String else { return }
        applyAppearance(palette)
    }

    private func applyAppearance(_ palette: String) {
        let color: (CGFloat, CGFloat, CGFloat)
        switch palette {
        case "ton": color = (255, 255, 255)
        case "ultramarin": color = (249, 249, 242)
        case "graphit": color = (35, 36, 45)
        case "moos": color = (244, 243, 232)
        default: return
        }
        window?.appearance = NSAppearance(named: palette == "graphit" ? .darkAqua : .aqua)
        window?.backgroundColor = NSColor(srgbRed: color.0 / 255, green: color.1 / 255, blue: color.2 / 255, alpha: 1)
    }

    private func makeMenus() {
        let bar = NSMenu()
        let app = NSMenuItem()
        let appMenu = NSMenu(title: title)
        appMenu.addItem(withTitle: "Über \(title)", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "\(title) beenden", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        bar.addItem(app)
        app.submenu = appMenu

        let edit = NSMenuItem()
        let editMenu = NSMenu(title: "Bearbeiten")
        editMenu.addItem(withTitle: "Ausschneiden", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Kopieren", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Einsetzen", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Alles auswählen", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        bar.addItem(edit)
        edit.submenu = editMenu

        let windows = NSMenuItem()
        let windowMenu = NSMenu(title: "Fenster")
        windowMenu.addItem(withTitle: "Schließen", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        windowMenu.addItem(withTitle: "Minimieren", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        bar.addItem(windows)
        windows.submenu = windowMenu
        NSApp.windowsMenu = windowMenu
        NSApp.mainMenu = bar
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.shouldPerformDownload || url.scheme == "blob" {
            decisionHandler(.download)
        } else if url.isFileURL && url.standardizedFileURL.path == page?.standardizedFileURL.path {
            decisionHandler(.allow)
        } else {
            if action.navigationType == .linkActivated && ["https", "http"].contains(url.scheme ?? "") {
                NSWorkspace.shared.open(url)
            }
            decisionHandler(.cancel)
        }
    }

    func webView(
        _ webView: WKWebView,
        runOpenPanelWith parameters: WKOpenPanelParameters,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping ([URL]?) -> Void
    ) {
        guard let window else { completionHandler(nil); return }
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = !parameters.allowsDirectories
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(
        _ download: WKDownload,
        decideDestinationUsing response: URLResponse,
        suggestedFilename: String,
        completionHandler: @escaping (URL?) -> Void
    ) {
        guard let window else { completionHandler(nil); return }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.canCreateDirectories = true
        panel.beginSheetModal(for: window) { result in
            guard result == .OK, let url = panel.url else { completionHandler(nil); return }
            let staging = url.deletingLastPathComponent().appendingPathComponent(".studio-download-\(UUID().uuidString)")
            self.downloads[ObjectIdentifier(download)] = (staging, url)
            completionHandler(staging)
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let files = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let manager = FileManager.default
        do {
            if manager.fileExists(atPath: files.destination.path) {
                _ = try manager.replaceItemAt(files.destination, withItemAt: files.staging)
            } else {
                try manager.moveItem(at: files.staging, to: files.destination)
            }
        } catch {
            try? manager.removeItem(at: files.staging)
            showError(error.localizedDescription)
        }
    }

    func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
        if let files = downloads.removeValue(forKey: ObjectIdentifier(download)) {
            try? FileManager.default.removeItem(at: files.staging)
        }
        if (error as NSError).code != NSURLErrorCancelled { showError(error.localizedDescription) }
    }

    private func showError(_ message: String) {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = message
        if let window { alert.beginSheetModal(for: window) }
        else { alert.runModal() }
    }
}
