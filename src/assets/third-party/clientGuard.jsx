export function isAutomationShell() {
    try {
        if (window.chrome && window.chrome.webview) return true;               // WebView2 host
        if (Object.keys(window).some(k => /entryflow/i.test(k))) return true;  // injected globals
        const ua = navigator.userAgent || '';
        if (/entryflow|webview2/i.test(ua)) return true;
        const brands = navigator.userAgentData?.brands || [];
        if (brands.some(b => /webview2/i.test(b.brand))) return true;
    } catch (e) { }
    return false;
}