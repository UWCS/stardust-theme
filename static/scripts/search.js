(() => {
    const input = document.getElementById("search-input");
    const container = document.getElementById("search");
    const toggle = document.getElementById("search-toggle");
    const results = document.querySelector(".search-results");
    const items = document.querySelector(".search-results__items");
    const status = document.querySelector(".search-results__status");
    if (!input || !container || !toggle || !results || !items || !status) return;

    const options = { bool: "AND", fields: { title: { boost: 2 }, body: { boost: 1 } } };
    const limit = 10;
    let pendingIndex, timer, generation = 0;

    function loadIndex() {
        if (!pendingIndex) {
            pendingIndex = fetch(container.dataset.indexUrl).then(response => {
                if (!response.ok) throw new Error(`Search index: ${response.status}`);
                return response.json();
            }).then(data => elasticlunr.Index.load(data)).catch(error => {
                pendingIndex = undefined; // allow further attempt
                throw error;
            });
        }
        return pendingIndex;
    }

    function closeResults() {
        generation++;
        clearTimeout(timer);
        results.hidden = true;
        items.replaceChildren();
        status.textContent = "";
    }

    function teaser(body, terms) {
        const words = String(body ?? "").match(/\S+/g) ?? [];
        const stems = terms.map(term => elasticlunr.stemmer(term.toLowerCase()));
        const matches = words.map(word => stems.some(stem => elasticlunr.stemmer(word.toLowerCase()).startsWith(stem)));
        const size = Math.min(words.length, 30);
        let weight = matches.slice(0, size).filter(Boolean).length;
        let best = weight, start = 0;
        for (let i = size; i < words.length; i++) {
            weight += Number(matches[i]) - Number(matches[i - size]);
            if (weight > best) { best = weight; start = i - size + 1; }
        }
        const fragment = document.createDocumentFragment();
        if (start) fragment.append("... ");
        for (let i = start; i < start + size; i++) {
            if (i > start) fragment.append(" ");
            if (matches[i]) {
                const mark = document.createElement("b");
                mark.textContent = words[i];
                fragment.append(mark);
            } else fragment.append(words[i]);
        }
        if (start + size < words.length) fragment.append(" ...");
        return fragment;
    }

    function isArchived(item) {
        try { return new URL(item.ref, location.href).pathname.split("/").includes("archive"); }
        catch { return false; }
    }

    function render(found, term, count = limit) {
        items.replaceChildren();
        let archiveHeading = false;
        for (const item of found.slice(0, count)) {
            let url;
            try { url = new URL(item.ref, location.href); } catch { continue; }
            if (url.origin !== location.origin || !["http:", "https:"].includes(url.protocol)) continue;
            if (isArchived(item) && !archiveHeading) {
                const heading = document.createElement("h3");
                heading.textContent = "Archive";
                items.append(heading);
                archiveHeading = true;
            }
            const card = document.createElement("div");
            card.className = "search-results__item";
            const link = document.createElement("a");
            link.href = url.href;
            const title = document.createElement("h5");
            title.textContent = item.doc.title ?? "";
            const text = document.createElement("div");
            text.append(teaser(item.doc.body, term.split(/\s+/)));
            link.append(title, text);
            card.append(link);
            items.append(card);
        }
        if (found.length > count) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "nav-link";
            button.textContent = `Load all ${found.length} results`;
            button.addEventListener("click", () => render(found, term, found.length));
            items.append(button);
        }
    }

    async function search(term, request) {
        try {
            const index = await loadIndex();
            if (request !== generation) return;
            const found = index.search(term, options).sort((a, b) => Number(isArchived(a)) - Number(isArchived(b)));
            status.textContent = found.length ? `${found.length} results` : "No results found";
            render(found, term);
        } catch {
            if (request === generation) status.textContent = "Search is unavailable. Try again shortly.";
        }
    }

    input.addEventListener("input", () => {
        closeResults();
        const term = input.value.trim();
        if (term.length < 3) return;
        results.hidden = false;
        status.textContent = "Searching...";
        const request = generation;
        timer = setTimeout(() => search(term, request), 150);
    });

    function setOpen(open) {
        container.classList.toggle("search-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        if (open) input.focus();
        else closeResults();
    }
    toggle.addEventListener("click", () => setOpen(!container.classList.contains("search-open")));
    document.addEventListener("click", event => {
        if (!document.getElementById("search-float").contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && (container.classList.contains("search-open") || !results.hidden)) {
            setOpen(false);
            toggle.focus();
        }
    });
})();
