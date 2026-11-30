const VERBS = [
    [/verwijder/i, 'Verwijderen', 'danger', 'Dit kan niet ongedaan worden gemaakt.'],
    [/ontkoppel/i, 'Ontkoppelen', 'danger', null],
    [/deactiv/i, 'Deactiveren', 'danger', null],
    [/intrek/i, 'Intrekken', 'danger', null],
    [/afboek/i, 'Afboeken', 'danger', null],
    [/weer in dienst/i, 'Weer in dienst melden', 'primary', null],
    [/aanmaken/i, 'Aanmaken', 'primary', null],
];

const ICONS = {
    danger: '<svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>',
    primary: '<svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
};

let bypass = false;

function describe(message, options = {}) {
    const match = VERBS.find(([pattern]) => pattern.test(message));

    return {
        tone: options.tone ?? match?.[2] ?? 'primary',
        label: options.label ?? match?.[1] ?? 'Bevestigen',
        note: match?.[3] ?? null,
        title: options.title ?? ((options.tone ?? match?.[2]) === 'danger' ? 'Weet je het zeker?' : 'Even bevestigen'),
    };
}

function ask(message, options = {}) {
    const { tone, label, note, title } = describe(message, options);
    const danger = tone === 'danger';
    const dialog = document.createElement('dialog');
    dialog.dataset.system = 'true';

    dialog.className = 'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-ink shadow-2xl ring-1 ring-slate-200 backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm';
    dialog.innerHTML = `
        <form method="dialog" class="p-6">
            <div class="flex items-start gap-4">
                <span class="grid size-11 shrink-0 place-items-center rounded-full ${danger ? 'bg-rose-100 text-rose-600' : 'bg-brand-50 text-brand-700'}">${ICONS[tone]}</span>
                <div class="min-w-0 pt-0.5">
                    <h2 class="text-base font-semibold tracking-tight" data-title></h2>
                    <p class="mt-1 text-sm text-slate-600" data-message></p>
                    <p class="mt-2 hidden text-xs text-slate-500" data-note></p>
                </div>
            </div>
            <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button value="cancel" class="rounded-full px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400">Annuleren</button>
                <button value="ok" class="rounded-full px-4 py-2 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${danger ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500' : 'bg-brand-700 hover:bg-brand-800 focus-visible:ring-brand-600'}" data-ok></button>
            </div>
        </form>`;
    dialog.querySelector('[data-title]').textContent = title;
    dialog.querySelector('[data-message]').textContent = message;
    dialog.querySelector('[data-ok]').textContent = label;

    if (note) {
        const noteElement = dialog.querySelector('[data-note]');
        noteElement.textContent = note;
        noteElement.classList.remove('hidden');
    }

    document.body.append(dialog);
    window.dispatchEvent(new Event('wolf:alert'));

    return new Promise((resolve) => {
        let finished = false;
        const finish = (answer) => {
            if (finished) {
                return;
            }

            finished = true;
            resolve(answer);
            window.dispatchEvent(new Event('wolf:calm'));

            if (dialog.open) {
                dialog.close();
            }

            setTimeout(() => dialog.remove(), 260);
        };

        dialog.addEventListener('close', () => finish(dialog.returnValue === 'ok'));
        dialog.querySelector('form').addEventListener('submit', (event) => finish(event.submitter?.value === 'ok'));
        dialog.addEventListener('click', (event) => {
            if (event.target === dialog) {
                dialog.close('cancel');
            }
        });
        dialog.showModal();
        dialog.querySelector('button[value="cancel"]').focus();
    });
}

async function confirmThen(element, proceed) {
    const options = { title: element.dataset.confirmTitle, label: element.dataset.confirmLabel, tone: element.dataset.confirmTone };

    if (await ask(element.dataset.confirm, options)) {
        bypass = true;
        proceed();
        bypass = false;
    }
}

document.addEventListener('submit', (event) => {
    const form = event.target;

    if (bypass || !form.matches?.('form[data-confirm]')) {
        return;
    }

    event.preventDefault();
    const submitter = event.submitter;

    confirmThen(form, () => form.requestSubmit(submitter));
}, true);

document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-confirm]');

    if (bypass || !button || !button.form) {
        return;
    }

    event.preventDefault();

    confirmThen(button, () => button.form.requestSubmit(button));
}, true);

window.confirmDialog = ask;
