/* Vista 3D: módulos na parede, toque para selecionar, um dedo arrasta o módulo selecionado,
   dois dedos fazem zoom (pinça), um dedo no vazio gira a vista. */
(function () {
  var MC = window.MC, S = 0.01;
  var V = MC.view = {};
  var el, renderer, scene, camera, wall, floor, grid, raycaster, groups = {};
  var chord = false, wallMeshes = {}, snapAll = false, doorsMode = 'closed', panMode = false, moveOn = true, dimsOn = true, mods = [], infos = {}, selId = null, cb = {}, paredeDir = 0, ok = false;
  var cam = { th: 0.42, ph: 1.28, dist: 20, tx: 0, ty: 10, tz: 3 };
  var userCam = false, texCache = {}, ptrs = {}, gesture = null, ro, room = null, roomGroup = null;

  /* ---------- textura de madeira ---------- */
  function woodTex(f) {
    if (texCache[f.id]) return texCache[f.id];
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = f.cor; g.fillRect(0, 0, 256, 256);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 130; i++) {
      var x0 = rnd() * 256, amp = 1 + rnd() * 2.5, fr = 0.015 + rnd() * 0.025, ph = rnd() * 6.28;
      g.strokeStyle = f.veio; g.globalAlpha = 0.08 + rnd() * 0.2; g.lineWidth = 0.5 + rnd() * 1.6;
      g.beginPath();
      for (var y = 0; y <= 256; y += 8) {
        var x = x0 + Math.sin(y * fr + ph) * amp;
        if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 0.07; g.fillStyle = '#fff';
    for (var k = 0; k < 14; k++) g.fillRect(rnd() * 256, 0, 2 + rnd() * 10, 256);
    g.globalAlpha = 1;
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (renderer && renderer.capabilities) t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texCache[f.id] = t; return t;
  }
  function scaleUV(g, sx, sy, sz, k) {
    var a = g.attributes.uv.array, d = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) {
      var i = (f * 4 + v) * 2; a[i] *= d[f][0] / k; a[i + 1] *= d[f][1] / k;
    }
    g.attributes.uv.needsUpdate = true;
  }

  /* ---------- puxadores em 3D ---------- */
  var DARK = new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: 0.45, metalness: 0.6 });
  var SLOT = new THREE.MeshBasicMaterial({ color: 0x15110e });
  function addHandle(mesh, pc, pid) {
    var sx = pc.sx * S, sy = pc.sy * S, sz = pc.sz * S, zf = sz / 2;
    var door = pc.handle === 'porta', h, hx;
    if (pid === 'toque' || pid === 'nenhum') return;
    if (pid === 'alca' || pid === 'alca-longa') {
      var L = pid === 'alca' ? 1.6 : Math.min((door ? sy : sx) * 0.7, 6);
      h = new THREE.Mesh(door ? new THREE.BoxGeometry(0.13, L, 0.2) : new THREE.BoxGeometry(L, 0.13, 0.2), DARK);
      if (door) { hx = (pc.sx / 2 - 40) * S * pc.hs; h.position.set(hx, -sy * 0.08, zf + 0.12); }
      else h.position.set(0, sy * 0.18, zf + 0.12);
      mesh.add(h);
    } else if (pid === 'bolinha') {
      h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), DARK);
      if (door) h.position.set((pc.sx / 2 - 45) * S * pc.hs, -sy * 0.08, zf + 0.18); else h.position.set(0, sy * 0.1, zf + 0.18);
      mesh.add(h);
    } else if (pid === 'concha') {
      h = new THREE.Mesh(new THREE.BoxGeometry(door ? 0.35 : 0.9, door ? 0.9 : 0.35, 0.3), DARK);
      if (door) h.position.set((pc.sx / 2 - 45) * S * pc.hs, -sy * 0.08, zf + 0.15); else h.position.set(0, sy * 0.15, zf + 0.15);
      mesh.add(h);
    } else if (pid === 'cava') {
      h = new THREE.Mesh(door ? new THREE.BoxGeometry(0.25, 1.4, 0.04) : new THREE.BoxGeometry(1.4, 0.25, 0.04), SLOT);
      if (door) h.position.set((pc.sx / 2 - 35) * S * pc.hs, -sy * 0.05, zf + 0.021); else h.position.set(0, sy / 2 - 0.5, zf + 0.021);
      mesh.add(h);
    } else if (pid === 'gola') {
      h = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.35, 0.3), DARK);
      h.position.set(0, sy / 2 - 0.18, zf + 0.1); mesh.add(h);
    } else if (pid === 'chanfro') {
      h = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.12, 0.05), SLOT);
      h.position.set(0, sy / 2 - 0.06, zf + 0.026); mesh.add(h);
    }
  }

  /* ---------- materiais por tipo de peça ---------- */
  function matFor(pc, m, selected) {
    var mat;
    if (pc.type === 'frente' || pc.type === 'tampon' || pc.type === 'fechamento') {
      var f = MC.finish(m.acab);
      mat = f.madeira ? new THREE.MeshStandardMaterial({ map: woodTex(f), roughness: 0.7, metalness: 0.02 })
        : new THREE.MeshStandardMaterial({ color: f.cor, roughness: 0.7 });
    } else if (pc.type === 'fundo') mat = new THREE.MeshStandardMaterial({ color: 0xcbbd9c, roughness: 0.85 });
    else if (pc.type === 'gaveta') mat = new THREE.MeshStandardMaterial({ color: 0xcdbfa6, roughness: 0.8 });
    else if (pc.type === 'ferragem') mat = new THREE.MeshStandardMaterial({ color: 0x555b60, roughness: 0.4, metalness: 0.6 });
    else mat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.8 });
    if (selected) { mat.emissive = new THREE.Color(0x6b3a00); mat.emissiveIntensity = 0.35; }
    return mat;
  }

  /* ---------- montagem da cena ---------- */
  function txtSprite(txt) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var x = c.getContext('2d'); x.font = '700 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var w = x.measureText(txt).width + 24;
    x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillRect(128 - w / 2, 8, w, 48);
    x.strokeStyle = '#2b2118'; x.lineWidth = 2; x.strokeRect(128 - w / 2, 8, w, 48);
    x.fillStyle = '#2b2118'; x.fillText(txt, 128, 33);
    var t = new THREE.CanvasTexture(c);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sp.scale.set(2.6, 0.65, 1); sp.renderOrder = 998; sp.raycast = function () {};
    return sp;
  }
  var labels = [], dimSprites = [], labelLayer = null;
  function clearLabels() {
    labels.forEach(function (l) { if (l.dom && l.dom.parentNode) l.dom.parentNode.removeChild(l.dom); });
    labels = []; dimSprites = [];
  }
  function addLabel(parent, pos, text, def, cls) {
    if (!labelLayer) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cota' + (cls ? ' ' + cls : '');
    b.textContent = text; b.title = def.act === 'lock' ? 'Travar ou liberar a posição deste módulo' : 'Toque para digitar a medida';
    ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'mousedown', 'contextmenu'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (def.act === 'none') return;
      if (def.act === 'lock') { if (cb.lock) cb.lock(def.id); return; }
      if (MC.cotaKey(def) && cb.cotaLocked && cb.cotaLocked(MC.cotaKey(def))) { if (cb.dim) cb.dim(def, parseFloat(text)); return; }
      editLabel(b, text, def);
    });
    var ck = MC.cotaKey(def);
    if (ck) {
      var lk = cb.cotaLocked && cb.cotaLocked(ck), sp2 = document.createElement('span');
      sp2.className = 'cl'; sp2.textContent = lk ? '🔒' : '🔓'; sp2.title = lk ? 'Cota travada: toque para soltar' : 'Toque para travar esta cota';
      b.appendChild(sp2); if (lk) b.classList.add('cl-on');
      b.addEventListener('click', function (e) { if (e.target === sp2) { e.stopImmediatePropagation(); if (cb.cotaLock) cb.cotaLock(ck); } }, true);
    }
    labelLayer.appendChild(b);
    labels.push({ parent: parent, pos: pos, dom: b, wall: /^(pos|gap|ceil|wallR)$/.test(def.act) });
  }
  function editLabel(b, text, def) {
    var inp = document.createElement('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.className = 'cota-in';
    inp.value = parseFloat(text); inp.step = 1;
    var done = false;
    function end(ok) {
      if (done) return; done = true;
      var v = parseFloat(inp.value);
      if (inp.parentNode) { b.style.display = ''; inp.parentNode.removeChild(inp); }
      if (ok && !isNaN(v) && cb.dim) cb.dim(def, v);
    }
    inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); });
    inp.addEventListener('blur', function () { end(false); });
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'click'].forEach(function (ev) { inp.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    b.style.display = 'none'; b.parentNode.insertBefore(inp, b);
    inp.style.left = b.style.left; inp.style.top = b.style.top;
    inp.focus(); inp.select();
    inp._lab = b; editing = inp;
  }
  var editing = null;
  function updateLabels() {
    if (!labels.length || !el) return;
    var w = el.clientWidth, h = el.clientHeight, v = new THREE.Vector3();
    labels.forEach(function (l) {
      v.copy(l.pos); l.parent.localToWorld(v); v.project(camera);
      var vis = v.z > -1 && v.z < 1;
      if (vis && l.wall && !snapAll) {   // cota de distância é uma placa na parede: some atrás do móvel
        var wp = l.parent.localToWorld(l.pos.clone()), dr = wp.clone().sub(camera.position), dl = dr.length();
        raycaster.set(camera.position, dr.normalize()); raycaster.far = Math.max(0, dl - 0.12);
        var occl = raycaster.intersectObjects(Object.keys(groups).map(function (k) { return groups[k]; }), true).some(function (h) { return h.object.isMesh && !h.object.userData.outline; });
        raycaster.far = Infinity; if (occl) vis = false;
      }
      var x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      l.dom.style.display = vis ? '' : 'none';
      l.dom.style.left = x + 'px'; l.dom.style.top = y + 'px';
    });
    if (editing && editing.parentNode) { var lb = editing._lab; editing.style.left = lb.style.left; editing.style.top = lb.style.top; }
  }
  function dimLine(g, a, b, txt, def) {
    var pts = [a, b], ax = new THREE.Vector3().subVectors(b, a).normalize();
    var perp = Math.abs(ax.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    [a, b].forEach(function (p) { pts.push(p.clone().addScaledVector(perp, -0.12), p.clone().addScaledVector(perp, 0.12)); });
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var onWall = def && /^(pos|gap|ceil|wallR)$/.test(def.act);
    var ln = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1b6b8a, depthTest: !!onWall, transparent: true }));
    ln.renderOrder = onWall ? 5 : 997; ln.raycast = function () {};
    geo.setIndex([0, 1, 2, 3, 4, 5]);
    g.add(ln);
    var mid = new THREE.Vector3().copy(a).add(b).multiplyScalar(0.5);
    var sp = txtSprite(txt); sp.position.copy(mid); sp.visible = false; g.add(sp); dimSprites.push(sp);
    addLabel(g, mid, txt, def);
  }
  function addDims(g, m) {
    var w = m.W * S, h = m.H * S, d = MC.prof(m) * S, o = 1.0, own = snapAll || m.id === selId;
    if (own) dimLine(g, new THREE.Vector3(-w / 2, h + o, d / 2), new THREE.Vector3(w / 2, h + o, d / 2), m.W + ' mm', { act: 'size', id: m.id, k: 'W' });
    if (own) dimLine(g, new THREE.Vector3(-w / 2 - o, 0, d / 2), new THREE.Vector3(-w / 2 - o, h, d / 2), m.H + ' mm', { act: 'size', id: m.id, k: 'H' });
    if (own) dimLine(g, new THREE.Vector3(w / 2 + o, h, -d / 2), new THREE.Vector3(w / 2 + o, h, d / 2), MC.prof(m) + ' mm', { act: 'size', id: m.id, k: MC.isCanto(m) ? 'W2' : 'D' });
    var dist = dimsOn, zw = -(d / 2 + ((infos[m.id] || {}).backExtra || 0) * S) + 0.05;   // cotas de distância ficam na parede, não na frente do móvel
    var viz = mods.some(function (q) { return q.id !== m.id && sameWall(q, m) && q.x + q.W <= m.x + 20 && q.y < m.y + m.H && q.y + q.H > m.y; });   // já tem vizinho à esquerda: a distância dele é a cota entre módulos
    var sd = parOf(m) === 'esq' ? -1 : 1;   // na parede esquerda o fundo do ambiente fica à direita do módulo
    if (dist && m.x > 5 && !viz) dimLine(g, new THREE.Vector3(-sd * (w / 2 + m.x * S), h * 0.25, zw), new THREE.Vector3(-sd * w / 2, h * 0.25, zw), Math.round(m.x) + ' mm', { act: 'pos', id: m.id, k: 'x' });
    if (dist && m.y > 5) dimLine(g, new THREE.Vector3(-w / 4, -m.y * S, zw), new THREE.Vector3(-w / 4, 0, zw), Math.round(m.y) + ' mm', { act: 'pos', id: m.id, k: 'y' });
    var nr = mods.some(function (q) { return q.id !== m.id && sameWall(q, m) && q.x >= m.x + m.W - 20 && q.y < m.y + m.H && q.y + q.H > m.y; });
    var wl = room ? (parOf(m) === 'fundo' ? room.W : room.D) : 0;
    if (dist && room && !nr && wl - (m.x + m.W) > -1) dimLine(g, new THREE.Vector3(sd * w / 2, h * 0.4, zw), new THREE.Vector3(sd * (w / 2 + (wl - m.x - m.W) * S), h * 0.4, zw), Math.round(wl - m.x - m.W) + ' mm', { act: 'wallR', id: m.id });
    if (dist && room && room.H - (m.y + m.H) > -1) dimLine(g, new THREE.Vector3(w / 4, h, zw), new THREE.Vector3(w / 4, h + (room.H - m.y - m.H) * S, zw), Math.round(room.H - m.y - m.H) + ' mm', { act: 'ceil', id: m.id });
    if (m.id === selId) addLabel(g, new THREE.Vector3(-w / 2, h + o * 0.1, d / 2), m.lock ? '🔒' : '🔓', { act: 'lock', id: m.id }, m.lock ? 'lock on' : 'lock');
  }
  var gapGroup = null;
  function addGaps() {
    if (gapGroup) { scene.remove(gapGroup); gapGroup.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); gapGroup = null; }
    if (!dimsOn || mods.length < 2) return;
    gapGroup = new THREE.Group();
    function zf(m) { var i = infos[m.id]; return ((MC.prof(m) + (i ? i.backExtra : 0)) * S) + 0.05; }
    mods.forEach(function (a) {
      var best = null, bestH = null, par = parOf(a);
      mods.forEach(function (b) {
        if (a === b || !sameWall(a, b)) return;
        var ox0 = Math.max(a.x, b.x), ox1 = Math.min(a.x + a.W, b.x + b.W);
        if (ox1 - ox0 > 50) {
          var gv = b.y - (a.y + a.H);
          if (gv > 5 && gv < 3000 && (!best || gv < best.g)) best = { g: gv, b: b, x: (ox0 + ox1) / 2 };
        }
        var oy0 = Math.max(a.y, b.y), oy1 = Math.min(a.y + a.H, b.y + b.H);
        if (oy1 - oy0 > 50) {
          var gh = b.x - (a.x + a.W);
          if (gh > 5 && gh < 3000 && (!bestH || gh < bestH.g)) bestH = { g: gh, b: b, y: (oy0 + oy1) / 2 };
        }
      });
      if (best) { var z = 0.05; dimLine(gapGroup, W3(par, best.x * S, (a.y + a.H) * S, z), W3(par, best.x * S, best.b.y * S, z), Math.round(best.g) + ' mm', { act: 'gap', axis: 'y', a: a.id, b: best.b.id }); }
      if (bestH) { var z2 = 0.05; dimLine(gapGroup, W3(par, (a.x + a.W) * S, bestH.y * S, z2), W3(par, bestH.b.x * S, bestH.y * S, z2), Math.round(bestH.g) + ' mm', { act: 'gap', axis: 'x', a: a.id, b: bestH.b.id }); }
    });
    scene.add(gapGroup);
  }
  function clearGroups() {
    Object.keys(groups).forEach(function (k) {
      var g = groups[k]; scene.remove(g);
      g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== DARK && o.material !== SLOT) o.material.dispose(); });
    });
    groups = {};
  }
  function bounds() {
    var mx = room ? room.W : 900, my = room ? room.H : 1000;
    mods.forEach(function (m) { if (parOf(m) === 'fundo') mx = Math.max(mx, m.x + m.W); my = Math.max(my, m.y + m.H); });
    return { x: mx, y: my };
  }
  V.update = function (modules, infoMap, sel, parede) {
    if (!ok) return;
    mods = modules; infos = infoMap; selId = sel; paredeDir = parede || 0;
    clearGroups(); clearLabels();
    modules.forEach(function (m) {
      var info = infoMap[m.id]; if (!info) return;
      var g = new THREE.Group(); g.userData.mod = m.id;
      var selected = m.id === sel;
      var dm = snapAll ? 'closed' : ((m.portasVer && m.portasVer !== 'geral') ? m.portasVer : doorsMode);
      info.pieces.forEach(function (pc) {
        if (dm === 'hidden' && pc.type === 'frente') return;
        if (pc.hide3d) return;   // camada colada de um tamponamento engrossado: no 3D ele aparece como uma peça só
        var vz = pc.v || pc;
        var geo = new THREE.BoxGeometry(vz.sx * S, vz.sy * S, vz.sz * S);
        if (pc.type === 'frente' || pc.type === 'tampon' || pc.type === 'fechamento') scaleUV(geo, vz.sx, vz.sy, vz.sz, 1000);
        var mesh = new THREE.Mesh(geo, matFor(pc, m, selected));
        mesh.position.set(vz.x * S, vz.y * S, vz.z * S);
        mesh.userData.mod = m.id;
        var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x2b2118, transparent: true, opacity: 0.4 }));
        mesh.add(ed);
        if (pc.type === 'frente') {
          var pidh = pc.handle === 'porta' ? m.puxPorta : m.puxGaveta;
          if (pc.face === 'x') { var hold = new THREE.Group(); hold.rotation.y = Math.PI / 2; addHandle(hold, { sx: pc.sz, sy: pc.sy, sz: pc.sx, handle: pc.handle, hs: pc.hs }, pidh); mesh.add(hold); }
          else addHandle(mesh, pc, pidh);
        }
        if (dm === 'open' && pc.type === 'frente' && pc.handle === 'porta') {
          var hs = pc.hs || 1, pv = new THREE.Group();
          if (pc.face === 'x') { pv.position.set(pc.x * S, pc.y * S, pc.z * S + pc.sz * S / 2); mesh.position.set(0, 0, -pc.sz * S / 2); }
          else { pv.position.set(pc.x * S - hs * pc.sx * S / 2, pc.y * S, pc.z * S); mesh.position.set(hs * pc.sx * S / 2, 0, 0); }
          pv.rotation.y = -hs * 1.75; pv.add(mesh); g.add(pv);
        } else g.add(mesh);
      });
      addDims(g, m);
      if (selected) {
        var bb = new THREE.Box3(); g.traverse(function (c) { if (c.isMesh) bb.expandByObject(c); }); var sz = new THREE.Vector3(), ct = new THREE.Vector3();
        bb.getSize(sz); bb.getCenter(ct);
        var ol = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.06, sz.y + 0.06, sz.z + 0.06)), new THREE.LineBasicMaterial({ color: 0xe8780a, depthTest: false, transparent: true }));
        ol.position.copy(ct); g.add(ol);
        ol.renderOrder = 999; ol.userData.outline = true;
        ol.raycast = function () {};
      }
      placeGroup(g, m, info);
      scene.add(g); groups[m.id] = g;
    });
    addGaps(); hiliteWall();
    var b = bounds();
    wall.scale.set((b.x + 500) * S, (b.y + 300) * S, 1);
    wall.position.set((b.x / 2) * S, ((b.y + 300) / 2) * S - 0.5, -0.02);
    floor.scale.set((b.x + 500) * S, 1100 * S, 1);
    floor.position.set((b.x / 2) * S, -0.01, 550 * S);
    grid.position.set((b.x / 2) * S, 0.0, 6);
    applyXray();
    if (!userCam) fit();
  };
  /* ---------- ambiente: piso, paredes e aberturas ---------- */
  function disposeRoom() {
    wallMeshes = {};
    if (!roomGroup) return;
    scene.remove(roomGroup);
    roomGroup.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    roomGroup = null;
  }
  V.setRoom = function (r) {
    if (!ok) return;
    disposeRoom();
    room = (r && r.on) ? r : null;
    wall.visible = !room; floor.visible = !room; grid.visible = !room;
    if (!room) return;
    var W = r.W * S, Dp = r.D * S, H = r.H * S;
    roomGroup = new THREE.Group();
    var wm = new THREE.MeshStandardMaterial({ color: new THREE.Color(r.parede || '#e6dfd2'), roughness: 1 });
    var fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(r.piso || '#c9a97a'), roughness: 0.9 });
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), fm);
    fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, -0.01, Dp / 2); roomGroup.add(fl);
    var sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(W, 0); sh.lineTo(W, H); sh.lineTo(0, H); sh.lineTo(0, 0);
    var frames = [];
    (r.ab || []).forEach(function (a) {
      var x0 = Math.max(0, a.x * S), x1 = Math.min(W, (a.x + a.w) * S), y0 = Math.max(0, a.y * S), y1 = Math.min(H, (a.y + a.h) * S);
      if (x1 - x0 < 0.1 || y1 - y0 < 0.1) return;
      var h = new THREE.Path();
      h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.lineTo(x0, y0);
      sh.holes.push(h); frames.push([a, x0, x1, y0, y1]);
    });
    wallMeshes = {};
    function regWall(name, mesh, pts) {
      mesh.material = wm.clone(); mesh.userData.wall = name; roomGroup.add(mesh);
      var ol = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xe8780a, depthTest: false, transparent: true }));
      ol.renderOrder = 996; ol.visible = false; ol.raycast = function () {}; roomGroup.add(ol);
      wallMeshes[name] = { mesh: mesh, ol: ol };
    }
    var bw = new THREE.Mesh(new THREE.ShapeGeometry(sh), wm); bw.position.z = -0.01;
    regWall('fundo', bw, [new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(W, 0, 0.03), new THREE.Vector3(W, H, 0.03), new THREE.Vector3(0, H, 0.03)]);
    frames.forEach(function (f) {
      var a = f[0], x0 = f[1], x1 = f[2], y0 = f[3], y1 = f[4];
      var pts = [new THREE.Vector3(x0, y0, 0.01), new THREE.Vector3(x1, y0, 0.01), new THREE.Vector3(x1, y1, 0.01), new THREE.Vector3(x0, y1, 0.01)];
      roomGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a3a2a })));
      var leaf = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0),
        a.tipo === 'porta' ? new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.8 }) : new THREE.MeshBasicMaterial({ color: 0xbcd8ea, transparent: true, opacity: 0.5 }));
      leaf.position.set((x0 + x1) / 2, (y0 + y1) / 2, a.tipo === 'porta' ? 0.005 : -0.03); roomGroup.add(leaf);
    });
    if (r.esq) {
      var lw = new THREE.Mesh(new THREE.PlaneGeometry(Dp, H), wm);
      lw.rotation.y = Math.PI / 2; lw.position.set(0, H / 2, Dp / 2);
      regWall('esq', lw, [new THREE.Vector3(0.03, 0, 0), new THREE.Vector3(0.03, 0, Dp), new THREE.Vector3(0.03, H, Dp), new THREE.Vector3(0.03, H, 0)]);
    }
    if (r.dir) {
      var rw = new THREE.Mesh(new THREE.PlaneGeometry(Dp, H), wm);
      rw.rotation.y = -Math.PI / 2; rw.position.set(W, H / 2, Dp / 2);
      regWall('dir', rw, [new THREE.Vector3(W - 0.03, 0, 0), new THREE.Vector3(W - 0.03, 0, Dp), new THREE.Vector3(W - 0.03, H, Dp), new THREE.Vector3(W - 0.03, H, 0)]);
    }
    scene.add(roomGroup);
    hiliteWall();
  };
  /* deixa em destaque a parede de referência do módulo selecionado */
  function hiliteWall() {
    var sm = selId ? modById(selId) : null, on = sm ? parOf(sm) : null;
    Object.keys(wallMeshes).forEach(function (k) {
      var w = wallMeshes[k], hi = k === on;
      w.mesh.material.emissive.set(hi ? 0x7a5420 : 0x000000); w.ol.visible = hi;
    });
  }

  /* parede de referência de um módulo: só vale se o ambiente tem essa parede */
  function parOf(m) { var p = m.parede || 'fundo'; if (p === 'esq' && room && room.esq) return p; if (p === 'dir' && room && room.dir) return p; return 'fundo'; }
  /* ponto no mundo: along = ao longo da parede, off = distância para fora da parede */
  function W3(par, along, y, off) { return par === 'esq' ? new THREE.Vector3(off, y, along) : par === 'dir' ? new THREE.Vector3(room.W * S - off, y, along) : new THREE.Vector3(along, y, off); }
  function placeGroup(g, m, info) {
    var par = parOf(m), off = (MC.prof(m) / 2 + info.backExtra) * S, al = (m.x + m.W / 2) * S;
    var pt = W3(par, al, m.y * S, off); g.position.copy(pt);
    g.rotation.y = par === 'esq' ? Math.PI / 2 : par === 'dir' ? -Math.PI / 2 : 0;
  }
  function sameWall(a, b) { return parOf(a) === parOf(b); }
  function fit() {
    var box = new THREE.Box3(), any = false;
    Object.keys(groups).forEach(function (k) { var g = groups[k]; g.updateMatrixWorld(true); box.expandByObject(g); any = true; });
    if (any && isFinite(box.min.x) && !box.isEmpty()) {
      var c = box.getCenter(new THREE.Vector3()), r = box.getBoundingSphere(new THREE.Sphere()).radius;
      var asp = camera ? camera.aspect || 1 : 1, vf = (camera ? camera.fov : 34) * Math.PI / 180;
      var hf = 2 * Math.atan(Math.tan(vf / 2) * asp), f = Math.min(vf, hf);
      cam.dist = Math.max(3, r / Math.sin(f / 2) * 1.12);
      cam.tx = c.x; cam.ty = c.y; cam.tz = c.z;
      return;
    }
    var b = bounds(), size = Math.max(b.x, Math.min(b.y, 2600) * 1.4) * S;
    cam.dist = size * 1.35 + 5;
    cam.tx = (b.x / 2) * S; cam.ty = b.y * S * 0.45; cam.tz = 3;
  }
  V.setDims = function (on) { dimsOn = !!on; if (ok && mods.length) V.update(mods, infos, selId, paredeDir); };
  var xrayOn = false;
  function applyXray() {
    Object.keys(groups).forEach(function (k) {
      groups[k].traverse(function (o) {
        if (!o.isMesh || (o.userData && o.userData.outline)) return;
        if (xrayOn) {
          if (!o.userData.m0) o.userData.m0 = o.material;
          if (!o.userData.mx) {
            var mk = function (m) { var c = m.clone(); c.transparent = true; c.opacity = 0.2; c.depthWrite = false; c.side = THREE.DoubleSide; return c; };
            o.userData.mx = Array.isArray(o.userData.m0) ? o.userData.m0.map(mk) : mk(o.userData.m0);
          }
          o.material = o.userData.mx;
        } else if (o.userData.m0) o.material = o.userData.m0;
      });
    });
  }
  V.setXray = function (on) { xrayOn = !!on; applyXray(); };
  V.setDoors = function (mode) { doorsMode = mode; if (ok && mods.length) V.update(mods, infos, selId, paredeDir); };
  V.setPan = function (on) { panMode = !!on; };
  V.setMove = function (on) { moveOn = !!on; };
  V.resetCamera = function () { userCam = false; cam.th = 0.42; cam.ph = 1.28; fit(); };

  /* ---------- câmera ---------- */
  function place() {
    var r = cam.dist, sp = Math.sin(cam.ph);
    camera.position.set(cam.tx + r * sp * Math.sin(cam.th), cam.ty + r * Math.cos(cam.ph), cam.tz + r * sp * Math.cos(cam.th));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
  }
  V.resize = function () {
    if (!ok) return;
    var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  function loop() { place(); renderer.render(scene, camera); updateLabels(); requestAnimationFrame(loop); }

  /* ---------- toque e mouse ---------- */
  function ndc(e) {
    var r = el.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  function pick(e) {
    raycaster.setFromCamera(ndc(e), camera);
    var objs = Object.keys(groups).map(function (k) { return groups[k]; });
    var hits = raycaster.intersectObjects(objs, true);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      while (o && !o.userData.mod) o = o.parent;
      if (o) return o.userData.mod;
    }
    return null;
  }
  function modById(id) { for (var i = 0; i < mods.length; i++) if (mods[i].id === id) return mods[i]; return null; }
  function snap(m, x, y) {
    var th = 30, bx = x, by = y, dxBest = th + 1, dyBest = th + 1;
    function tx(v, target) { var d = Math.abs(v - target); if (d <= th && d < dxBest) { dxBest = d; bx = x + (target - v); } }
    function ty(v, target) { var d = Math.abs(v - target); if (d <= th && d < dyBest) { dyBest = d; by = y + (target - v); } }
    tx(x, 0);
    if (parOf(m) !== 'fundo') tx(x + m.W, room.D); else if (paredeDir > 0) tx(x + m.W, paredeDir);
    ty(y, 0);
    mods.forEach(function (o) {
      if (o.id === m.id || !sameWall(o, m)) return;
      tx(x, o.x + o.W); tx(x + m.W, o.x); tx(x, o.x); tx(x + m.W, o.x + o.W);
      ty(y, o.y + o.H); ty(y + m.H, o.y); ty(y, o.y); ty(y + m.H, o.y + o.H);
    });
    return { x: Math.max(0, Math.round(bx)), y: Math.max(0, Math.round(by)) };
  }
  /* impede que o módulo atravesse outro: anda um eixo por vez e para encostado no que estiver na frente */
  function collide(m, nx, ny, ox, oy) {
    var others = mods.filter(function (o) { return o.id !== m.id && sameWall(o, m); }), E = 0.5;
    var x = nx, y = oy;
    function yHit(o, yy) { return o.y < yy + m.H - E && o.y + o.H > yy + E; }
    function xHit(o, xx) { return o.x < xx + m.W - E && o.x + o.W > xx + E; }
    if (nx > ox) others.forEach(function (o) { if (yHit(o, y) && o.x >= ox + m.W - E && o.x - m.W < x) x = o.x - m.W; });
    else if (nx < ox) others.forEach(function (o) { if (yHit(o, y) && o.x + o.W <= ox + E && o.x + o.W > x) x = o.x + o.W; });
    y = ny;
    if (ny > oy) others.forEach(function (o) { if (xHit(o, x) && o.y >= oy + m.H - E && o.y - m.H < y) y = o.y - m.H; });
    else if (ny < oy) others.forEach(function (o) { if (xHit(o, x) && o.y + o.H <= oy + E && o.y + o.H > y) y = o.y + o.H; });
    return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
  }
  function planeHit(e, m, info) {
    raycaster.setFromCamera(ndc(e), camera);
    var zf = (MC.prof(m) + info.backExtra) * S, par = parOf(m), out = new THREE.Vector3(), pl;
    if (par === 'fundo') pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -zf);
    else if (par === 'esq') pl = new THREE.Plane(new THREE.Vector3(1, 0, 0), -zf);
    else pl = new THREE.Plane(new THREE.Vector3(-1, 0, 0), room.W * S - zf);
    if (!raycaster.ray.intersectPlane(pl, out)) return null;
    return { u: par === 'fundo' ? out.x : out.z, y: out.y };
  }
  function dist2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  function panBy(dx, dy) {
    var h = el.clientHeight || 400, k = 2 * cam.dist * Math.tan(17 * Math.PI / 180) / h;
    var r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    userCam = true;
    cam.tx += (-r.x * dx + u.x * dy) * k; cam.ty += (-r.y * dx + u.y * dy) * k; cam.tz += (-r.z * dx + u.z * dy) * k;
  }
  function mid(ids) { return { x: (ptrs[ids[0]].x + ptrs[ids[1]].x) / 2, y: (ptrs[ids[0]].y + ptrs[ids[1]].y) / 2 }; }
  function down(e) {
    if (e.target && e.target.closest && e.target.closest('.sbtns')) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    var ids = Object.keys(ptrs);
    if (ids.length === 2) {
      gesture = { type: 'pinch', d0: dist2(ptrs[ids[0]], ptrs[ids[1]]), dist0: cam.dist, mid: mid(ids) };
      return;
    }
    if (ids.length > 2) return;
    var hit = pick(e), mouse = e.pointerType === 'mouse';
    if (mouse && (e.button === 1 || e.button === 2 || e.shiftKey)) { gesture = { type: 'orbit', hit: null, noSel: true }; e.preventDefault(); return; }
    if (moveOn && hit && hit === selId && !(modById(hit) || {}).lock) {
      var m = modById(hit), info = infos[hit], p0 = planeHit(e, m, info);
      if (p0) { gesture = { type: 'move', id: hit, p0: p0, x0: m.x, y0: m.y, last: null }; return; }
    }
    gesture = { type: (mouse || panMode) ? 'pan' : 'orbit', hit: hit };
  }
  function move(e) {
    var p = ptrs[e.pointerId]; if (!p) return;
    if (e.pointerType === 'mouse' && e.buttons === 3 && selId && !chord && roomGroup) {
      // botão esquerdo segurado + botão direito: troca a parede de referência do módulo selecionado
      chord = true; raycaster.setFromCamera(ndc(e), camera);
      var wm2 = Object.keys(wallMeshes).map(function (k) { return wallMeshes[k].mesh; }), wh = raycaster.intersectObjects(wm2, false);
      if (wh.length && cb.wall) { gesture = { type: 'none' }; cb.wall(selId, wh[0].object.userData.wall); }
      return;
    }
    if (e.buttons === 0 || e.buttons === 1) chord = false;
    if (chord && gesture && gesture.type === 'none') return;
    var ddx = e.clientX - p.x, ddy = e.clientY - p.y;
    if (Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) > 6) p.moved = true;
    p.x = e.clientX; p.y = e.clientY;
    if (!gesture) return;
    if (gesture.type === 'pinch') {
      var ids = Object.keys(ptrs); if (ids.length < 2) return;
      var d = dist2(ptrs[ids[0]], ptrs[ids[1]]);
      var mm = mid(ids); if (gesture.mid) panBy(mm.x - gesture.mid.x, mm.y - gesture.mid.y); gesture.mid = mm;
      if (gesture.d0 > 0) { userCam = true; cam.dist = Math.max(3, Math.min(80, gesture.dist0 * gesture.d0 / Math.max(d, 1))); }
    } else if (gesture.type === 'move') {
      var m = modById(gesture.id), info = infos[gesture.id], p1 = planeHit(e, m, info);
      if (!p1) return;
      var nx = gesture.x0 + (p1.u - gesture.p0.u) / S, ny = gesture.y0 + (p1.y - gesture.p0.y) / S;
      var fa = cb.frozen ? cb.frozen(gesture.id) : { x: false, y: false };
      if (fa.x) nx = gesture.x0; if (fa.y) ny = gesture.y0;
      var adx = Math.abs(nx - gesture.x0), ady = Math.abs(ny - gesture.y0);
      if (ady < adx * 0.3) ny = gesture.y0; else if (adx < ady * 0.3) nx = gesture.x0;
      var s = snap(m, nx, ny);
      s = collide(m, s.x, s.y, gesture.px != null ? gesture.px : gesture.x0, gesture.py != null ? gesture.py : gesture.y0);
      gesture.px = s.x; gesture.py = s.y;
      m.x = s.x; m.y = s.y; gesture.last = s;
      placeGroup(groups[m.id], m, info);
      if (cb.move) cb.move(m.id, m.x, m.y, false);
    } else if (gesture.type === 'pan') {
      if (p.moved) panBy(ddx, ddy);
    } else if (gesture.type === 'orbit' && p.moved) {
      userCam = true;
      cam.th -= ddx * 0.008; cam.ph = Math.max(0.25, Math.min(1.6, cam.ph - ddy * 0.006));
    }
  }
  function up(e) {
    var p = ptrs[e.pointerId]; delete ptrs[e.pointerId]; chord = false;
    var left = Object.keys(ptrs).length;
    if (gesture && gesture.type === 'move' && left === 0) { if (cb.move) cb.move(gesture.id, modById(gesture.id).x, modById(gesture.id).y, true); }
    else if (gesture && (gesture.type === 'orbit' || gesture.type === 'pan') && !gesture.noSel && p && !p.moved && left === 0) { if (cb.select) cb.select(gesture.hit || null); }
    if (left === 0) gesture = null;
    else if (gesture && gesture.type === 'pinch') gesture = null;
  }
  function wheel(e) { e.preventDefault(); userCam = true; cam.dist = Math.max(3, Math.min(80, cam.dist * (1 + e.deltaY * 0.001))); }

  /* ---------- foto para o PDF ---------- */
  V.snapshot = function (w, h) {
    if (!ok) return '';
    var prevDoors = doorsMode; snapAll = true; if (mods.length) { doorsMode = 'closed'; V.update(mods, infos, selId, paredeDir); }
    var save = { th: cam.th, ph: cam.ph, dist: cam.dist, tx: cam.tx, ty: cam.ty, tz: cam.tz, u: userCam };
    var cw = el.clientWidth, chh = el.clientHeight, pr = renderer.getPixelRatio();
    try {
      cam.th = 0.5; cam.ph = 1.3; fit(); cam.dist *= 1.05;
      grid.visible = false; dimSprites.forEach(function (sp) { sp.visible = true; });
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      renderer.setClearColor(0xffffff, 1);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      place(); renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/jpeg', 0.92);
    } catch (e) { return ''; }
    finally {
      grid.visible = !room; dimSprites.forEach(function (sp) { sp.visible = false; }); renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(pr);
      if (cw && chh) { renderer.setSize(cw, chh, false); camera.aspect = cw / chh; camera.updateProjectionMatrix(); }
      snapAll = false; if (mods.length) { doorsMode = prevDoors; V.update(mods, infos, selId, paredeDir); }
      cam.th = save.th; cam.ph = save.ph; cam.dist = save.dist; cam.tx = save.tx; cam.ty = save.ty; cam.tz = save.tz; userCam = save.u;
    }
  };

  V.init = function (container, callbacks) {
    el = container; cb = callbacks || {};
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    el.insertBefore(renderer.domElement, el.firstChild);
    labelLayer = el;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
    raycaster = new THREE.Raycaster();
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    var dl = new THREE.DirectionalLight(0xffffff, 0.5); dl.position.set(8, 16, 14); scene.add(dl);
    var dl2 = new THREE.DirectionalLight(0xfff0dd, 0.18); dl2.position.set(-10, 6, 6); scene.add(dl2);
    wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xd8cebc, roughness: 1 }));
    scene.add(wall);
    floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xb9ab92, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    grid = new THREE.GridHelper(30, 30, 0x8a7a64, 0xb5a78f);
    grid.material.transparent = true; grid.material.opacity = 0.25; grid.position.set(20, 0.0, 6); scene.add(grid);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('mousedown', function (e) { if (e.button === 1) e.preventDefault(); });
    el.addEventListener('auxclick', function (e) { e.preventDefault(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (window.ResizeObserver) { ro = new ResizeObserver(V.resize); ro.observe(el); }
    window.addEventListener('resize', V.resize);
    ok = true; V.resize(); requestAnimationFrame(loop);
    return true;
  };
  V.ok = function () { return ok; };
})();
