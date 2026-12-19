/* scene.js : les objets chromés en 3D (anneaux, cœur, note, avion) et le titre.
   Utilise three.js (vendor/three.min.js). Chaque objet est rattaché à un élément
   de la page marqué data-ancre="accueil|coeur|note|avion" : il défile avec lui,
   apparaît quand il arrive à l'écran et disparaît quand il s'en va.
   Sur ordinateur, seuls le titre et les anneaux restent, à gauche de la fenêtre. */
(function () {
  'use strict';

  window.startScene3D = function (canvas, opts) {
    const T = window.THREE;
    const reduit = opts.reduit;
    const bureau = opts.bureau;
    let W = window.innerWidth, H = window.innerHeight;

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.physicallyCorrectLights = true;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, W / H, 0.1, 100);
    camera.position.set(0, 0, 7);
    const TAN = Math.tan(18 * Math.PI / 180);
    const wppA = (d) => (2 * d * TAN) / H; // unités 3D par pixel, à la distance d

    const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const glow = (g, x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };

    /* Éclairage de studio : blanc au-dessus, reflet vert d'un côté, rose de l'autre */
    const ec = cnv(1024, 512), eg = ec.getContext('2d');
    eg.fillStyle = '#5A2630'; eg.fillRect(0, 0, 1024, 512); glow(eg, 512, 200, 520, 'rgba(255,235,238,0.45)');
    glow(eg, 512, 30, 320, 'rgba(255,255,255,1)');
    eg.fillStyle = 'rgba(255,255,255,0.95)'; eg.fillRect(360, 14, 300, 46);
    glow(eg, 170, 240, 210, 'rgba(141,176,81,0.9)');
    glow(eg, 850, 240, 210, 'rgba(252,204,220,0.95)');
    glow(eg, 512, 480, 260, 'rgba(200,120,130,0.8)'); eg.fillStyle = 'rgba(255,255,255,0.9)'; eg.fillRect(200, 300, 620, 18);
    eg.fillStyle = 'rgba(255,255,255,0.75)'; eg.fillRect(70, 150, 16, 200); eg.fillRect(938, 150, 16, 200);
    const envTex = new T.CanvasTexture(ec); envTex.mapping = T.EquirectangularReflectionMapping; envTex.encoding = T.sRGBEncoding;
    const pm = new T.PMREMGenerator(renderer), envRT = pm.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
    envTex.dispose();

    /* Titre « Leeamm & Ange », dessiné dans une texture avec halo */
    const tc = cnv(1024, 760), tg = tc.getContext('2d');
    let tTex = null;
    function dessineTitre() {
      tg.clearRect(0, 0, 1024, 760);
      tg.textAlign = 'center'; tg.textBaseline = 'middle';
      const fit = (txt, size, y) => {
        tg.font = '800 ' + size + 'px Syne, "Arial Black", sans-serif';
        const w = tg.measureText(txt).width;
        if (w > 940) { size = Math.floor(size * 940 / w); tg.font = '800 ' + size + 'px Syne, "Arial Black", sans-serif'; }
        tg.fillText(txt, 512, y);
      };
      const couche = (blur, col) => {
        tg.shadowColor = col; tg.shadowBlur = blur;
        tg.fillStyle = blur ? col : '#FBEFF2'; fit('Leeamm', 250, 185);
        tg.font = 'italic 230px "Instrument Serif", Georgia, serif'; tg.fillStyle = blur ? col : '#FCCCDC'; tg.fillText('&', 512, 392);
        tg.fillStyle = blur ? col : '#FBEFF2'; fit('Ange', 250, 590);
      };
      couche(60, 'rgba(252,204,220,0.55)'); couche(24, 'rgba(255,240,244,0.6)'); tg.shadowBlur = 0; couche(0, '');
      if (tTex) tTex.needsUpdate = true;
    }
    dessineTitre();
    tTex = new T.CanvasTexture(tc); tTex.encoding = T.sRGBEncoding;
    const title = new T.Mesh(new T.PlaneGeometry(2.6, 1.93), new T.MeshBasicMaterial({ map: tTex, transparent: true }));
    scene.add(title);
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('800 100px Syne'), document.fonts.load('italic 100px "Instrument Serif"')]).then(dessineTitre, dessineTitre);
    }

    /* Matières */
    const chrome = (col, rough) => new T.MeshPhysicalMaterial({ color: col, metalness: 1, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8 });
    const argent = chrome('#F1ECEE', 0.12);

    /* Anneaux entrelacés : vert pour Leeamm, rose pour Ange */
    const anneaux = new T.Group();
    const r1 = new T.Mesh(new T.TorusGeometry(0.62, 0.11, 40, 128), chrome('#8DB051', 0.14)); r1.position.x = -0.32;
    const r2 = new T.Mesh(new T.TorusGeometry(0.62, 0.11, 40, 128), chrome('#FCCCDC', 0.12)); r2.position.x = 0.32; r2.rotation.x = Math.PI / 2;
    anneaux.add(r1, r2); scene.add(anneaux);

    /* Cœur */
    const hs = new T.Shape();
    hs.moveTo(0, -0.55); hs.bezierCurveTo(-0.15, -0.38, -0.62, -0.12, -0.62, 0.22); hs.bezierCurveTo(-0.62, 0.52, -0.3, 0.66, 0, 0.42);
    hs.bezierCurveTo(0.3, 0.66, 0.62, 0.52, 0.62, 0.22); hs.bezierCurveTo(0.62, -0.12, 0.15, -0.38, 0, -0.55);
    const hg = new T.ExtrudeGeometry(hs, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 10, curveSegments: 40 }); hg.center();
    const coeur = new T.Mesh(hg, argent); scene.add(coeur);

    /* Double croche */
    const note = new T.Group();
    const tete = (x) => { const m = new T.Mesh(new T.SphereGeometry(0.2, 40, 28), argent); m.scale.set(1.25, 0.9, 0.8); m.rotation.z = 0.45; m.position.set(x, -0.42, 0); return m; };
    const tige = (x) => { const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.95, 20), argent); m.position.set(x + 0.2, 0.02, 0); return m; };
    note.add(tete(-0.32), tete(0.32), tige(-0.32), tige(0.32));
    const barre = new T.Mesh(new T.BoxGeometry(0.72, 0.12, 0.08), argent); barre.position.set(0.2, 0.46, 0); barre.rotation.z = 0.08; note.add(barre);
    scene.add(note);

    /* Avion en papier, rose nacré */
    const pg = new T.BufferGeometry();
    pg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.9, -0.62, 0.06, -0.5, 0, 0, -0.38, 0, 0, 0.9, 0, 0, -0.38, 0.62, 0.06, -0.5, 0, 0, 0.9, 0, -0.18, -0.4, 0, 0, -0.38], 3));
    pg.computeVertexNormals();
    const avion = new T.Mesh(pg, new T.MeshPhysicalMaterial({ color: '#FFE4EC', metalness: 0.85, roughness: 0.1, clearcoat: 1, side: T.DoubleSide, envMapIntensity: 2.4, flatShading: true, emissive: '#5A2030', emissiveIntensity: 0.25 }));
    scene.add(avion);

    scene.add(new T.AmbientLight('#ffffff', 0.25));
    const key = new T.DirectionalLight('#ffffff', 1.6); key.position.set(2, 4, 5); scene.add(key);

    /* Lumière des titres : chaque titre lumineux éclaire son objet */
    const halo = (col) => { const l = new T.PointLight(col, 0, 4, 2); scene.add(l); return l; };
    const O = [
      { k: 'accueil', o: anneaux, x: 0, y: -1.0, z: 0.4, s: 0.54, l: halo('#FFE3EC'), lx: 0, ly: 0.9, lz: 0.5, li: 16 },
      { k: 'coeur', o: coeur, x: 0.74, y: 0.06, z: -0.2, s: 0.34, l: halo('#FCCCDC'), lx: -0.5, ly: 0.35, lz: 0.6, li: 14 },
      { k: 'note', o: note, x: 0.76, y: 0.06, z: -0.2, s: 0.38, l: halo('#B9D68C'), lx: -0.55, ly: 0.2, lz: 0.6, li: 14 },
      { k: 'avion', o: avion, x: 0.6, y: 0.1, z: 0.3, s: 0.42, l: halo('#FCCCDC'), lx: -0.3, ly: 0.2, lz: 0.9, li: 22 }
    ];
    O.forEach((e) => { e.v = 0; e.d = undefined; e.spin = 0; });
    const titreE = { v: 0, d: undefined };

    /* Mise en place sur ordinateur : titre et anneaux centrés dans la zone à gauche de la fenêtre */
    const place = { tx: 0, ty: 0.62, ts: 1, rx: 0, ry: -1.0, rs: 0.54 };
    function calePlace() {
      if (!bureau()) { place.ts = Math.min(1.2, (Math.min(W, 560) * 0.9) / (2.6 / wppA(8.6))); return; }
      const zone = opts.zoneBureau ? opts.zoneBureau() : W * 0.4;
      const cx = zone / 2 - W / 2;
      const wT = wppA(8.6), wR = wppA(6.6);
      place.tx = cx * wT;
      place.ts = Math.min(1.35, (zone * 0.78) / (2.6 / wT));
      place.ty = 0.12 * H * wT;
      place.rx = cx * wR;
      place.ry = -0.2 * H * wR;
      place.rs = Math.min(0.66, place.ts * 0.5);
    }
    calePlace();

    const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const rebond = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

    let time = 0, last = performance.now(), raf = 0, cx = 0, cy = 0, vide = false;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const calme = reduit();
      if (!calme) time += dt;
      const surBureau = bureau();
      const A0 = opts.ancres(), actif = !!A0, A = A0 || {};
      const sp = opts.progres ? opts.progres() : 0;
      let rien = true;

      for (let i = 0; i < O.length; i++) {
        const e = O[i];
        let dpx = A[e.k];
        if (surBureau) dpx = actif && i === 0 ? 0 : undefined;
        const present = dpx !== undefined;
        if (present) { if (e.d === undefined || calme) e.d = dpx; else e.d += (dpx - e.d) * Math.min(1, dt * 16); }
        const cible = present ? 1 - lisse(0.3 * H, 0.62 * H, Math.abs(e.d)) : 0;
        e.v += (cible - e.v) * (calme ? 1 : Math.min(1, dt * 4));
        if (!present && e.v < 0.002) { e.v = 0; e.d = undefined; }
        const vv = Math.max(0, e.v), sc = vv > 0.001 ? rebond(vv) : 0;
        if (sc > 0.002) rien = false;
        const d = e.d || 0;
        let x = e.x, y = e.y - d * wppA(7 - e.z), s = e.s;
        if (i === 0) { x = surBureau ? place.rx : 0; y = surBureau ? place.ry : -d * wppA(7 - e.z); s = surBureau ? place.rs : 0.54; }
        e.o.position.set(x, y, e.z);
        e.o.scale.setScalar(s * sc);
        e.o.visible = sc > 0.002;
        e.l.position.set(x + e.lx, y + e.ly, e.z + e.lz);
        e.l.intensity = e.li * vv;
        e.spin = (1 - vv) * 2.4;
      }

      /* Titre : suit le titre de l'accueil sur téléphone, reste fixe sur ordinateur */
      const td = surBureau ? (actif ? 0 : undefined) : A.titre;
      if (td !== undefined) { titreE.d = titreE.d === undefined || calme ? td : titreE.d + (td - titreE.d) * Math.min(1, dt * 16); }
      const tc2 = td !== undefined ? 1 - lisse(0.3 * H, 0.62 * H, Math.abs(titreE.d)) : 0;
      titreE.v += (tc2 - titreE.v) * (calme ? 1 : Math.min(1, dt * 4));
      if (td === undefined && titreE.v < 0.002) { titreE.v = 0; titreE.d = undefined; }
      title.visible = titreE.v > 0.01;
      title.position.set(surBureau ? place.tx : 0, surBureau ? place.ty : -(titreE.d || 0) * wppA(8.6), -1.6);
      title.scale.setScalar(place.ts * (0.85 + 0.15 * Math.min(1, titreE.v)));
      title.material.opacity = Math.min(1, titreE.v * 1.2);

      anneaux.rotation.set(0.35 + Math.sin(time * 0.4) * 0.15, time * 0.3 + O[0].spin + (surBureau ? sp * Math.PI * 2 : 0), 0.15);
      coeur.rotation.set(Math.sin(time * 0.7) * 0.12, Math.sin(time * 0.6) * 0.6 + O[1].spin, 0);
      if (!calme) coeur.scale.multiplyScalar(1 + Math.max(0, Math.sin(time * 3.2)) * 0.05);
      note.rotation.set(0, Math.sin(time * 0.8) * 0.45 + O[2].spin, Math.sin(time * 1.1) * 0.08);
      avion.rotation.set(-0.6 + Math.sin(time * 1.2) * 0.08, -1.0 + Math.sin(time * 0.6) * 0.15 + O[3].spin, 0.25 + Math.sin(time * 0.9) * 0.15);
      avion.position.x += Math.sin(time * 0.7) * 0.06; avion.position.y += Math.sin(time * 1.1) * 0.05;

      const pt = opts.pointeur ? opts.pointeur() : null, px = pt && !calme ? pt[0] * 0.35 : 0, py = pt && !calme ? pt[1] * 0.25 : 0;
      cx += (px - cx) * 0.05; cy += (py - cy) * 0.05;
      camera.position.x = cx; camera.position.y = -cy; camera.lookAt(0, 0, 0);

      if (rien && !title.visible) { if (!vide) { renderer.clear(); vide = true; } return; }
      vide = false;
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    return {
      resize() {
        W = window.innerWidth; H = window.innerHeight;
        renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); calePlace();
      },
      dispose() { cancelAnimationFrame(raf); renderer.dispose(); envRT.dispose(); pm.dispose(); }
    };
  };
})();
