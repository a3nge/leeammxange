/* fenetre.js : branche la nouvelle identité sur le site existant.
   - intro 3D de l'accueil (titre + anneaux) et objets rattachés aux sections ;
   - barre d'onglets avec pastille qui glisse ;
   - sur ordinateur, la fenêtre flottante qui s'oriente vers la souris ;
   - onde lumineuse sur les boutons, éclats sur les réactions.
   Se charge en dernier : il enveloppe les fonctions déjà définies sans les remplacer. */
(function () {
  'use strict';
  const { S, $, esc } = L;
  const mqBureau = window.matchMedia('(min-width: 900px)');
  const mqCalme = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bureau = () => mqBureau.matches;
  const calme = () => mqCalme.matches;
  const app = $('#app');
  L.VERSION = '19 déc. 2026 · 5 (refonte)';

  /* ---------- Décor : toile 3D et titre de gauche (ordinateur) ---------- */
  const toile = document.createElement('canvas');
  toile.id = 'scene3d'; toile.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(toile, document.body.firstChild);
  const gauche = document.createElement('div');
  gauche.className = 'scene-titre'; gauche.setAttribute('aria-hidden', 'true'); gauche.hidden = true;
  gauche.innerHTML = '<div class="titre-3d">Leeamm<i>&amp;</i>Ange</div><div class="pied">Fais défiler la fenêtre · bouge la souris</div>';
  document.body.insertBefore(gauche, toile.nextSibling);

  /* ---------- Marque courte « L & A » et pastille d'onglet ---------- */
  let ancienIndic = null;
  const chrome0 = L.renderChrome;
  L.renderChrome = () => {
    chrome0();
    const b = $('#top .brand');
    if (b) { b.setAttribute('aria-label', 'Leeamm et Ange'); b.innerHTML = '<span class="l" aria-hidden="true">L</span><span class="x" aria-hidden="true">&amp;</span><span class="a" aria-hidden="true">A</span>'; }
    placeIndic();
  };
  function placeIndic() {
    const tabs = $('#tabs'), on = tabs && tabs.querySelector('.tab.on');
    if (!tabs || !on) return;
    let ind = tabs.querySelector('.indic');
    if (!ind) { ind = document.createElement('span'); ind.className = 'indic'; ind.setAttribute('aria-hidden', 'true'); tabs.insertBefore(ind, tabs.firstChild); }
    const cible = { x: on.offsetLeft, w: on.offsetWidth };
    if (ancienIndic && (ancienIndic.x !== cible.x) && !calme()) {
      ind.style.transition = 'none';
      ind.style.transform = 'translateX(' + ancienIndic.x + 'px)'; ind.style.width = ancienIndic.w + 'px';
      void ind.offsetWidth;
      ind.style.transition = '';
      ind.classList.remove('etire'); void ind.offsetWidth; ind.classList.add('etire');
    }
    ind.style.transform = 'translateX(' + cible.x + 'px)'; ind.style.width = cible.w + 'px';
    ancienIndic = cible;
  }
  window.addEventListener('resize', () => { ancienIndic = null; placeIndic(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { ancienIndic = null; placeIndic(); });

  /* ---------- Accueil : intro 3D et ancres des objets ---------- */
  const salut = () => { const h = new Date().getHours(); return (h >= 5 && h < 18 ? 'Bonjour ' : 'Bonsoir ') + (Store.me || ''); };
  const home0 = L.views.home;
  L.views.home = () => {
    let h = home0();
    h = h.replace('<h3 class="h3">Dates à retenir</h3>', '<h3 class="h3" data-ancre="coeur">Dates à retenir</h3>')
      .replace('<h3 class="h3">Voyages planifiés</h3>', '<h3 class="h3" data-ancre="avion">Voyages planifiés</h3>');
    const intro = '<section class="accueil-3d" aria-label="Accueil"><h2 class="titre-3d" data-ancre="titre">Leeamm<i>&amp;</i>Ange</h2>' +
      '<div data-ancre="accueil" style="height:clamp(120px,22svh,200px);width:100%" aria-hidden="true"></div>' +
      '<span class="bonsoir"><i aria-hidden="true"></i>' + esc(salut()) + '</span><span class="defile" aria-hidden="true">Fais défiler ↓</span></section>';
    return h.replace('<div class="stack">', '<div class="stack">' + intro);
  };

  const main0 = L.renderMain;
  L.renderMain = () => {
    const y = bureau() ? app.scrollTop : null;
    main0();
    if (y !== null) app.scrollTop = y;
    const h2 = $('#view .h2');
    const objet = S.tab === 'music' ? 'note' : S.tab === 'trips' && !S.tripId ? 'avion' : '';
    if (h2 && objet) { h2.setAttribute('data-ancre', objet); const hd = h2.closest('.head'); if (hd) hd.classList.add('avec-objet'); }
    eclatsReaction();
  };

  /* Sur ordinateur, c'est la fenêtre qui défile, pas la page */
  const scrollTo0 = window.scrollTo.bind(window);
  window.scrollTo = function (x, y) {
    if (bureau() && !app.hidden) { app.scrollTop = typeof x === 'object' && x ? (x.top || 0) : (y || 0); return; }
    return scrollTo0.apply(window, arguments);
  };

  /* ---------- Onde lumineuse sur les boutons ---------- */
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .tab');
    if (!b || b.disabled || calme()) return;
    const r = b.getBoundingClientRect(), k = r.width / (b.offsetWidth || r.width) || 1;
    const o = document.createElement('span'); o.className = 'onde';
    o.style.left = (e.clientX - r.left) / k + 'px'; o.style.top = (e.clientY - r.top) / k + 'px';
    b.appendChild(o); setTimeout(() => o.remove(), 750);
  }, { passive: true });

  /* ---------- Réactions : le cœur éclate ---------- */
  let derniere = null;
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-act="react"]');
    derniere = c ? { id: c.dataset.id, type: c.dataset.type } : null;
  }, true);
  function eclatsReaction() {
    if (!derniere || calme()) return;
    const d = derniere; derniere = null;
    const chip = document.querySelector('.chip.mine[data-id="' + d.id + '"][data-type="' + d.type + '"]');
    if (!chip) return;
    chip.classList.add('pop');
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span'), a = (i / 10) * Math.PI * 2, r = 26 + (i % 3) * 7;
      p.className = 'eclat'; p.style.background = i % 2 ? '#FCCCDC' : '#B9E07A';
      p.style.setProperty('--x', Math.cos(a) * r + 'px'); p.style.setProperty('--y', Math.sin(a) * r + 'px');
      chip.appendChild(p); setTimeout(() => p.remove(), 750);
    }
  }

  /* ---------- Ordinateur : la fenêtre s'oriente vers la souris ---------- */
  const rot = [0, 0], cible = [0, 0], ptr = [0, 0];
  document.addEventListener('pointermove', (e) => {
    ptr[0] = (e.clientX / window.innerWidth) * 2 - 1; ptr[1] = (e.clientY / window.innerHeight) * 2 - 1;
    if (!bureau() || app.hidden) return;
    const r = app.getBoundingClientRect();
    cible[0] = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.9)));
    cible[1] = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.9)));
    app.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    app.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) { cible[0] = 0; cible[1] = 0; } });
  (function tourne() {
    requestAnimationFrame(tourne);
    if (!bureau() || app.hidden) return;
    const pose = L.sheetOpen() || calme() || (document.activeElement && document.activeElement.matches('input, textarea, select'));
    const c0 = pose ? 0 : cible[0], c1 = pose ? 0 : cible[1];
    if (Math.abs(c0 - rot[0]) < 0.0005 && Math.abs(c1 - rot[1]) < 0.0005) return;
    rot[0] += (c0 - rot[0]) * 0.08; rot[1] += (c1 - rot[1]) * 0.08;
    app.style.setProperty('--ry', (rot[0] * 7).toFixed(2) + 'deg');
    app.style.setProperty('--rx', (-rot[1] * 5).toFixed(2) + 'deg');
  })();

  /* ---------- Démarrage de la 3D (seulement une fois dans le site) ---------- */
  let scene = null;
  function webgl() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  }
  function ancres() {
    if (app.hidden) return null;
    const out = {}, mid = window.innerHeight / 2;
    document.querySelectorAll('#view [data-ancre]').forEach((el) => {
      const k = el.getAttribute('data-ancre');
      if (k in out || !el.offsetParent) return;
      const r = el.getBoundingClientRect();
      out[k] = (k === 'titre' || k === 'accueil' ? r.top + r.height / 2 : r.top - (el.classList.contains('h2') ? 48 : -20)) - mid;
    });
    return out;
  }
  function lance3D() {
    gauche.hidden = false;
    const sd = navigator.connection && navigator.connection.saveData;
    if (scene || sd || !webgl()) return;
    const go = () => {
      try {
        scene = window.startScene3D(toile, {
          reduit: calme, bureau,
          ancres,
          pointeur: () => ptr,
          progres: () => { const m = app.scrollHeight - app.clientHeight; return m > 0 ? app.scrollTop / m : 0; },
          zoneBureau: () => app.getBoundingClientRect().left
        });
        document.body.classList.add('a3d');
        window.addEventListener('resize', () => scene && scene.resize());
        mqBureau.addEventListener && mqBureau.addEventListener('change', () => scene && scene.resize());
      } catch (e) { document.body.classList.remove('a3d'); }
    };
    if (window.THREE) return go();
    const s = document.createElement('script');
    s.src = 'vendor/three.min.js'; s.async = true; s.onload = go;
    document.head.appendChild(s);
  }
  const after0 = L.afterStart;
  L.afterStart = function () { if (after0) after0.apply(this, arguments); lance3D(); };
  if (!app.hidden) lance3D();
})();
