// shared across landing + cats + prods
function shopState(start, end, preview, now = Date.now()) {
    if (preview) return { phase: "preview", visible: true, remaining: 0 };
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
        return { phase: "invalid", visible: false, remaining: 0 };
    }
    if (now < start) return { phase: "upcoming", visible: false, remaining: start - now };
    if (now < end) return { phase: "open", visible: true, remaining: end - now };
    return { phase: "closed", visible: false, remaining: 0 };
}

function formatRemaining(ms) {
    let seconds = Math.max(0, Math.ceil(ms / 1000));
    const parts = [];
    for (const [unit, divisor] of [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]]) {
        const value = Math.floor(seconds / divisor);
        seconds %= divisor;
        if (value) parts.push(`${value} ${unit}${value === 1 ? "" : "s"}`);
    }
    return parts.slice(0, 2).join(" and ") || "0 seconds";
}

function shopMessage(state) {
    switch (state.phase) {
        case "preview": return "This is a preview: all designs and prices are subject to change.";
        case "upcoming": return `Shop opening in ${formatRemaining(state.remaining)}!`;
        case "open": return `Shop closing in ${formatRemaining(state.remaining)}!`;
        case "closed": return "UWCS Merch Shop is now closed. Thanks for ordering!";
        default: return "The shop's opening times are unavailable.";
    }
}

if (typeof module !== "undefined") module.exports = { shopState, formatRemaining, shopMessage };

if (typeof document !== "undefined") {
    const shop = document.querySelector("[data-merch-shop]");
    if (shop) {
        const start = Date.parse(shop.dataset.start);
        const end = Date.parse(shop.dataset.end);
        const preview = shop.dataset.preview === "true";
        const message = shop.querySelector(".countdown");
        const items = shop.querySelector(".while-open");
        let timer;
        function update() {
            clearTimeout(timer);
            const state = shopState(start, end, preview);
            if (message) {
                const next = shopMessage(state);
                if (message.textContent !== next) message.textContent = next;
            }
            if (items) items.hidden = !state.visible;
            if (state.remaining > 0) {
                const interval = state.remaining > 86400000 ? 60000 : 1000;
                timer = setTimeout(update, Math.min(interval, state.remaining));
            }
        }
        document.addEventListener("visibilitychange", update);
        window.addEventListener("pageshow", update);
        update();
    }
}
