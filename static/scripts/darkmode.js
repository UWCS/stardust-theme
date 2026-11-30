(() => {
    const root = document.documentElement;
    function apply(theme) {
        root.dataset.bsTheme = theme;
        document.getElementById("dark-mode")?.setAttribute("aria-pressed", String(theme === "dark"));
    }
    let theme = "dark";
    try {
        if (localStorage.getItem("dark_mode") === "light") theme = "light";
    } catch { /* in case no localstorage */ }
    apply(theme);
    document.addEventListener("DOMContentLoaded", () => {
        apply(root.dataset.bsTheme);
        document.getElementById("dark-mode")?.addEventListener("click", () => {
            theme = root.dataset.bsTheme === "light" ? "dark" : "light";
            apply(theme);
            try { localStorage.setItem("dark_mode", theme); } catch { /* perhaps in mem */ }
        });
    });
})();
