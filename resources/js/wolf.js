/*
 * Wolfje: a black wolf who walks along the bottom of the page, reacts to what happens in the app and
 * guides the tutorial. He never blocks clicks (pointer-events: none), sleeps when nobody is around and
 * can be hidden in the user menu.
 */
const STORAGE_OFF = 'wolf-off';
const STORAGE_POSITION = 'wolf-position';
const WIDTH = 132;
const HEIGHT = Math.round((WIDTH * 100) / 160);
const SPEED = 50;

const TEMPLATE = `
<svg viewBox="0 0 160 100" width="${WIDTH}" aria-hidden="true">
    <defs>
        <linearGradient id="wolf-fur-__ID__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a33"/><stop offset=".55" stop-color="#171c23"/><stop offset="1" stop-color="#10141a"/></linearGradient>
        <linearGradient id="wolf-fur-far-__ID__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12161c"/><stop offset="1" stop-color="#0a0d11"/></linearGradient>
    </defs>
    <ellipse class="w-shadow" cx="80" cy="96" rx="52" ry="3.2" fill="#0f172a" opacity=".2"/>
    <g class="w-root">
        <g class="w-tail">
            <path d="M38 36C25 35 12 45 7 65C5 74 10 77 15 72C20 65 28 53 42 47Z" fill="url(#wolf-fur-__ID__)"/>
            <path d="M7 65C5 74 10 77 15 72C13 71 9 69 7 65Z" fill="#4a5461"/>
            <path d="M16 55C20 52 26 49 33 46M13 62C17 59 22 56 27 53" stroke="#2f3843" stroke-width="1.3" stroke-linecap="round" fill="none"/>
        </g>
        <g class="w-leg w-back-far"><path transform="translate(19.9 0) scale(.88 1)" d="M32 44C30 54 34 62 40 68L38 80L35 89Q34 93 38 93L47 93Q50 93 49 89L47 80C52 70 54 60 52 50C48 44 38 40 32 44Z" fill="url(#wolf-fur-far-__ID__)"/></g>
        <g class="w-leg w-front-far"><path transform="translate(-2.3 0) scale(.88 1)" d="M82 54C80 58 82 66 83 72L81 88Q80 93 85 93L94 93Q97 93 95.5 88L94 72C96 66 98 58 96 54Z" fill="url(#wolf-fur-far-__ID__)"/></g>
        <path class="w-body" d="M28 40C28 32 38 29 50 30C62 31 74 27 88 29C98 30 105 36 105 46C105 57 99 64 87 64C79 64 71 58 61 57C53 57 46 61 38 58C31 55 28 48 28 40Z" fill="url(#wolf-fur-__ID__)"/>
        <path d="M44 31C58 31 76 28 92 31" stroke="#3a4552" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/>
        <path d="M40 38C48 36 56 38 62 36M46 46C54 44 60 46 68 44" stroke="#2a313a" stroke-width="1.1" stroke-linecap="round" fill="none"/>
        <g class="w-leg w-back-near"><path transform="translate(4.9 0) scale(.88 1)" d="M32 44C30 54 34 62 40 68L38 80L35 89Q34 93 38 93L47 93Q50 93 49 89L47 80C52 70 54 60 52 50C48 44 38 40 32 44Z" fill="url(#wolf-fur-__ID__)"/><path d="M40 91h8" stroke="#3a4552" stroke-width="1.2" stroke-linecap="round"/></g>
        <g class="w-leg w-front-near"><path transform="translate(10.7 0) scale(.88 1)" d="M82 54C80 58 82 66 83 72L81 88Q80 93 85 93L94 93Q97 93 95.5 88L94 72C96 66 98 58 96 54Z" fill="url(#wolf-fur-__ID__)"/><path d="M87 91h8" stroke="#3a4552" stroke-width="1.2" stroke-linecap="round"/></g>
        <path d="M92 48C101 50 106 56 104 62L98 71L95 64L91 73L86 64L81 69L82 58Z" fill="#2a313a"/>
        <ellipse class="w-paw" cx="108" cy="92" rx="11" ry="3.4" fill="#171c23"/>
        <g class="w-head">
            <path class="w-ear-far" d="M108 19L110 4L118 15Z" fill="#0a0d11"/>
            <path d="M95 31C97 22 106 18 112 20L117 39L104 47C98 45 93 39 95 31Z" fill="url(#wolf-fur-__ID__)"/>
            <path d="M106 22C108 13 120 11 127 16L143 30C146 33 145 37 141 38L129 40C124 44 115 43 111 38C106 34 105 28 106 22Z" fill="url(#wolf-fur-__ID__)"/>
            <path d="M111 36C117 41 125 41 129 39L123 46C117 47 112 44 111 36Z" fill="#2a313a"/>
            <path d="M129 31L142 32Q145 34 141 37L129 39Z" fill="#323b46"/>
            <g class="w-ear-near"><path d="M112 17L117 1L125 14Z" fill="#171c23"/><path d="M115.5 15L118 6.5L122 14Z" fill="#3b4350"/></g>
            <path class="w-mouth" d="M129 37L142 36L138 47L128 43Z" fill="#4a1722"/>
            <path class="w-mouth" d="M131 43C134 41 137 41 139 44C137 47 133 47 131 43Z" fill="#c2556a"/>
            <ellipse cx="144" cy="32.5" rx="2.7" ry="2.1" fill="#050608"/>
            <path d="M130 39Q136 41 142 38" stroke="#050608" stroke-width="1.1" stroke-linecap="round" fill="none"/>
            <path d="M120 20L131 22" stroke="#050608" stroke-width="1.4" stroke-linecap="round"/>
            <g class="w-eye"><path d="M121 23C123.5 20.5 128 21 130.5 24C127.5 26 124 26 121 23Z" fill="#f2b134"/><ellipse cx="126.2" cy="23.3" rx=".95" ry="1.7" fill="#050608"/><circle cx="124.6" cy="22.4" r=".65" fill="#fff"/></g>
        </g>
        <path d="M97 38C101 44 110 47 117 43L113 54C106 57 97 54 93 47Z" fill="#2a98a0"/>
        <path d="M98 39C102 43 109 45 115 42" stroke="#3ab5bd" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <g class="w-flap"><path d="M100 49L94 62L106 56Z" fill="#3ab5bd"/></g>
    </g>
    <g class="w-zzz" fill="#64748b" font-family="ui-sans-serif,system-ui" font-weight="700">
        <text x="118" y="14" font-size="12">z</text><text x="129" y="5" font-size="9">z</text><text x="136" y="-2" font-size="7">z</text>
    </g>
    <g class="w-hearts" fill="#f43f5e"><path d="M122 12c-3.2-4.2-8.6 0-4.2 4.2l4.2 4.2 4.2-4.2c4.4-4.2-1-8.4-4.2-4.2z"/></g>
    <g class="w-alert"><rect x="124" y="-10" width="4.4" height="10" rx="2.2" fill="#f59e0b"/><circle cx="126.2" cy="5" r="2.4" fill="#f59e0b"/></g>
</svg>`;

let counter = 0;

/* Every wolf gets its own gradient ids: a shared id that lives in a hidden or removed copy would make all the others invisible. */
export const wolfMarkup = () => TEMPLATE.replaceAll('__ID__', String(++counter));

const root = document.createElement('div');

root.className = 'wolf';
root.setAttribute('aria-hidden', 'true');
root.innerHTML = wolfMarkup();

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { x: 0, y: null, dir: 1, mode: 'idle', target: null, timer: null, lastActive: Date.now(), hover: 0, guided: false, started: false };

const bounds = () => ({
    min: (window.innerWidth >= 1024 ? 224 : 0) + 8,
    max: window.innerWidth - WIDTH - 8,
});

const floorY = () => window.innerHeight - HEIGHT - 4;

const paint = () => {
    root.style.transform = `translate3d(${Math.round(state.x)}px,${Math.round(state.y ?? floorY())}px,0)`;
    root.dataset.dir = state.dir > 0 ? 'right' : 'left';
    root.dataset.state = state.mode;
};

const set = (mode, ms = 0) => {
    clearTimeout(state.timer);
    state.mode = mode;
    paint();

    if (ms > 0) {
        state.timer = setTimeout(decide, ms);
    }
};

const walkTo = (x) => {
    const { min, max } = bounds();

    state.target = Math.max(min, Math.min(max, x));
    state.dir = state.target >= state.x ? 1 : -1;
    set('walk');
};

function decide() {
    if (state.mode === 'sleep' || state.guided) {
        return;
    }

    const roll = Math.random();
    const { min, max } = bounds();

    if (roll < 0.55) {
        walkTo(min + Math.random() * (max - min));
    } else if (roll < 0.75) {
        set('idle', 2500 + Math.random() * 2500);
    } else if (roll < 0.88) {
        set('sniff', 1800);
    } else {
        state.dir *= Math.random() < 0.5 ? -1 : 1;
        set('look', 2200);
    }
}

let previous = performance.now();

const frame = (now) => {
    const dt = Math.min(64, now - previous);

    previous = now;

    if (state.mode === 'walk' && state.target !== null && !state.guided) {
        const step = (SPEED * dt) / 1000;
        const remaining = state.target - state.x;

        if (Math.abs(remaining) <= step) {
            state.x = state.target;
            state.target = null;
            set('idle', 600 + Math.random() * 1400);
        } else {
            state.x += Math.sign(remaining) * step;
            paint();
        }
    }

    requestAnimationFrame(frame);
};

const react = (mode, ms) => {
    const { min, max } = bounds();

    if (state.mode === 'sleep') {
        state.lastActive = Date.now();
    }

    state.target = null;

    if (!state.guided) {
        state.x = Math.max(min, Math.min(max, state.x));
    }

    set(mode, ms);
};

const start = () => {
    if (state.started) {
        return;
    }

    state.started = true;
    document.body.append(root);

    const saved = (() => {
        try {
            return JSON.parse(sessionStorage.getItem(STORAGE_POSITION));
        } catch {
            return null;
        }
    })();
    const { min, max } = bounds();

    state.x = saved ? Math.max(min, Math.min(max, saved.x)) : min - WIDTH;
    state.dir = saved?.dir ?? 1;
    paint();

    if (reduced) {
        root.dataset.still = 'true';
        state.x = max;
        paint();

        return;
    }

    if (saved) {
        decide();
    } else {
        walkTo(min + 40);
    }

    requestAnimationFrame(frame);
    window.addEventListener('resize', paint);

    const wake = () => {
        state.lastActive = Date.now();

        if (state.mode === 'sleep') {
            react('hop', 700);
        }
    };

    ['pointermove', 'keydown', 'scroll', 'click'].forEach((name) => window.addEventListener(name, wake, { passive: true, capture: true }));

    setInterval(() => {
        if (!state.guided && !document.hidden && Date.now() - state.lastActive > 45000 && !['sleep', 'howl'].includes(state.mode)) {
            react('sleep');
        }
    }, 5000);

    /* Petting: resting the pointer on the wolf for a moment makes him wag and show a heart. */
    let pointer = { x: -1, y: -1 };

    window.addEventListener('pointermove', (event) => {
        pointer = { x: event.clientX, y: event.clientY };
    }, { passive: true });

    setInterval(() => {
        const box = root.getBoundingClientRect();
        const over = pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top + 10 && pointer.y <= box.bottom;

        state.hover = over ? state.hover + 200 : 0;

        if (state.hover >= 800 && !state.guided && !['pet', 'howl', 'sleep', 'alert'].includes(state.mode)) {
            state.dir = pointer.x < box.left + box.width / 2 ? -1 : 1;
            react('pet', 2600);
            state.hover = 0;
        }
    }, 200);

    window.addEventListener('wolf:howl', () => react('howl', 3200));
    window.addEventListener('wolf:happy', () => react('hop', 900));
    window.addEventListener('wolf:alert', () => !state.guided && react('alert', 6000));
    window.addEventListener('wolf:nudge', () => {
        if (state.guided) {
            set('alert');
            setTimeout(() => state.guided && set('idle'), 800);
        }
    });
    window.addEventListener('wolf:calm', () => state.mode === 'alert' && react('idle', 800));

    window.addEventListener('pagehide', () => sessionStorage.setItem(STORAGE_POSITION, JSON.stringify({ x: state.x, dir: state.dir })));

    if (document.getElementById('toast') && !document.querySelector('[data-confetti]') && !localStorage.getItem('tutorial')) {
        setTimeout(() => window.dispatchEvent(new Event('wolf:happy')), 500);
    }

    if (document.querySelector('.bg-rose-50, .text-rose-600[role="alert"], [data-field-error]') && !localStorage.getItem('tutorial')) {
        setTimeout(() => window.dispatchEvent(new Event('wolf:alert')), 700);
    }
};

const isOff = () => localStorage.getItem(STORAGE_OFF) === '1';

const apply = () => {
    document.querySelectorAll('[data-wolf-toggle]').forEach((button) => {
        button.querySelector('[data-wolf-label]').textContent = isOff() ? 'Wolfje terughalen' : 'Wolfje verstoppen';
    });
};

/* While he guides, the wolf lives in the top layer so he stays visible above open dialogs. */
const promote = () => {
    if (!root.showPopover) {
        return;
    }

    try {
        root.setAttribute('popover', 'manual');

        if (root.matches(':popover-open')) {
            root.hidePopover();
        }

        root.showPopover();
    } catch {
        /* the wolf simply stays in the normal layer */
    }
};

const demote = () => {
    if (state.guided || !root.hasAttribute('popover')) {
        return;
    }

    try {
        root.hidePopover();
    } catch {
        /* already hidden */
    }

    root.removeAttribute('popover');
};

/* The tutorial borrows the wolf: he glides next to the speech bubble and talks while the text appears. */
window.wolfControl = {
    size: { width: WIDTH, height: HEIGHT },
    guide(x, y, dir = 1, instant = false) {
        start();

        if (!root.matches(':popover-open')) {
            promote();
        }

        clearTimeout(state.timer);
        state.guided = true;
        state.target = null;
        state.dir = dir;

        if (instant || !root.classList.contains('wolf--glide')) {
            root.style.transition = 'none';
            state.x = x;
            state.y = y;
            paint();
            void root.offsetWidth;
            root.style.transition = '';
            root.classList.add('wolf--glide');

            return;
        }

        state.x = x;
        state.y = y;
        paint();
    },
    mode(mode) {
        set(mode);
    },
    promote,
    release() {
        state.guided = false;
        state.y = null;
        paint();
        setTimeout(() => {
            root.classList.remove('wolf--glide');
            demote();
        }, 900);

        if (isOff()) {
            setTimeout(() => root.remove(), 900);
            state.started = false;
        } else {
            react('idle', 900);
        }
    },
};

document.addEventListener('DOMContentLoaded', () => {
    apply();

    if (!isOff()) {
        start();
    }

    document.addEventListener('click', (event) => {
        if (event.target.closest('[data-wolf-toggle]')) {
            if (isOff()) {
                localStorage.removeItem(STORAGE_OFF);
                apply();
                start();
                window.dispatchEvent(new Event('wolf:happy'));
            } else {
                localStorage.setItem(STORAGE_OFF, '1');
                apply();
                root.remove();
                state.started = false;
            }
        }
    });
});
