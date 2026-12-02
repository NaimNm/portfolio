(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EN = document.documentElement.lang === 'en';
  var nav = document.getElementById('nav');
  var bar = document.querySelector('.progress');
  var dock = document.getElementById('dock');
  var toTop = document.getElementById('toTop');
  var hero = document.getElementById('haut');
  var contact = document.getElementById('contact');

  /* Défilement : bordure de la barre, progression, actions rapides */
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 8);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', h > 0 ? Math.min(y / h, 1) : 0);
    }
    var pastHero = hero ? y > hero.offsetHeight * 0.8 : y > 600;
    var nearContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.7 : false;
    if (dock) dock.classList.toggle('is-on', pastHero && !nearContact);
    if (toTop) toTop.classList.toggle('is-on', y > 900);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* Menu mobile */
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  function closeMenu() { links.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Ouvrir le menu'); }
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('is-open')) { closeMenu(); toggle.focus(); } });
  }

  /* Lien actif */
  var sections = document.querySelectorAll('main section[id]');
  var anchors = document.querySelectorAll('.nav__links a[href^="#"]');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        anchors.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* Apparitions au défilement, barres et compteurs */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var fmt = function (v) { return EN ? v.toFixed(dec) : v.toFixed(dec).replace('.', ','); };
    if (reduce) { el.textContent = fmt(target); return; }
    var t0 = null, dur = 1300;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(target * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var revealables = document.querySelectorAll('[data-reveal], #timeline, #levers');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        en.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Graphique de stock interactif */
  var cfg = {"W0": 44, "W1": 568, "H0": 18, "H1": 198, "A": [[0, 82], [1, 70], [2, 58], [3, 47], [3, 86], [4, 74], [5, 61], [6, 40], [7, 30], [7, 84], [8, 72], [9, 61], [10, 50], [11, 39], [11, 83], [12, 71]], "B": [[0, 82], [1, 70], [2, 58], [3, 47], [3, 47], [4, 35], [5, 22], [6, 1], [7, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [11, 0], [12, 0]]};
  var stock = document.getElementById('stock');
  if (stock) {
    var svg = document.getElementById('stockSvg');
    var line = document.getElementById('stockLine');
    var area = document.getElementById('stockArea');
    var guide = document.getElementById('stockGuide');
    var dot = document.getElementById('stockDot');
    var tip = document.getElementById('stockTip');
    var caption = document.getElementById('stockCaption');
    var replay = document.getElementById('stockReplay');
    var btns = stock.querySelectorAll('.seg__btn');
    var X = function (w) { return cfg.W0 + (cfg.W1 - cfg.W0) * w / 12; };
    var Y = function (v) { return cfg.H1 - (cfg.H1 - cfg.H0) * v / 100; };
    var current = cfg.A.map(function (p) { return p.slice(); });
    var mode = 'A';
    var texts = EN ? {
      A: 'With replenishment orders placed on time, stock never drops below safety stock, even after the demand peak in week 6.',
      B: 'Without replenishment, the demand peak in week 6 empties the stock. Nothing left to sell until the end of the period.'
    } : {
      A: 'Avec des réassorts passés à temps, le stock ne descend jamais sous le stock de sécurité, même après le pic de demande de la semaine 6.',
      B: 'Sans réassort, le pic de demande de la semaine 6 vide le stock. Plus rien à vendre jusqu\'à la fin de la période.'
    };
    function pathD(seq) { return 'M' + seq.map(function (p) { return X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' L'); }
    function render(seq) {
      var d = pathD(seq);
      line.setAttribute('d', d);
      area.setAttribute('d', d + ' L' + X(12).toFixed(1) + ' ' + cfg.H1 + ' L' + X(0).toFixed(1) + ' ' + cfg.H1 + ' Z');
    }
    function valueAt(seq, w) {
      var v = null;
      seq.forEach(function (p) { if (p[0] === w) v = p[1]; });
      return v;
    }
    function morph(to) {
      var from = current.map(function (p) { return p.slice(); });
      var target = cfg[to];
      if (reduce) { current = target.map(function (p) { return p.slice(); }); render(current); return; }
      var t0 = null, dur = 700;
      function step(t) {
        if (!t0) t0 = t;
        var k = Math.min((t - t0) / dur, 1);
        var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        current = from.map(function (p, i) { return [p[0], p[1] + (target[i][1] - p[1]) * e]; });
        render(current);
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function setMode(m) {
      if (m === mode) return;
      mode = m;
      stock.classList.toggle('mode-B', m === 'B');
      btns.forEach(function (b) { var on = b.getAttribute('data-mode') === m; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      caption.textContent = texts[m];
      stock.classList.add('is-static');
      morph(m);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });

    function draw() {
      stock.classList.remove('is-drawn', 'is-static');
      line.style.setProperty('--len', Math.ceil(line.getTotalLength()));
      void stock.offsetWidth;
      stock.classList.add('is-drawn');
    }
    if (reduce) { stock.classList.add('is-static'); }
    else { requestAnimationFrame(function () { requestAnimationFrame(draw); }); }
    replay.addEventListener('click', function () {
      if (mode !== 'A') { mode = 'B'; setMode('A'); current = cfg.A.map(function (p) { return p.slice(); }); render(current); }
      if (reduce) return;
      draw();
    });

    function hover(evt) {
      var pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      var loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      var w = Math.round((loc.x - cfg.W0) / (cfg.W1 - cfg.W0) * 12);
      w = Math.max(0, Math.min(12, w));
      var v = Math.round(valueAt(current, w));
      var x = X(w), y = Y(v);
      guide.setAttribute('x1', x); guide.setAttribute('x2', x);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      var box = svg.getBoundingClientRect();
      var scale = box.width / 580;
      tip.style.left = (x * scale) + 'px';
      tip.style.top = (y * scale) + 'px';
      tip.textContent = EN
        ? 'Week ' + w + ': ' + v + ' units' + (v < 25 ? (v === 0 ? ', stockout' : ', below safety stock') : '')
        : 'Semaine ' + w + ' : ' + v + ' unités' + (v < 25 ? (v === 0 ? ', rupture' : ', sous le seuil') : '');
      stock.classList.add('is-hover');
    }
    svg.addEventListener('pointermove', hover);
    svg.addEventListener('pointerdown', hover);
    svg.addEventListener('pointerleave', function () { stock.classList.remove('is-hover'); });
  }

  /* Copier email et téléphone */
  var toast = document.getElementById('toast');
  var tId;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(tId); tId = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy');
      var ok = function () { say(txt.indexOf('@') > -1 ? (EN ? 'Email address copied' : 'Adresse email copiée') : (EN ? 'Number copied' : 'Numéro copié')); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () { say(EN ? 'Copy failed, please select the text' : 'Copie impossible, sélectionnez le texte'); });
    });
  });

  /* Fiche contact (vCard) */
  var vc = document.getElementById('vcard');
  if (vc) vc.addEventListener('click', function () {
    var card = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Noor;Naïm;;;', 'FN:Naïm Noor', (EN ? 'TITLE:Grande École programme (PGE) student, Supply Chain major, ESCE' : 'TITLE:Étudiant en Programme Grande École (PGE), spécialisation Supply Chain, ESCE'), 'TEL;TYPE=CELL:+33614507566', 'EMAIL:naimnm10@gmail.com', 'URL:https://www.linkedin.com/in/naim-noor/', (EN ? 'NOTE:6-month supply chain internship, starting between January and March 2027' : 'NOTE:Stage de fin d\'études Supply Chain, 6 mois, début entre janvier et mars 2027'), 'END:VCARD'].join('\r\n');
    var blob = new Blob([card], { type: 'text/vcard' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Naim Noor.vcf';
    document.body.appendChild(a); a.click(); a.remove();
    say(EN ? 'Contact card downloaded' : 'Fiche contact téléchargée');
  });
})();

/* Onglets compétences */
(function () {
  var tabs = document.querySelectorAll('.skills-tab');
  if (!tabs.length) return;
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-on', on);
      if (on) panel.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      select(next); next.focus();
    });
  });
})();
