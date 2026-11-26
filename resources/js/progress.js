/* A thin bar at the top that shows the next page is on its way. */
const bar = document.createElement('div');

bar.className = 'pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left scale-x-0 bg-brand-500 opacity-0';
bar.style.transition = 'transform 0s, opacity .2s';
document.body.append(bar);

let finishTimer = null;

const start = () => {
    clearTimeout(finishTimer);
    bar.style.transition = 'transform 0s, opacity 0s';
    bar.style.transform = 'scaleX(0)';
    bar.style.opacity = '1';
    void bar.offsetWidth;
    bar.style.transition = 'transform 6s cubic-bezier(.1,.9,.2,1), opacity .2s';
    bar.style.transform = 'scaleX(.85)';
};

const reset = () => {
    bar.style.transition = 'opacity .2s';
    bar.style.opacity = '0';
    finishTimer = setTimeout(() => {
        bar.style.transition = 'transform 0s';
        bar.style.transform = 'scaleX(0)';
    }, 250);
};

document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');

    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download')) {
        return;
    }

    const url = new URL(link.href, location.href);

    if (url.origin === location.origin && !(url.pathname === location.pathname && url.search === location.search) && !/export|print|template|format=/.test(url.pathname + url.search)) {
        start();
    }
});

document.addEventListener('submit', (event) => {
    setTimeout(() => {
        if (!event.defaultPrevented && !event.target.target) {
            start();
        }
    }, 0);
});

window.addEventListener('pageshow', reset);
