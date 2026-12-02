/* Shared behaviour for every page: copy-email button, rail arrows, particle sphere headers. */
{
  const copy = document.getElementById('copyMail');
  if (copy) copy.addEventListener('click', async () => {
    const el = document.getElementById('mail');
    try { await navigator.clipboard.writeText(el.textContent.trim()); copy.textContent = 'Copied'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); copy.textContent = 'Selected: press Ctrl+C'; }
    setTimeout(() => { copy.textContent = 'Copy email'; }, 2200);
  });

  // horizontal rail arrows
  document.querySelectorAll('[data-rail]').forEach(nav => {
    const rail = document.getElementById(nav.dataset.rail);
    const step = dir => rail.scrollBy({left: dir * (rail.firstElementChild?.getBoundingClientRect().width + 18 || 400), behavior: 'smooth'});
    nav.querySelector('[data-dir="-1"]').addEventListener('click', () => step(-1));
    nav.querySelector('[data-dir="1"]').addEventListener('click', () => step(1));
    rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  });

  // particle sphere: a slowly turning 3D cloud of points drawn on 2D canvas (no library)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('canvas.sphere').forEach(cv => {
    const ctx = cv.getContext('2d'), N = 900, pts = [];
    for (let i = 0; i < N; i++) { // Fibonacci sphere
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    let a = 0.6, tilt = 0.35, hover = 0;
    cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); hover = ((e.clientX - b.left) / b.width - 0.5); });
    cv.addEventListener('pointerleave', () => { hover = 0; });
    const draw = () => {
      const dpr = devicePixelRatio || 1, W = cv.clientWidth * dpr, H = cv.clientHeight * dpr;
      if (cv.width !== W) { cv.width = W; cv.height = H; }
      ctx.clearRect(0, 0, W, H);
      const R = Math.min(W, H) * 0.42, cx = W / 2, cy = H / 2, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
      for (const [x, y, z] of pts) {
        const x1 = x * ca - z * sa, z1 = x * sa + z * ca, y1 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        const p = 2.6 / (2.6 + z2), depth = (1 - z2) / 2;
        ctx.globalAlpha = 0.15 + depth * 0.85;
        ctx.fillStyle = depth > 0.72 ? '#ff4a1c' : '#f6efe9';
        const s = (0.6 + depth * 1.8) * dpr;
        ctx.fillRect(cx + x1 * R * p - s / 2, cy + y1 * R * p - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      a += 0.0035 + hover * 0.02;
      if (!reduce) requestAnimationFrame(draw);
    };
    draw();
  });
}
