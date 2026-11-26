/* Numbers that count up to their value when a page opens. The server-rendered text stays as the fallback. */
const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });

document.addEventListener('DOMContentLoaded', () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    document.querySelectorAll('[data-countup]').forEach((element) => {
        const target = Number(element.dataset.countup);

        if (!Number.isFinite(target) || target === 0) {
            return;
        }

        const started = performance.now();
        const duration = 900;

        const tick = (now) => {
            const progress = Math.min(1, (now - started) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);

            element.textContent = euro.format(target * eased);

            if (progress < 1) {
                requestAnimationFrame(tick);
            } else {
                element.textContent = euro.format(target);
            }
        };

        requestAnimationFrame(tick);
    });
});
