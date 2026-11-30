const data = document.getElementById('palette-data');

if (data) {
    const pages = JSON.parse(data.textContent);
    const searchUrl = data.dataset.searchUrl;
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

    document.querySelectorAll('[data-palette-key]').forEach((key) => {
        key.textContent = isMac ? '⌘ K' : 'Ctrl K';
    });

    let dialog = null;
    let results = [];
    let active = 0;
    let controller = null;
    let timer = null;

    const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

    const highlight = (text, query) => {
        const safe = escapeHtml(text);

        if (!query) {
            return safe;
        }

        const pattern = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        return safe.replace(new RegExp(`(${pattern})`, 'ig'), '<mark class="rounded bg-brand-100 px-0.5 text-brand-800">$1</mark>');
    };

    const build = () => {
        dialog = document.createElement('dialog');
        dialog.dataset.system = 'true';
        dialog.className = 'mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl bg-white p-0 text-ink shadow-2xl ring-1 ring-slate-200 backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm';
        dialog.innerHTML = `
            <div class="flex items-center gap-3 border-b border-slate-100 px-4">
                <svg class="size-5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                <input type="text" data-input placeholder="Zoek een bedrijf, persoon, project, factuur of pagina…" autocomplete="off" spellcheck="false" class="h-14 w-full border-0 bg-transparent text-base placeholder:text-slate-400 focus:outline-none focus:ring-0">
                <span data-spinner class="hidden size-4 shrink-0 animate-[spin_.7s_linear_infinite] rounded-full border-2 border-slate-300 border-t-brand-600"></span>
                <kbd class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-sans text-[11px] text-slate-500">Esc</kbd>
            </div>
            <div data-list class="max-h-[50vh] overflow-y-auto overscroll-contain p-2" role="listbox"></div>
            <div class="flex items-center gap-4 border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
                <span><kbd class="font-sans">↑↓</kbd> kiezen</span><span><kbd class="font-sans">↵</kbd> openen</span><span><kbd class="font-sans">Esc</kbd> sluiten</span>
            </div>`;
        document.body.append(dialog);

        const input = dialog.querySelector('[data-input]');

        input.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(() => search(input.value.trim()), 140);
        });

        input.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                move(event.key === 'ArrowDown' ? 1 : -1);
            }

            if (event.key === 'Enter' && results[active]) {
                event.preventDefault();
                go(results[active].url);
            }
        });

        dialog.addEventListener('click', (event) => {
            if (event.target === dialog) {
                dialog.close();
                return;
            }

            const row = event.target.closest('[data-index]');

            if (row) {
                go(results[Number(row.dataset.index)].url);
            }
        });

        dialog.addEventListener('mousemove', (event) => {
            const row = event.target.closest('[data-index]');

            if (row && Number(row.dataset.index) !== active) {
                active = Number(row.dataset.index);
                paintActive(false);
            }
        });
    };

    const go = (url) => {
        dialog.close();

        if (url === '#theme') {
            window.dispatchEvent(new Event('theme:toggle'));

            return;
        }

        if (url === '#tutorial') {
            window.dispatchEvent(new Event('tutorial:start'));

            return;
        }

        window.location.href = url;
    };

    const paintActive = (scroll = true) => {
        dialog.querySelectorAll('[data-index]').forEach((row) => {
            const on = Number(row.dataset.index) === active;
            row.classList.toggle('bg-brand-50', on);
            row.classList.toggle('ring-1', on);
            row.classList.toggle('ring-brand-200', on);
            row.setAttribute('aria-selected', on ? 'true' : 'false');

            if (on && scroll) {
                row.scrollIntoView({ block: 'nearest' });
            }
        });
    };

    const move = (step) => {
        if (results.length === 0) {
            return;
        }

        active = (active + step + results.length) % results.length;
        paintActive();
    };

    const render = (groups, query, empty) => {
        results = [];
        const list = dialog.querySelector('[data-list]');

        if (groups.length === 0) {
            list.innerHTML = `<p class="px-3 py-8 text-center text-sm text-slate-500">${escapeHtml(empty)}</p>`;
            return;
        }

        list.innerHTML = groups.map((group) => `
            <p class="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">${escapeHtml(group.label)}</p>
            ${group.items.map((item) => {
                results.push(item);

                return `<a href="${escapeHtml(item.url)}" data-index="${results.length - 1}" role="option" class="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm">
                    <span class="min-w-0 truncate font-medium">${highlight(item.title, query)}</span>
                    <span class="shrink-0 truncate text-xs text-slate-400">${escapeHtml(item.subtitle)}</span>
                </a>`;
            }).join('')}`).join('');

        active = 0;
        paintActive(false);
    };

    const showPages = (query = '') => {
        const needle = query.toLowerCase();
        const matches = pages.filter((page) => !needle || page.title.toLowerCase().includes(needle) || page.subtitle.toLowerCase().includes(needle));
        const groups = ['Ga naar', 'Acties'].map((label) => ({ label, items: matches.filter((page) => page.group === label) })).filter((group) => group.items.length > 0);

        return groups;
    };

    const search = async (query) => {
        controller?.abort();

        if (query.length < 2) {
            dialog.querySelector('[data-spinner]').classList.add('hidden');
            render(showPages(query), query, 'Typ minimaal 2 letters om te zoeken.');
            return;
        }

        controller = new AbortController();
        dialog.querySelector('[data-spinner]').classList.remove('hidden');

        try {
            const response = await fetch(`${searchUrl}?q=${encodeURIComponent(query)}`, { signal: controller.signal, headers: { Accept: 'application/json' } });
            const found = (await response.json()).groups;

            render([...found, ...showPages(query)], query, `Niets gevonden voor “${query}”.`);
            dialog.querySelector('[data-spinner]').classList.add('hidden');
        } catch (error) {
            if (error.name !== 'AbortError') {
                dialog.querySelector('[data-spinner]').classList.add('hidden');
                render(showPages(query), query, 'Zoeken is nu niet beschikbaar.');
            }
        }
    };

    const open = () => {
        if (!dialog) {
            build();
        }

        if (dialog.open) {
            return;
        }

        const input = dialog.querySelector('[data-input]');
        input.value = '';
        render(showPages(), '', '');
        dialog.showModal();
        input.focus();
    };

    document.addEventListener('keydown', (event) => {
        const typing = event.target.closest?.('input, textarea, select, [contenteditable]');

        if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey)) {
            event.preventDefault();
            open();
        }
    });

    document.addEventListener('click', (event) => {
        if (event.target.closest('[data-palette-open]')) {
            open();
        }
    });
}
