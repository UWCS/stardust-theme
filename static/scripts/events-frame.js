(() => {
    const frame = document.getElementById("events-frame");
    if (!frame) return;
    const origin = new URL(frame.src).origin;
    const root = document.documentElement;

    function syncTheme() {
        const theme = root.dataset.bsTheme;
        if (theme !== "light" && theme !== "dark") return;
        frame.contentWindow?.postMessage({ type: "setTheme", theme }, origin);
    }

    frame.addEventListener("load", syncTheme);
    new MutationObserver(syncTheme).observe(root, {
        attributes: true,
        attributeFilter: ["data-bs-theme"]
    });
    syncTheme();

    window.addEventListener("message", event => {
        if (event.origin !== origin || event.source !== frame.contentWindow) return;
        if (event.data?.type !== "setHeight") return;
        const height = Number(event.data.height);
        if (!Number.isFinite(height) || height < 0 || height > 20000) return;
        frame.style.height = `${Math.ceil(height)}px`;
    });
})();
