/* A short burst of confetti, for the moments worth celebrating. */
const COLORS = ['#3ab5bd', '#2a98a0', '#aee4e8', '#f59e0b', '#f43f5e', '#8b5cf6', '#10b981'];

export function celebrate() {
    window.dispatchEvent(new Event('wolf:howl'));

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    const canvas = document.createElement('canvas');
    const ratio = window.devicePixelRatio || 1;

    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:80';
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    document.body.append(canvas);

    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);

    const pieces = Array.from({ length: 140 }, (_, index) => {
        const fromLeft = index % 2 === 0;
        const angle = (fromLeft ? -Math.PI / 3 : (-2 * Math.PI) / 3) + (Math.random() - 0.5) * 0.9;
        const speed = 9 + Math.random() * 9;

        return {
            x: window.innerWidth * (fromLeft ? 0.15 : 0.85),
            y: window.innerHeight * 0.85,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 6 + Math.random() * 6,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.3,
            wobble: Math.random() * Math.PI * 2,
        };
    });

    const started = performance.now();

    const frame = (now) => {
        const elapsed = now - started;

        context.clearRect(0, 0, window.innerWidth, window.innerHeight);

        pieces.forEach((piece) => {
            piece.vy += 0.32;
            piece.vx *= 0.99;
            piece.x += piece.vx;
            piece.y += piece.vy;
            piece.rotation += piece.spin;
            piece.wobble += 0.12;

            context.save();
            context.globalAlpha = Math.max(0, 1 - Math.max(0, elapsed - 1800) / 900);
            context.translate(piece.x, piece.y);
            context.rotate(piece.rotation);
            context.scale(1, Math.cos(piece.wobble));
            context.fillStyle = piece.color;
            context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
            context.restore();
        });

        if (elapsed < 2700) {
            requestAnimationFrame(frame);
        } else {
            canvas.remove();
        }
    };

    requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('[data-confetti]')) {
        setTimeout(celebrate, 250);
    }
});
