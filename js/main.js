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

// ---------- Wedding doodles: draw in on view, drift gently on scroll ----------
const doodles = [...document.querySelectorAll('.doodle')];
if (!reduceMotion && doodles.length) {
  doodles.forEach((d) => {
    d.querySelectorAll('path, circle').forEach((el) => el.setAttribute('pathLength', '1'));
    d.classList.add('js-draw');
  });
  const drawObserver = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-drawn');
        drawObserver.unobserve(entry.target);
      }
    }),
    { threshold: 0.4 }
  );
  doodles.forEach((d) => drawObserver.observe(d));

  let doodleTicking = false;
  const drift = () => {
    const mid = window.innerHeight / 2;
    doodles.forEach((d) => {
      const box = d.getBoundingClientRect();
      const applied = parseFloat(d.dataset.shift || 0);
      const top = box.top - applied; // position without the drift
      if (top > window.innerHeight + 200 || top + box.height < -200) return;
      const shift = (top + box.height / 2 - mid) * parseFloat(d.dataset.drift);
      d.dataset.shift = shift;
      d.style.transform = `translateY(${shift}px)`;
    });
    doodleTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!doodleTicking) {
      requestAnimationFrame(drift);
      doodleTicking = true;
    }
  }, { passive: true });
  drift();
}

// ---------- Photo placeholders (until real photos are added) ----------
document.querySelectorAll('.story__photo img, .gallery__item img, .gift__qr img').forEach((img) => {
  const markMissing = () => img.parentElement.classList.add('ph');
  if (img.complete && img.naturalWidth === 0) markMissing();
  else img.addEventListener('error', markMissing);
});

// ---------- Gift: copy account number ----------
document.querySelectorAll('.gift__copy').forEach((btn) => {
  const toast = btn.querySelector('.gift__toast');
  let resetTimer;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      toast.textContent = 'Zkopírováno';
    } catch {
      // no clipboard access (e.g. old browser): select the number for manual copying
      window.getSelection().selectAllChildren(btn.querySelector('.gift__account'));
      toast.textContent = 'Označeno — zkopírujte ručně';
    }
    btn.classList.add('is-copied');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => btn.classList.remove('is-copied'), 2000);
  });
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
