// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');
if (toggle && links) {
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

// Fade sections in as they scroll into view
let reveals = [...document.querySelectorAll('.reveal')];
const showVisible = () => {
  const limit = window.innerHeight * 0.92;
  reveals = reveals.filter(el => {
    if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false; }
    return true;
  });
  if (!reveals.length) { window.removeEventListener('scroll', showVisible); clearInterval(revealTimer); }
};
window.addEventListener('scroll', showVisible, { passive: true });
window.addEventListener('resize', showVisible);
// Safety net: also check twice a second, so nothing stays hidden if a scroll event is missed.
const revealTimer = setInterval(showVisible, 500);
showVisible();

// Wind card on the home page: an illustration of how wind cooling changes
// line capacity. It is a simplified curve, not a rating calculation.
const wind = document.getElementById('wind');
if (wind) {
  const cooling = v => 1 + 1.2 * Math.pow(v, 0.6);
  const base = cooling(0.6); // static ratings commonly assume about 0.6 m/s
  const el = id => document.getElementById(id);
  const heat = document.querySelector('.heat');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let held = 0;       // time until which the visitor's own wind setting is kept
  const start = performance.now();

  const update = now => {
    const t = (now - start) / 1000;
    // Slowly changing example weather; sun and temperature rise and fall together.
    const day = 0.5 + 0.5 * Math.sin(t / 9);
    const sun = 180 + 620 * day;
    const temp = 24 + 14 * day;
    const dir = 41 + 22 * Math.sin(t / 6.5);
    if (now > held && !still) {
      wind.value = (3.4 + 2.6 * Math.sin(t / 4.2) + 0.8 * Math.sin(t / 1.7)).toFixed(1);
    }
    const v = parseFloat(wind.value);
    // Static ratings assume hot, sunny, nearly still air (about 0.6 m/s, 40 °C, 1000 W/m²).
    const cap = Math.round(100 * Math.sqrt(cooling(v) / base) * (1 + (40 - temp) / 180) * (1 + (1000 - sun) / 9000));
    el('wind-v').textContent = v.toFixed(1) + ' m/s';
    el('sun-v').textContent = Math.round(sun) + ' W/m²';
    el('dir-v').textContent = Math.round(dir) + '°';
    el('temp-v').textContent = Math.round(temp) + ' °C / ' + Math.round(temp * 9 / 5 + 32) + ' °F';
    el('cap-v').textContent = cap + '%';
    el('cap-bar').style.width = Math.min(100, cap / 2) + '%';
    el('cap-note').textContent =
      cap > 100 ? '+' + (cap - 100) + '% over the static rating'
      : cap < 100 ? (100 - cap) + '% under the static rating'
      : 'equal to the static rating';
    heat.style.setProperty('--conv', (4.2 - Math.min(v, 10) * 0.34).toFixed(2) + 's');
    heat.style.setProperty('--glow', (0.15 + 0.6 * day).toFixed(2));
    if (!still) requestAnimationFrame(update);
  };
  wind.addEventListener('input', () => {
    held = performance.now() + 6000; // then the example weather takes over again
    if (still) update(performance.now());
  });
  requestAnimationFrame(update);
}

// Contact form: sends the request through Web3Forms, then forwards to the thank-you page.
// Until a Web3Forms access key is set in contact.html, it opens the visitor's mail program instead.
const form = document.getElementById('contact-form');
if (form) {
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type=submit]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = new FormData(form);
    const key = d.get('access_key') || '';
    if (!key || key.startsWith('YOUR_')) {
      const body = ['Name: ' + d.get('name'), 'Organisation: ' + d.get('org'), 'Email: ' + d.get('email'),
        'Interest: ' + d.get('interest'), '', d.get('message')].join('\n');
      window.location.href = 'mailto:info@skynland.ai?subject=' +
        encodeURIComponent('Dynamic Line Ratings enquiry') + '&body=' + encodeURIComponent(body);
      return;
    }
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: d });
      const out = await res.json();
      if (!res.ok || !out.success) throw new Error(out.message || 'not sent');
      window.location.href = form.dataset.thanks;
    } catch (err) {
      status.textContent = 'Sorry, the message could not be sent. Please email info@skynland.ai.';
      button.disabled = false;
    }
  });
}

/* Particle background: slow teal points joined by faint lines, reacting gently to the mouse */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.id = 'particles';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  const LINK = 130, PULL = 170;
  let w = 0, h = 0, dpr = 1, pts = [], mouse = null, running = false;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(24, Math.min(90, Math.round(w * h / 16000)));
    while (pts.length < n) pts.push({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
      r: Math.random() * 1.4 + .6, a: Math.random() * .45 + .25
    });
    pts.length = n;
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      if (mouse) {
        const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
        if (d < PULL && d > 1) { p.x += dx / d * .25; p.y += dy / d * .25; }
      }
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = 'rgba(0,199,154,' + (.16 * (1 - d / LINK)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse) {
        const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (d < PULL) {
          ctx.strokeStyle = 'rgba(120,235,205,' + (.3 * (1 - d / PULL)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(120,235,205,' + a.a + ')';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  function start() { if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); } }

  size();
  window.addEventListener('resize', size);
  window.addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else start(); });
  start();
})();
