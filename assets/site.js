(function () {
  'use strict';

  // ---------------------------------------------------------------- nav
  var nav = document.getElementById('nav');
  var hero = document.querySelector('.hero');
  var isHome = document.body.classList.contains('home');

  function onScroll() {
    if (!nav || !isHome) return;
    var past = window.scrollY > (hero ? hero.offsetHeight - 70 : 60);
    nav.classList.toggle('solid', past);
  }
  if (isHome && nav) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ---------------------------------------------------------------- language (English / ਪੰਜਾਬੀ)
  var langBtns = Array.prototype.slice.call(document.querySelectorAll('[data-lang-btn]'));
  var currentLang = 'en';
  function setLang(l) {
    currentLang = (l === 'pa') ? 'pa' : 'en';
    document.documentElement.setAttribute('data-lang', currentLang);
    document.documentElement.lang = currentLang;
    langBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.langBtn === currentLang));
    });
    document.querySelectorAll('option[data-pa]').forEach(function (o) {
      o.textContent = currentLang === 'pa' ? o.dataset.pa : o.dataset.en;
    });
    try { localStorage.setItem('gss-lang', currentLang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('gss:lang', { detail: currentLang }));
  }
  var savedLang = null;
  try { savedLang = localStorage.getItem('gss-lang'); } catch (e) {}
  setLang(savedLang === 'pa' ? 'pa' : 'en');
  langBtns.forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.langBtn); });
  });

  // ---------------------------------------------------------------- evening schedule (summer / winter)
  var seg = document.querySelector('.seg');
  if (seg) {
    var list = document.getElementById('schedEvening');
    var label = document.getElementById('seasonLabel');
    var seasons = {
      summer: { rows: JSON.parse(list.dataset.summer) },
      winter: { rows: JSON.parse(list.dataset.winter) }
    };
    var seasonNames = {
      summer: { en: 'Summer · Mar–Oct', pa: 'ਗਰਮੀ · ਮਾਰਚ–ਅਕਤੂਬਰ' },
      winter: { en: 'Winter · Nov–Feb', pa: 'ਸਰਦੀ · ਨਵੰਬਰ–ਫਰਵਰੀ' }
    };
    var seasonNow = 'summer';
    var renderSeason = function (key) {
      seasonNow = key;
      var s = seasons[key];
      list.innerHTML = s.rows.map(function (r) {
        return '<li><span class="t"><span class="en" lang="en">' + r[0] + '</span><span class="pa" lang="pa">' + r[2] + '</span></span>' +
          '<span class="e"><span class="en" lang="en">' + r[1] + '</span><span class="pa" lang="pa">' + r[3] + '</span></span></li>';
      }).join('');
      label.textContent = seasonNames[key][currentLang] || seasonNames[key].en;
      seg.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.season === key));
      });
    };
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-season]');
      if (b) renderSeason(b.dataset.season);
    });
    label.textContent = seasonNames[seasonNow][currentLang] || seasonNames[seasonNow].en;
    document.addEventListener('gss:lang', function () {
      label.textContent = seasonNames[seasonNow][currentLang] || seasonNames[seasonNow].en;
    });
  }

  // ---------------------------------------------------------------- pop-out photo viewer
  var pop = document.getElementById('pop');
  if (pop) {
    var popImg = document.getElementById('popImg');
    var popImg2 = document.getElementById('popImg2');
    var popCap = document.getElementById('popCap');
    var popPrev = document.getElementById('popPrev');
    var popNext = document.getElementById('popNext');
    var items = Array.prototype.slice.call(document.querySelectorAll('img[data-zoom]'));
    var cur = -1;
    var closing = false;
    var sliding = false;

    // one photo on the page: no arrows to nowhere
    if (items.length < 2) {
      popPrev.hidden = true;
      popNext.hidden = true;
    }

    // make standalone zoom images keyboard-reachable
    items.forEach(function (img, i) {
      var btn = img.closest('button');
      if (btn) {
        // the surrounding button is already keyboard-focusable and fires click
        btn.addEventListener('click', function () { open(i); });
      } else {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', 'View larger: ' + (img.alt || 'photo'));
        img.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
        });
        img.addEventListener('click', function () { open(i); });
      }
      var hoverTarget = img.closest('button') || img;
      hoverTarget.addEventListener('pointerenter', function () { warm(img); });
      hoverTarget.addEventListener('focus', function () { warm(img); });
    });

    function sizeFor(img) {
      var nw = Number(img.dataset.w) || img.naturalWidth || img.width || 1200;
      var nh = Number(img.dataset.h) || img.naturalHeight || img.height || 800;
      var maxW = Math.min(window.innerWidth - 32, 1240);
      var maxH = window.innerHeight - 150;
      var s = Math.min(maxW / nw, maxH / nh);
      if (s > 1.3) s = 1.3;
      var w = Math.round(nw * s), h = Math.round(nh * s);
      return {
        w: w, h: h,
        left: Math.round((window.innerWidth - w) / 2),
        top: Math.round((window.innerHeight - h) / 2)
      };
    }

    // the transform that puts the full-size image exactly over its thumbnail
    function fromRect(img, t) {
      var r = img.getBoundingClientRect();
      var s = Math.max(r.width / t.w, r.height / t.h);
      var dx = (r.left + r.width / 2) - (t.left + t.w / 2);
      var dy = (r.top + r.height / 2) - (t.top + t.h / 2);
      return 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    }

    function setBox(el, img) {
      var t = sizeFor(img);
      el.style.left = t.left + 'px';
      el.style.top = t.top + 'px';
      el.style.width = t.w + 'px';
      el.style.height = t.h + 'px';
      return t;
    }

    function captionFor(img) {
      if (currentLang === 'pa' && img.dataset.captionPa) return img.dataset.captionPa;
      return img.dataset.caption || img.alt;
    }

    function fullSrc(img) {
      return img.dataset.full || img.currentSrc || img.src;
    }

    // warm the full-size photo on hover/focus so the pop-out is instant
    function warm(img) {
      if (img.dataset.full && !img.dataset.warm) {
        img.dataset.warm = '1';
        var pre = new Image();
        pre.src = img.dataset.full;
      }
    }

    function open(idx) {
      cur = idx;
      var img = items[idx];
      warm(img);
      popImg2.hidden = true;
      popImg.src = fullSrc(img);
      popImg.alt = img.alt;
      popCap.textContent = captionFor(img);
      pop.hidden = false;
      document.body.classList.add('pop-open');

      popImg.style.transition = 'none';
      popImg.style.opacity = '1';
      var t = setBox(popImg, img);
      popImg.style.transform = fromRect(img, t);
      popImg.style.borderRadius = '18px';
      popImg.getBoundingClientRect(); // flush the starting position

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          popImg.style.transition = 'transform .58s cubic-bezier(.2,.7,.2,1), border-radius .58s cubic-bezier(.2,.7,.2,1)';
          popImg.style.transform = 'none';
          popImg.style.borderRadius = '12px';
          pop.classList.add('in');
        });
      });
      document.getElementById('popClose').focus();
    }

    function close() {
      if (pop.hidden || closing) return;
      closing = true;
      var img = items[cur];
      var t = sizeFor(img);
      popImg2.hidden = true;
      popImg.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1), border-radius .5s cubic-bezier(.2,.7,.2,1)';
      popImg.style.transform = fromRect(img, t);
      popImg.style.borderRadius = '18px';
      pop.classList.remove('in');
      setTimeout(function () {
        pop.hidden = true;
        closing = false;
        document.body.classList.remove('pop-open');
        popImg.removeAttribute('src');
      }, 520);
    }

    // slide: the old photo leaves on one side, the next one comes in from the other
    function step(d) {
      if (pop.hidden || items.length < 2 || sliding) return;
      sliding = true;
      var nextIdx = (cur + d + items.length) % items.length;
      var nextImg = items[nextIdx];
      var w = window.innerWidth;
      var outX = (d > 0 ? -w : w) + 'px';
      var inX = (d > 0 ? w : -w) + 'px';

      warm(nextImg);
      popImg2.src = fullSrc(nextImg);
      popImg2.alt = nextImg.alt;
      setBox(popImg2, nextImg);
      popImg2.style.transition = 'none';
      popImg2.style.opacity = '1';
      popImg2.style.transform = 'translateX(' + inX + ')';
      popImg2.hidden = false;
      popImg2.getBoundingClientRect(); // flush the start position

      popImg.style.transition = 'transform .42s cubic-bezier(.22,.7,.2,1), opacity .42s ease';
      popImg2.style.transition = 'transform .42s cubic-bezier(.22,.7,.2,1)';

      requestAnimationFrame(function () {
        popImg.style.transform = 'translateX(' + outX + ')';
        popImg.style.opacity = '0';
        popImg2.style.transform = 'none';
      });
      popCap.textContent = captionFor(nextImg);

      setTimeout(function () {
        cur = nextIdx;
        popImg.src = popImg2.src;
        popImg.alt = popImg2.alt;
        setBox(popImg, nextImg);
        popImg.style.transition = 'none';
        popImg.style.transform = 'none';
        popImg.style.opacity = '1';
        popImg2.hidden = true;
        popImg2.style.transform = 'none';
        sliding = false;
      }, 430);
    }

    document.getElementById('popClose').addEventListener('click', close);
    popPrev.addEventListener('click', function () { step(-1); });
    popNext.addEventListener('click', function () { step(1); });
    popImg.addEventListener('click', close);
    pop.querySelector('.pop-backdrop').addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (pop.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });
    document.addEventListener('gss:lang', function () {
      if (!pop.hidden && cur >= 0) popCap.textContent = captionFor(items[cur]);
    });
    window.addEventListener('resize', function () {
      if (pop.hidden) return;
      setBox(popImg, items[cur]);
      popImg.style.transform = 'none';
    });
  }

  // ---------------------------------------------------------------- mailto forms
  function wireForm(id, to, subjectPrefix) {
    var f = document.getElementById(id);
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var data = new FormData(f);
      var lines = [];
      data.forEach(function (v, k) {
        lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v);
      });
      var name = (data.get('name') || '').toString().trim();
      var subject = subjectPrefix + (name ? ': ' + name : '');
      var url = 'mailto:' + to +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      window.location.assign(url);
      var status = f.querySelector('.form-status');
      if (status) {
        status.textContent = 'Opening your email app, addressed to ' + to +
          '. If nothing opens, email us directly at ' + to + '.';
        status.hidden = false;
      }
    });
  }
  wireForm('memberForm', 'info@guelphsikhsociety.ca', 'Life Membership update');
  wireForm('contactForm', 'info@guelphsikhsociety.ca', 'Contact Us');
})();
