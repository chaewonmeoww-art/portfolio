/* Clear, organic water lens. All drawing remains in the original 1000 x 562 coordinates. */
(() => {
const c = document.getElementById('water');
if (!c) return;
const x = c.getContext('2d');
const ink = document.createElement('canvas');
let scale = 1;
let a = 500, b = 281, u = 500, v = 281;
let frame;
let stopped = false;

function resizeCanvas() {
    const width = c.getBoundingClientRect().width;
    if (!width) return;
    const height = width * 562 / 1000;
    const density = window.devicePixelRatio || 1;
    c.style.height = `${height}px`;
    c.width = Math.round(width * density);
    c.height = Math.round(height * density);
    scale = c.width / 1000;
    x.setTransform(scale, 0, 0, c.height / 562, 0, 0);
    ink.width = c.width;
    ink.height = Math.ceil(180 * c.height / 562);
    const tx = ink.getContext('2d');
    tx.setTransform(scale, 0, 0, c.height / 562, 0, 0);
    tx.font = '900 145px Arial';
    tx.textAlign = 'center';
    tx.fillStyle = '#111';
    tx.fillText('PORTFOLIO', 500, 160);
}
resizeCanvas();
new ResizeObserver(resizeCanvas).observe(c.parentElement);
window.addEventListener('resize', resizeCanvas);
c.onpointermove = event => {
    const rect = c.getBoundingClientRect();
    u = (event.clientX - rect.left) * 1000 / rect.width;
    v = (event.clientY - rect.top) * 562 / rect.height;
};
c.onpointerleave = () => { u = 500; v = 281; };

function draw(t) {
    if (stopped) return;
    a += (u - a) * 0.065;
    b += (v - b) * 0.065;
    const phase = t * 0.001;
    const swell = Math.sin(phase * 1.25);
    const drift = Math.sin(phase * 0.86 + 1.2);
    const lean = Math.max(-0.04, Math.min(0.04, (u - a) * 0.0005));
    const r = 155;
    // Shared phases drive the silhouette and the lettering's refraction.
    const points = [];
    for (let i = 0; i <= 180; i++) {
        const q = i / 180 * Math.PI * 2;
        const radius = r * (1
            + 0.105 * Math.sin(q * 2 + phase * 1.25)
            + 0.075 * Math.sin(q * 3 - phase * 0.86 + 1.2)
            + 0.025 * Math.cos(q * 5 + phase * 0.65));
        points.push([a + Math.cos(q) * radius * (1 + lean),
            b + Math.sin(q) * radius * (1 - lean)]);
    }
    function path() {
        x.beginPath();
        points.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py));
        x.closePath();
    }
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 1000, 562);
    x.font = '900 145px Arial';
    x.textAlign = 'center';
    x.fillStyle = '#c9c9c9';
    x.fillText('PORTFOLIO', 500, 330);

    x.save();
    path();
    x.shadowColor = 'rgba(100,100,100,.035)';
    x.shadowBlur = 10 * scale;
    x.shadowOffsetY = 4 * scale;
    x.fillStyle = '#fff';
    x.fill();
    x.restore();

    x.save();
    path();
    x.clip();
    // Reuse sharp cached lettering instead of rasterizing the font in every band.
    const bands = 96;
    const bandHeight = r * 2.6 / bands;
    for (let i = 0; i < bands; i++) {
        const yy = b - r * 1.3 + i * bandHeight;
        const relative = (yy - b) / (r * (1 + drift * 0.05));
        const curve = Math.sqrt(Math.max(0, 1 - relative * relative));
        const bend = Math.sin(relative * 2.6 + phase * 1.25) * 4 * curve;
        x.save();
        x.beginPath();
        x.rect(a - r * 1.4, yy, r * 2.8, bandHeight + 0.5);
        x.clip();
        x.translate(a + bend, b);
        x.transform(1 + curve * (0.24 + swell * 0.035),
            curve * drift * 0.012, curve * swell * 0.018,
            1 + curve * (0.09 + drift * 0.02), 0, 0);
        x.translate(-a, -b);
        x.drawImage(ink, 0, 170, 1000, 180);
        x.restore();
    }
    // The rim follows the actual liquid outline rather than a circular gradient.
    path();
    x.strokeStyle = 'rgba(105,115,120,.025)';
    x.lineWidth = 13;
    x.stroke();
    x.strokeStyle = 'rgba(120,130,135,.045)';
    x.lineWidth = 4;
    x.stroke();
    const top = points.reduce((best, point) => point[1] < best[1] ? point : best, points[0]);
    x.save();
    x.translate(top[0] - 20, top[1] + 9);
    x.rotate(-0.3 + swell * 0.12);
    x.scale(1, 0.15);
    const highlight = x.createRadialGradient(0, 0, 0, 0, 0, 45);
    highlight.addColorStop(0, 'rgba(255,255,255,.95)');
    highlight.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = highlight;
    x.fillRect(-45, -45, 90, 90);
    x.restore();
    x.restore();
    path();
    x.strokeStyle = 'rgba(140,150,155,.1)';
    x.lineWidth = 0.8;
    x.stroke();

    x.fillStyle = '#444';
    x.font = '12px Arial';
    x.textAlign = 'center';
    x.fillText('SCROLL TO EXPLORE ↓', 500, 530);
    frame = requestAnimationFrame(draw);
}
window.addEventListener('water-intro-settled', () => {
    stopped = true;
    cancelAnimationFrame(frame);
}, { once: true });
frame = requestAnimationFrame(draw);
})();
