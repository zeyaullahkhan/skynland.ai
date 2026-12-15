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
