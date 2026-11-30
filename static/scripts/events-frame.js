(() => {
    const frame = document.getElementById("events-frame");
    if (!frame) return;
    const origin = new URL(frame.src).origin;
    window.addEventListener("message", event => {
        if (event.origin !== origin || event.source !== frame.contentWindow) return;
        if (event.data?.type !== "setHeight") return;
        const height = Number(event.data.height);
        if (!Number.isFinite(height) || height < 0 || height > 20000) return;
        frame.style.height = `${Math.ceil(height)}px`;
    });
})();
