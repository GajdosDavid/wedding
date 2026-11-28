// ---------- Navigation: background on scroll + mobile menu ----------
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Zavřít menu' : 'Otevřít menu');
  document.body.style.overflow = open ? 'hidden' : '';
};
navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

// ---------- Countdown ----------
// Czech plural forms: 1 den, 2–4 dny, 5+ dní
const plural = (n, [one, few, many]) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const units = {
  days: ['den', 'dny', 'dní'],
  hours: ['hodina', 'hodiny', 'hodin'],
  minutes: ['minuta', 'minuty', 'minut'],
  seconds: ['sekunda', 'sekundy', 'sekund'],
};

const countdown = document.getElementById('countdown');
const target = new Date(countdown.dataset.date).getTime();

const tick = () => {
  const diff = Math.max(0, target - Date.now());
  const values = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    minutes: Math.floor(diff / 60000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
  for (const [key, value] of Object.entries(values)) {
    document.getElementById(`cd-${key}`).textContent = value;
    document.getElementById(`cd-${key}-l`).textContent = plural(value, units[key]);
  }
  if (diff === 0) clearInterval(timer);
};
const timer = setInterval(tick, 1000);
tick();

// ---------- Mountain parallax ----------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const layers = document.querySelectorAll('.hero__mountains [data-speed]');
if (!reduceMotion && layers.length) {
  let ticking = false;
  const parallax = () => {
    const y = Math.min(window.scrollY, window.innerHeight);
    layers.forEach((layer) => {
      layer.style.transform = `translateY(${y * parseFloat(layer.dataset.speed)}px)`;
    });
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(parallax);
      ticking = true;
    }
  }, { passive: true });
}

// ---------- Photo placeholders (until real photos are added) ----------
document.querySelectorAll('.story__photo img, .gallery__item img').forEach((img) => {
  const markMissing = () => img.parentElement.classList.add('ph');
  if (img.complete && img.naturalWidth === 0) markMissing();
  else img.addEventListener('error', markMissing);
});

// ---------- Gallery lightbox ----------
const lightbox = document.createElement('div');
lightbox.className = 'lightbox';
lightbox.innerHTML = '<img alt="">';
document.body.appendChild(lightbox);
const lightboxImg = lightbox.querySelector('img');

document.querySelectorAll('.gallery__item').forEach((item) => {
  item.addEventListener('click', () => {
    if (item.classList.contains('ph')) return;
    const img = item.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('is-open');
  });
});
const closeLightbox = () => lightbox.classList.remove('is-open');
lightbox.addEventListener('click', closeLightbox);
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeLightbox());

// ---------- Reveal on scroll ----------
const observer = new IntersectionObserver(
  (entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }),
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// ---------- Easter egg: Leona used to dance ----------
// Click "Leona" in the hero, or type "tanec" anywhere on the page.
const hero = document.getElementById('home');
const leonaName = document.getElementById('leonaName');
leonaName.innerHTML = [...leonaName.textContent]
  .map((ch, i) => `<span style="--i:${i}">${ch}</span>`)
  .join('');

const toast = document.createElement('div');
toast.className = 'egg-toast';
toast.setAttribute('role', 'status');
toast.textContent = 'Psst… Leona kdysi tančila ♪';
document.body.appendChild(toast);

let eggTimer;
const dance = () => {
  clearTimeout(eggTimer);
  hero.classList.remove('is-dancing');
  void hero.offsetWidth; // restart animations
  hero.classList.add('is-dancing');
  toast.classList.add('is-visible');
  eggTimer = setTimeout(() => {
    hero.classList.remove('is-dancing');
    toast.classList.remove('is-visible');
  }, 5000);
};
leonaName.addEventListener('click', dance);

let typed = '';
document.addEventListener('keydown', (e) => {
  if (e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-5);
  if (typed === 'tanec') dance();
});

// ---------- Climber scroll indicator ----------
const climb = document.getElementById('climb');
const bolts = [...climb.querySelectorAll('.climb__bolt')];
const $ = (id) => document.getElementById(id);
const parts = {
  body: $('climberBody'), torso: $('torso'), head: $('head'),
  armL: $('armL'), armR: $('armR'), handL: $('handL'), handR: $('handR'),
  legL: $('legL'), legR: $('legR'), footL: $('footL'), footR: $('footR'),
};
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

// place each bolt at the scroll position where its section starts
const placeBolts = () => {
  const navH = nav.offsetHeight;
  bolts.forEach((bolt) => {
    const section = document.getElementById(bolt.dataset.section);
    const pos = Math.min(1, Math.max(0, (section.offsetTop - navH) / maxScroll()));
    bolt.dataset.pos = pos;
    bolt.style.setProperty('--bp', pos);
  });
};

// 2-bone inverse kinematics: joint between root and target, bent outwards
const ik = (root, target, l1, l2, outward) => {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const dist = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(dist, l1 + l2 - 0.01); // can't reach further than the limb is long
  const a = Math.atan2(dy, dx) + outward * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return {
    joint: [root[0] + l1 * Math.cos(a), root[1] + l1 * Math.sin(a)],
    end: [root[0] + (dx / dist) * d, root[1] + (dy / dist) * d],
  };
};
const f1 = (n) => n.toFixed(2);
const limb = (path, endShape, root, target, l1, l2, outward) => {
  const { joint, end } = ik(root, target, l1, l2, outward);
  path.setAttribute('d', `M${f1(root[0])} ${f1(root[1])}L${f1(joint[0])} ${f1(joint[1])}L${f1(end[0])} ${f1(end[1])}`);
  endShape.setAttribute('cx', f1(end[0]));
  endShape.setAttribute('cy', f1(end[1]));
};

// pose for a given climbing phase (radians). Diagonal gait: left hand + right foot move together.
const STRIDE = 220; // px of page scroll per full climbing cycle
const pose = (phase) => {
  const s = Math.sin(phase);
  const bob = Math.cos(phase * 2) * 0.8;  // body rises a little after each move
  const sway = s * 1.4;                   // hips shift towards the high hand
  const bx = -sway;
  const by = bob;
  parts.torso.setAttribute('transform', `translate(${f1(bx)} ${f1(by)})`);
  parts.head.setAttribute('transform', `translate(${f1(bx * 1.2)} ${f1(by)}) rotate(${f1(-s * 6)} 20 12)`);

  const shL = [15.5 + bx, 17.5 + by], shR = [24.5 + bx, 17.5 + by];
  const hipL = [17.6 + bx, 30.5 + by], hipR = [22.4 + bx, 30.5 + by];

  limb(parts.armL, parts.handL, shL, [9.5 - s * 0.8, 4 - s * 4.5], 8.5, 8.5, -1);
  limb(parts.armR, parts.handR, shR, [30.5 - s * 0.8, 4 + s * 4.5], 8.5, 8.5, 1);
  limb(parts.legL, parts.footL, hipL, [13.5, 48 + s * 3.5], 10, 10, 1);
  limb(parts.legR, parts.footR, hipR, [26.5, 48 - s * 3.5], 10, 10, -1);
};

// smooth: the displayed progress eases towards the real scroll progress
let shown = Math.min(1, window.scrollY / maxScroll());
let running = false;
const frame = () => {
  const target = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
  shown += (target - shown) * (reduceMotion ? 1 : 0.12);
  if (Math.abs(target - shown) < 0.0002) shown = target;

  climb.style.setProperty('--p', shown.toFixed(4));
  bolts.forEach((bolt) => bolt.classList.toggle('is-clipped', shown >= parseFloat(bolt.dataset.pos) - 0.002));
  pose(reduceMotion ? 0 : (shown * maxScroll() / STRIDE) * Math.PI * 2);

  if (shown !== target) requestAnimationFrame(frame);
  else running = false;
};
const kick = () => {
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
};

placeBolts();
kick();
window.addEventListener('scroll', kick, { passive: true });
window.addEventListener('resize', () => { placeBolts(); kick(); });
window.addEventListener('load', () => { placeBolts(); kick(); });
