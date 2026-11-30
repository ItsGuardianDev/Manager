import { wolfMarkup } from './wolf';

/* Empty lists get a friendly, sleeping wolf instead of a bare line of text. */
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('tbody td[colspan]').forEach((cell) => {
        const text = cell.textContent.trim();

        if (!/^(Geen|Nog geen|Er zijn (nog )?geen|Er is niets)/i.test(text) || cell.querySelector('*')) {
            return;
        }

        const create = [...document.querySelectorAll('main a')].find((link) => /^\+ Nieuw/i.test(link.textContent.trim()));

        cell.className = 'px-4 py-12 text-center';
        cell.innerHTML = `
            <div class="wolf wolf--empty" data-state="sleep">${wolfMarkup()}</div>
            <p class="mt-2 text-sm font-medium text-slate-600"></p>
            ${create ? '<a class="mt-4 inline-block rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800" data-empty-create></a>' : ''}`;
        cell.querySelector('p').textContent = text;

        if (create) {
            const button = cell.querySelector('[data-empty-create]');

            button.href = create.href;
            button.textContent = create.textContent.trim().replace(/^\+\s*/, '+ ');
        }
    });
});
