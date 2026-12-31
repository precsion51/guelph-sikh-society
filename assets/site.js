(function () {
  'use strict';

  // --- sticky nav: glass once past the hero ---
  var nav = document.getElementById('nav');
  var hero = document.querySelector('.hero');
  function onScroll() {
    var past = window.scrollY > (hero ? hero.offsetHeight - 70 : 60);
    nav.classList.toggle('solid', past);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // --- mobile menu ---
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  function closeMenu() {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  // --- scroll reveal ---
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // --- evening schedule: summer / winter ---
  var seg = document.querySelector('.seg');
  if (seg) {
    var list = document.getElementById('schedEvening');
    var label = document.getElementById('seasonLabel');
    var seasons = {
      summer: { name: 'Summer · Mar–Oct', rows: JSON.parse(list.dataset.summer) },
      winter: { name: 'Winter · Nov–Feb', rows: JSON.parse(list.dataset.winter) }
    };
    function renderSeason(key) {
      var s = seasons[key];
      list.innerHTML = s.rows.map(function (r) {
        return '<li><span class="t">' + r[0] + '</span><span class="e">' + r[1] + '</span></li>';
      }).join('');
      label.textContent = s.name;
      seg.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.season === key));
      });
    }
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-season]');
      if (b) renderSeason(b.dataset.season);
    });
  }

  // --- gallery lightbox ---
  var items = Array.prototype.slice.call(document.querySelectorAll('.g-item'));
  var box = document.getElementById('lightbox');
  var img = document.getElementById('lbImg');
  var cap = document.getElementById('lbCap');
  var current = 0;
  var lastFocus = null;

  function show(i) {
    current = (i + items.length) % items.length;
    var btn = items[current];
    var src = btn.querySelector('img');
    img.src = src.currentSrc || src.src;
    img.alt = src.alt;
    cap.textContent = btn.dataset.caption || src.alt;
  }
  function open(i) {
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    show(i);
    document.getElementById('lbClose').focus();
  }
  function close() {
    box.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  items.forEach(function (btn, i) {
    btn.addEventListener('click', function () { open(i); });
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('lbNext').addEventListener('click', function () { show(current + 1); });
  box.addEventListener('click', function (e) {
    if (e.target === box) close();
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();
