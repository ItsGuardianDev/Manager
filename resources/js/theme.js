/* Light and dark mode. The first choice follows the system; after that the visitor's own choice is remembered. */
const root = document.documentElement;

const current = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

const label = () => {
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
        button.querySelector('[data-theme-label]').textContent = current() === 'dark' ? 'Lichte modus' : 'Donkere modus';
        button.querySelector('[data-theme-icon]').textContent = current() === 'dark' ? '☀️' : '\u{1F319}';
    });
};

const apply = (theme) => {
    root.dataset.theme = theme;

    try {
        localStorage.setItem('theme', theme);
    } catch {
        /* the choice just is not remembered */
    }

    label();
};

const toggle = () => {
    const next = current() === 'dark' ? 'light' : 'dark';

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply(next);

        return;
    }

    root.classList.add('theme-switching');
    document.startViewTransition(() => apply(next)).finished.finally(() => root.classList.remove('theme-switching'));
};

document.addEventListener('DOMContentLoaded', label);
window.addEventListener('theme:toggle', toggle);
document.addEventListener('click', (event) => {
    if (event.target.closest('[data-theme-toggle]')) {
        toggle();
    }
});
