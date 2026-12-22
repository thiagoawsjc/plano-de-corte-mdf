/* Telas do app: Clientes, Módulos (3D), Plano de corte, Orçamento e PDF. Dados guardados no aparelho. */
(function () {
  var MC = window.MC, V = MC.view;
  var KEY = 'marc3d-v1';
  var S = { clientes: [], projetos: [], sel: { c: null, p: null }, seq: 1, del: {} };
  var selMod = null, D = null, screen = 'clientes', prevImg = '';
  var BR = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var NF = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  var LIM = { W: [200, 3000], H: [150, 2700], D: [100, 800], portas: [0, 6], gavetas: [0, 8], prateleiras: [0, 10], x: [0, 20000], y: [0, 2600], hb: [0, 300], W2: [400, 3000], fechRecuo: [0, 200], tampLarg: [20, 300], tampSobra: [0, 100], gavLarg: [0, 3000], folga: [0, 10] };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  MC.toast = function (t) { toast(t); };
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  function hslCss(i) { return 'hsl(' + ((i * 47 + 20) % 360) + ',45%,70%)'; }

  /* ---------- dados ---------- */
  function ambDef() {
    return { on: false, W: 3500, D: 2800, H: 2600, esq: true, dir: true, parede: '#e6dfd2', piso: '#c9a97a', ab: [] };
  }
  function load() {
    try { var j = localStorage.getItem(KEY); if (j) { var o = JSON.parse(j); S.clientes = o.clientes || []; S.projetos = o.projetos || []; S.sel = o.sel || S.sel; S.seq = o.seq || 1; S.del = o.del || {}; } } catch (e) {}
    norm();
  }
  function norm() {
    S.del = S.del || {};
    S.projetos.forEach(function (p) {
      p.amb = Object.assign(ambDef(), p.amb || {}); p.amb.ab = p.amb.ab || [];
      if (!(p.alturaBase >= 0)) p.alturaBase = 150;
      var d = clone(MC.DEFAULT_CFG); p.cfg = Object.assign(d, p.cfg || {}); Object.keys(MC.DEFAULT_CFG.fixCad).forEach(function (k) { if (!p.cfg.fixCad[k]) p.cfg.fixCad[k] = clone(MC.DEFAULT_CFG.fixCad[k]); }); p.cfg.fixOff = p.cfg.fixOff || {};
      p.modulos = p.modulos || [];
      p.modulos.forEach(function (m) { var b = MC.novoModulo(m.tipo || 'balcao', 0, 0, m.id); Object.keys(b).forEach(function (k) { if (m[k] == null) m[k] = b[k]; }); });
    });
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (MC.cloud && MC.cloud.changed) MC.cloud.changed(); }
  function touchP() { var p = proj(); if (p) p.upd = Date.now(); }
  /* junta os dados da conta com os do aparelho: vale o item alterado por último; exclusões valem se forem mais novas */
  function merge(r) {
    r = r || {};
    var del = {}; [r.del || {}, S.del || {}].forEach(function (d) { Object.keys(d).forEach(function (k) { del[k] = Math.max(del[k] || 0, d[k]); }); });
    function both(a, b) {
      var map = {}, ord = [];
      (a || []).concat(b || []).forEach(function (x) {
        var l = map[x.id];
        if (!l) { map[x.id] = x; ord.push(x.id); } else if ((x.upd || 0) > (l.upd || 0)) map[x.id] = x;
      });
      return ord.map(function (k) { return map[k]; }).filter(function (x) { return !(del[x.id] && del[x.id] >= (x.upd || 0)); });
    }
    S.clientes = both(S.clientes, r.clientes); S.projetos = both(S.projetos, r.projetos);
    S.seq = Math.max(S.seq || 1, r.seq || 1); S.del = del;
    norm();
    if (S.sel.c && !cli(S.sel.c)) S.sel.c = null;
    if (S.sel.p && !proj()) S.sel.p = null;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    go(screen);
  }
  function proj() { for (var i = 0; i < S.projetos.length; i++) if (S.projetos[i].id === S.sel.p) return S.projetos[i]; return null; }
  function cli(id) { id = id === undefined ? S.sel.c : id; for (var i = 0; i < S.clientes.length; i++) if (S.clientes[i].id === id) return S.clientes[i]; return null; }
  function curMod() { var p = proj(); if (!p) return null; for (var i = 0; i < p.modulos.length; i++) if (p.modulos[i].id === selMod) return p.modulos[i]; return null; }

  function wallsOf(p) {
    return p.amb && p.amb.on ? { esq: !!p.amb.esq, dir: p.amb.dir ? p.amb.W : 0, teto: p.amb.H } : { esq: true, dir: p.paredeDir || 0, teto: 0 };
  }
  function derive() {
    var p = proj(); D = null; if (!p) return;
    var infos = {}, all = [], walls = wallsOf(p);
    p.modulos.forEach(function (m) { if (m.base !== 'nenhum') m.hb = p.alturaBase; });
    p.modulos.forEach(function (m, mi) {
      var cx = MC.wallCtx(m, p.modulos, p.amb.on ? p.amb : null, walls), inf = MC.buildPieces(cx.m, cx.all, cx.walls); infos[m.id] = inf;
      inf.pieces.forEach(function (pc) { pc.mi = mi; all.push(pc); });
    });
    var c = p.cfg;
    D = { infos: infos, all: all,
      groups: MC.sheetGroups(all, p.modulos, c),
      plan6: MC.packCuts(all.filter(function (x) { return x.mat === '6'; }), c.chapaW, c.chapaH, c.kerf), over: [] };
    var ns = 0, us = 0, ov = [], shs = [];
    D.groups.forEach(function (g) { ns += g.plan.sheets.length; us += g.plan.util * g.plan.sheets.length; ov = ov.concat(g.plan.over); shs = shs.concat(g.plan.sheets); });
    D.plan15 = { sheets: shs, util: ns ? us / ns : 0, over: ov };
    D.budget = MC.calcBudget(p, D);
    for (var i = 0; i < p.modulos.length; i++) for (var j = i + 1; j < p.modulos.length; j++) {
      var a = p.modulos[i], b = p.modulos[j];
      if ((a.parede || 'fundo') === (b.parede || 'fundo') && a.x < b.x + b.W && b.x < a.x + a.W && a.y < b.y + b.H && b.y < a.y + a.H) D.over.push([a, b]);
    }
    D.warn = []; D.walls = walls;
    if (p.amb.on) {
      p.modulos.forEach(function (m) {
        var lat = (m.parede || 'fundo') !== 'fundo';
        if (!lat && m.x + m.W > p.amb.W + 1) D.warn.push(m.nome + ' passa da parede da direita.');
        if (lat && m.x + m.W > p.amb.D + 1) D.warn.push(m.nome + ' passa da parede da frente do ambiente.');
        if (m.y + m.H > p.amb.H + 1) D.warn.push(m.nome + ' passa do teto.');
        if (MC.prof(m) > (lat ? p.amb.W : p.amb.D)) D.warn.push(m.nome + ' é mais fundo que o ambiente.');
        if (!lat) p.amb.ab.forEach(function (ab) {
          if (m.x < ab.x + ab.w && ab.x < m.x + m.W && m.y < ab.y + ab.h && ab.y < m.y + m.H) D.warn.push(m.nome + ' cobre ' + (ab.tipo === 'porta' ? 'a porta' : 'a janela') + '.');
        });
      });
    }
  }

  /* ---------- navegação ---------- */
  function go(s) {
    screen = s;
    $$('#nav button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-s') === s); });
    $$('.sec').forEach(function (e) { e.classList.toggle('on', e.id === 's-' + s); });
    renderCtx();
    if (s === 'clientes') renderClientes();
    if (s === 'modulos') renderModulos();
    if (s === 'corte') renderCorte();
    if (s === 'orc') renderOrc();
    if (s === 'pdf') renderPdf();
    window.scrollTo(0, 0);
  }
  function renderCtx() {
    var p = proj(), c = cli();
    $('#ctx').textContent = p ? ((c ? c.nome : 'Sem cliente') + ' · ' + p.nome) : (c ? c.nome + ' · nenhum projeto' : 'Nenhum cliente selecionado');
  }
  function needProj(id) {
    var el = $(id);
    if (proj()) return true;
    el.innerHTML = '<div class="card"><p>Escolha um projeto na tela <b>Clientes</b> ou crie um projeto rápido.</p><button class="btn" data-act="proj-quick">Criar projeto rápido</button></div>';
    return false;
  }

  /* ---------- tela Clientes ---------- */
  function renderClientes() {
    var c = cli(), ps = c ? S.projetos.filter(function (p) { return p.clienteId === c.id; }) : [];
    var lista = S.clientes.length ? S.clientes.map(function (x) {
      var n = S.projetos.filter(function (p) { return p.clienteId === x.id; }).length;
      return '<div class="item' + (c && c.id === x.id ? ' on' : '') + '" data-act="cli-sel" data-id="' + x.id + '"><div><b>' + esc(x.nome) + '</b><small>' + esc(x.tel || x.email || 'sem contato') + '</small></div><small>' + n + (n === 1 ? ' projeto' : ' projetos') + '</small></div>';
    }).join('') : '<p class="help keep">Nenhum cliente ainda. Preencha o formulário e toque em Salvar cliente.</p>';
    var projs = c ? '<div class="card"><h2>Projetos de ' + esc(c.nome) + '</h2><div class="list">' + (ps.map(function (p) {
      return '<div class="item' + (S.sel.p === p.id ? ' on' : '') + '" data-act="proj-sel" data-id="' + p.id + '"><div><b>' + esc(p.nome) + '</b><small>' + p.modulos.length + ' módulo(s)</small></div><button class="btn del sm" data-act="proj-del" data-id="' + p.id + '">Excluir</button></div>';
    }).join('') || '<p class="help keep">Este cliente ainda não tem projeto.</p>') + '</div><div class="bar"><input id="pn" type="text" placeholder="Nome do projeto (ex.: Cozinha)" style="max-width:320px"><button class="btn sm" data-act="proj-new">Criar projeto</button></div></div>' : '';
    $('#s-clientes').innerHTML = '<div class="cols"><div><div class="card"><h2>' + (c ? 'Editar cliente' : 'Novo cliente') + '</h2>' +
      '<div class="grid"><label class="f">Nome<input id="cf-nome" type="text" value="' + esc(c ? c.nome : '') + '"></label>' +
      '<label class="f">Telefone<input id="cf-tel" type="tel" inputmode="tel" value="' + esc(c ? c.tel : '') + '"></label>' +
      '<label class="f">E-mail<input id="cf-email" type="email" value="' + esc(c ? c.email : '') + '"></label></div>' +
      '<label class="f" style="margin-top:10px">Endereço da obra<input id="cf-end" type="text" value="' + esc(c ? c.end : '') + '"></label>' +
      '<label class="f" style="margin-top:10px">Observações<textarea id="cf-obs" rows="2">' + esc(c ? c.obs : '') + '</textarea></label>' +
      '<div class="bar"><button class="btn" data-act="cli-save">Salvar cliente</button>' + (c ? '<button class="btn sec" data-act="cli-new">Novo cliente</button><button class="btn del" data-act="cli-del">Excluir</button>' : '') + '</div></div>' + projs + '</div>' +
      '<div class="card"><h2>Clientes</h2><div class="list">' + lista + '</div><div class="bar"><button class="btn sec sm" data-act="proj-quick">Projeto rápido, sem cliente</button><button class="btn sec sm" data-act="backup">Salvar cópia dos dados</button></div></div></div>';
  }
  function cliSave() {
    var nome = $('#cf-nome').value.trim();
    if (!nome) { toast('Digite o nome do cliente'); return; }
    var c = cli();
    if (!c) { c = { id: uid() }; S.clientes.push(c); S.sel.c = c.id; S.sel.p = null; selMod = null; }
    c.upd = Date.now(); c.nome = nome; c.tel = $('#cf-tel').value.trim(); c.email = $('#cf-email').value.trim(); c.end = $('#cf-end').value.trim(); c.obs = $('#cf-obs').value.trim();
    save(); toast('Cliente salvo'); renderClientes(); renderCtx();
  }
  function projNew(nome, clienteId) {
    var p = { id: uid(), clienteId: clienteId, nome: nome, modulos: [], cfg: clone(MC.DEFAULT_CFG), paredeDir: 0, alturaBase: 150, num: S.seq++, criado: new Date().toISOString(), upd: Date.now(), amb: ambDef() };
    var last = S.projetos[S.projetos.length - 1]; if (last) { p.cfg.empresa = last.cfg.empresa; p.cfg.margem = last.cfg.margem; p.cfg.fixCad = clone(last.cfg.fixCad); p.cfg.fixOff = clone(last.cfg.fixOff || {}); p.cfg.fitaRoloPreco = last.cfg.fitaRoloPreco; p.cfg.fitaRoloM = last.cfg.fitaRoloM; }
    S.projetos.push(p); S.sel.p = p.id; selMod = null; save(); return p;
  }

  /* ---------- tela Módulos ---------- */
  var PRESET_ORDER = [['balcao', 'Balcão'], ['aereo', 'Aéreo'], ['alto', 'Armário alto'], ['guardaroupa', 'Guarda-roupa'], ['gaveteiro', 'Gaveteiro'], ['cantoBalcao', 'Balcão de canto'], ['cantoAereo', 'Aéreo de canto']];
  function renderModulos() {
    var p = proj();
    $('#noProj').hidden = !!p; $('#modWrap').hidden = !p;
    if (!p) { needProj('#noProj'); $('#noProj').hidden = false; return; }
    var keepT = ($('#presetSel') || {}).value;
    $('#presetBar').innerHTML = '<select id="presetSel" aria-label="Tipo de módulo">' + PRESET_ORDER.map(function (x) { return '<option value="' + x[0] + '">' + esc(x[1]) + '</option>'; }).join('') + '</select><button class="btn" id="presetAdd" data-act="preset-add" type="button">+ Adicionar</button>';
    if (keepT) $('#presetSel').value = keepT;
    derive(); refresh3D(); renderChips(); renderForm(); renderAmb(); renderPad();
    setTimeout(V.resize, 30);
  }
  function refresh3D() { var p = proj(); if (p && V.ok()) { V.setRoom(p.amb.on ? p.amb : null); V.update(p.modulos, D.infos, selMod, D.walls.dir); } }
  function renderChips() {
    var p = proj(); if (!p) return;
    var bad = {}; D.over.forEach(function (o) { bad[o[0].id] = 1; bad[o[1].id] = 1; });
    $('#modChips').innerHTML = p.modulos.map(function (m) {
      return '<button class="chip' + (m.id === selMod ? ' on' : '') + (bad[m.id] ? ' bad' : '') + '" data-act="mod-sel" data-id="' + m.id + '">' + esc(m.nome) + '</button>';
    }).join('') || '<span class="help keep">Toque em um tipo acima para adicionar o primeiro módulo.</span>';
    var w = $('#warn');
    var msgs = [];
    if (D.over.length) msgs.push('Módulos sobrepostos: ' + D.over.map(function (o) { return o[0].nome + ' e ' + o[1].nome; }).join('; ') + '. Mova um deles.');
    D.warn.forEach(function (t) { msgs.push(t); });
    w.hidden = !msgs.length; w.innerHTML = msgs.map(esc).join('<br>');
  }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function numF(k, label, m, extra) {
    return '<label class="f">' + label + '<input type="number" inputmode="numeric" step="1" min="' + LIM[k][0] + '" max="' + LIM[k][1] + '" data-k="' + k + '" value="' + (m[k] == null ? 0 : m[k]) + '"' + (extra || '') + '></label>';
  }
  function pickers(m, kind, key) {
    var cur = m[key];
    return '<div class="picks">' + MC.PUXADORES.map(function (pu) {
      return '<button class="pick' + (pu.id === cur ? ' on' : '') + '" data-act="pux" data-k="' + key + '" data-id="' + pu.id + '" aria-pressed="' + (pu.id === cur) + '">' + '<span class="pth">' + (PUX_SVG[pu.id] || '') + '</span><span class="ptx"><b>' + pu.nome + '</b><small>' + esc(pu.txt || '') + '</small></span><span class="pok">' + (pu.id === cur ? '✓' : '') + '</span></button>';
    }).join('') + '</div><p class="help">' + esc(MC.puxador(cur).txt) + '</p>';
  }
  function tampOn(m, s) { var v = s === 'esq' ? m.tampEsq : s === 'dir' ? m.tampDir : s === 'topo' ? m.tampTopo : m.tampBase; return !!v && v !== 'sem'; }
  function tampSquare(m) {
    var ord = (m.tampOrd || []).filter(function (s) { return tampOn(m, s); });
    ['esq', 'dir', 'topo', 'base'].forEach(function (s) { if (tampOn(m, s) && ord.indexOf(s) < 0) ord.push(s); });
    function bt(s, label) { var on = tampOn(m, s), n = ord.indexOf(s) + 1; return '<button type="button" class="tq tq-' + s + (on ? ' on' : '') + '" data-act="tamp-lado" data-v="' + s + '" aria-pressed="' + on + '" title="' + label + '">' + (on ? n : '') + '</button>'; }
    return '<div class="tqbox" role="group" aria-label="Lados com tamponamento">' + bt('topo', 'Em cima') + bt('esq', 'Lado esquerdo') + '<span class="tqmid">módulo</span>' + bt('dir', 'Lado direito') + bt('base', 'Embaixo') + '</div>';
  }
  function renderForm() {
    var m = curMod(), f = $('#modForm');
    if (!m) { f.innerHTML = '<h2>Módulo</h2><p class="help keep">Selecione um módulo no 3D ou nos botões acima para editar as medidas.</p>'; return; }
    f.innerHTML = '<h2>Módulo selecionado</h2>' +
      '<div class="bar"><button class="btn sec sm" data-act="sec-min" title="Minimizar tudo" aria-label="Minimizar tudo" style="min-width:44px;font-size:20px;line-height:1">−</button><button class="btn sec sm" data-act="sec-max" title="Abrir tudo" aria-label="Abrir tudo" style="min-width:44px;font-size:20px;line-height:1">+</button></div>' +
      '<label class="f">Nome<input type="text" data-k="nome" value="' + esc(m.nome) + '"></label>' +
      '<h3>Medidas em milímetros</h3><div class="grid col1">' + numF('W', 'Largura total (mm)', m) + numF('H', 'Altura total (mm)', m) + numF('D', 'Profundidade (mm)', m) + '</div>' +
      '<h3>Posição na parede</h3><div class="grid col1"><label class="f">Parede de referência (o fundo do módulo encosta nela)<select data-k="parede">' + opts([['fundo', 'Parede do fundo'], ['esq', 'Parede da esquerda'], ['dir', 'Parede da direita']], m.parede || 'fundo') + '</select></label>' + numF('x', (m.parede || 'fundo') === 'fundo' ? 'Distância da parede esquerda (mm)' : 'Distância da parede do fundo (mm)', m) + numF('y', 'Altura do chão (mm)', m) + '</div>' +
      '<label class="ck"><input type="checkbox" data-k="lock"' + (m.lock ? ' checked' : '') + '> Travar a posição (cadeado)</label><p class="help">Travado, este módulo não se move: ao mudar uma cota entre dois módulos, só o que estiver sem cadeado se mexe.</p>' +
      (MC.isCanto(m) ? '<h3>Canto</h3><div class="grid col1">' + numF('W2', 'Lado B: comprimento na parede ao lado (mm)', m) + numF('folga', 'Espaçamento entre portas (mm)', m) + '<label class="f">Lado em que o canto abre<select data-k="lado">' + opts([['esq', 'Canto na parede da esquerda'], ['dir', 'Canto na parede da direita']], m.lado) + '</select></label></div><p class="help">Largura é o comprimento do lado de frente; o Lado B vai para a frente, em L. Cada lado leva uma porta.</p><h3>Prateleiras</h3><div class="grid col1">' + numF('prateleiras', 'Prateleiras', m) + '</div>'
        : '<h3>Portas, gavetas e prateleiras</h3><div class="grid col1">' + numF('portas', 'Portas', m) + numF('gavetas', 'Gavetas', m) + numF('prateleiras', 'Prateleiras', m) + numF('folga', 'Espaçamento entre portas e frentes (mm)', m) + ((m.portas > 0 && m.gavetas > 0) ? numF('gavLarg', 'Largura das gavetas (mm), 0 = metade', m) : '') + '</div>') +
      '<label class="f">Portas deste módulo no 3D<select data-k="portasVer">' + opts([['geral', 'Seguir o botão geral (lá em cima)'], ['closed', 'Fechadas'], ['open', 'Abertas'], ['hidden', 'Ocultar portas e frentes']], m.portasVer || 'geral') + '</select></label>' +
      '<h3>Construção</h3><div class="grid">' +
      '<label class="f">Estrutura<select data-k="construcao">' + opts([['laterais-fora', 'Laterais por fora'], ['base-fora', 'Base e tampo por fora']], m.construcao) + '</select></label>' +
      '<label class="f">Fixação<select data-k="fixacao">' + opts([['confirmat', 'Parafuso (aparece na lateral)'], ['minifix', 'Parafuso escondido (com tambor e pino)'], ['cavilha', 'Pino de madeira e cola']], m.fixacao) + '</select></label>' +
      '<label class="f">Base<select data-k="base">' + opts([['pes', 'Pés reguláveis'], ['rodape', 'Rodapé'], ['nenhum', 'Sem base']], m.base) + '</select></label>' +
      (m.base !== 'nenhum' ? '<div class="f">Altura do chão<b style="font:600 15px var(--font);padding:10px 0">' + proj().alturaBase + ' mm (padrão do projeto)</b></div>' : '') + '</div>' +
      '<p class="help">Laterais por fora: as laterais vão do chão ao topo e a base fica entre elas. Base e tampo por fora: a base e o tampo cobrem a largura toda e as laterais ficam entre eles.</p>' +
      '<div class="bar"><label class="ck"><input type="checkbox" data-k="fundo"' + (m.fundo ? ' checked' : '') + '> Com fundo (MDF 6 mm)</label>' +
      '<label class="f" style="min-width:200px">Tipo de fundo<select data-k="fundoTipo"' + (m.fundo ? '' : ' disabled') + '>' + opts([['sobreposto', 'Sobreposto (aplicado atrás)'], ['embutido', 'Embutido (no rasgo)']], m.fundoTipo) + '</select></label></div>' +
      '<p class="help">O fundo da gaveta é sempre embutido. Balcão costuma levar fundo sobreposto, aéreo e armário alto levam fundo embutido.</p>' +
      '<h3>Tamponamento</h3><div class="grid col1"><label class="f">Espessura do tamponamento<select data-k="tampEsp">' + opts([['simples', 'Simples (15 mm)'], ['engrossado', 'Engrossado (30 mm: chapa na face, oco por dentro, sarrafo na frente e atrás)']], m.tampEsp || 'simples') + '</select></label>' + numF('tampLarg', 'Largura do tamponamento em sarrafo e do sarrafo do engrossado (mm)', m) + '' + numF('tampSobra', 'Sobra do tamponamento para a frente do móvel (mm)', m) + '</div>' +
      tampSquare(m) +
      '<p class="help">Clique nos lados que levam tamponamento. O app decide sozinho se vai chapa inteira ou sarrafo (chapa se o lado ficar exposto, sarrafo se encostar na parede ou em outro módulo; em cima é sempre sarrafo). A ordem dos cliques manda: o último que você marcar passa por cima dos outros, indo até a ponta. Os números mostram a ordem. A sobra deixa o tamponamento passar da frente do móvel, mais ou menos até a face da porta.</p>' +
      '<h3>Fechamento até o teto</h3><label class="f">Faixa entre o módulo e o teto<select data-k="fechTeto">' + opts([['sem', 'Sem fechamento'], ['auto', 'Automático (cola no teto)']], m.fechTeto) + '</select><span class="help" id="fechT"></span></label>' +
      '<div class="grid col1">' + numF('fechRecuo', 'Recuo do roda-teto: da frente do móvel para trás (mm)', m) + '</div><p class="help">O fechamento contorna o conjunto: lateral exposta vai até a parede e, onde um módulo é mais fundo que o vizinho, ele faz o degrau.</p>' +
      '<h3>Acabamento das frentes</h3><div class="sw">' + MC.FINISHES.map(function (fi) {
        return '<button data-act="acab" data-v="' + fi.id + '" class="' + (fi.id === m.acab ? 'on' : '') + '" aria-pressed="' + (fi.id === m.acab) + '"><i style="background:linear-gradient(90deg,' + fi.cor + ',' + fi.veio + ' 50%,' + fi.cor + ')"></i>' + fi.nome + '</button>';
      }).join('') + '</div>' +
      (m.portas > 0 ? '<h3>Puxador das portas</h3>' + pickers(m, 'porta', 'puxPorta') : '') +
      (m.gavetas > 0 ? '<h3>Puxador das gavetas</h3>' + pickers(m, 'gaveta', 'puxGaveta') : '') +
      '<div class="bar"><button class="btn sec" data-act="mod-rot">Girar 90°</button></div><p class="help">' + (MC.isCanto(m) ? 'No módulo de canto, gira o canto: do lado esquerdo para o direito e vice-versa.' : 'Gira o módulo para a próxima parede do ambiente (fundo, direita, esquerda), de costas para ela.') + '</p>' +
      '<div class="bar"><button class="btn sec" data-act="mod-dup">Duplicar</button><button class="btn del" data-act="mod-del">Excluir módulo</button></div>';
    wrapSections(f);
    tampTxt();
  }
  var closed = {};
  function wrapSections(f) {
    var kids = Array.prototype.slice.call(f.children), cur = null, body = null;
    kids.forEach(function (n, i) {
      if (i === 0 && n.tagName === 'H2') {
        n.className = 'mintog'; n.setAttribute('role', 'button'); n.setAttribute('tabindex', '0');
        n.setAttribute('aria-expanded', closed.__all ? 'false' : 'true');
        n.innerHTML = '<span class="car">' + (closed.__all ? '▸' : '▾') + '</span> ' + n.textContent;
        return;
      }
      if (n.tagName === 'H3') {
        cur = document.createElement('details'); cur.className = 'mdet';
        var key = n.textContent; cur.setAttribute('data-key', key); cur.open = !closed[key];
        var sm = document.createElement('summary'); sm.textContent = key; cur.appendChild(sm);
        f.insertBefore(cur, n); f.removeChild(n); return;
      }
      if (cur) cur.appendChild(n);
    });
    f.classList.toggle('allmin', !!closed.__all);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return;
    var t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var m = curMod(); if (!m || screen !== 'modulos') return;
    e.preventDefault();
    if (window.confirm('Apagar de verdade o módulo "' + m.nome + '"?')) { var p = proj(); p.modulos = p.modulos.filter(function (x) { return x.id !== m.id; }); selMod = null; after(true); toast('Módulo apagado'); }
  });
  $('#btnDelSel').addEventListener('click', function () {
    var m = curMod(); if (!m) { toast('Selecione um módulo primeiro'); return; }
    if (window.confirm('Apagar de verdade o módulo "' + m.nome + '"?')) { var p = proj(); p.modulos = p.modulos.filter(function (x) { return x.id !== m.id; }); selMod = null; after(true); toast('Módulo apagado'); }
  });
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (d && d.classList && d.classList.contains('mdet')) closed[d.getAttribute('data-key')] = !d.open;
  }, true);
  document.addEventListener('click', function (e) {
    var sb = e.target.closest('[data-act="sec-min"],[data-act="sec-max"]'); if (!sb) return;
    var mn = sb.getAttribute('data-act') === 'sec-min';
    closed.__all = false;
    Array.prototype.forEach.call(document.querySelectorAll('#modForm details.mdet'), function (d) { closed[d.getAttribute('data-key')] = mn; d.open = !mn; });
  });
  document.addEventListener('click', function (e) {
    var h = e.target.closest('#modForm h2.mintog'); if (!h) return;
    closed.__all = !closed.__all; renderForm();
  });
  function tampTxt() {
    var m = curMod(); if (!m || !D) return; var inf = D.infos[m.id]; if (!inf) return;
    function t(v, mode) { return v === 'chapa' ? (mode === 'auto' ? 'Lado exposto: chapa inteira' : 'Chapa inteira') : v === 'sarrafo' ? (mode === 'auto' ? 'Encosta na parede ou no vizinho: sarrafo' : 'Sarrafo de 60 mm') : ''; }
    var e = $('#tampE'), d = $('#tampD'), tt = $('#tampT'), tb = $('#tampB');
    if (e) e.textContent = t(inf.tE, m.tampEsq); if (d) d.textContent = t(inf.tD, m.tampDir);
    function tv(v, mode, topo) { if (topo && v === 'sarrafo' && mode === 'auto') return 'Parte de cima: sarrafo'; return v === 'chapa' ? (mode === 'auto' ? 'Fica à vista: chapa inteira' : 'Chapa inteira') : v === 'sarrafo' ? (mode === 'auto' ? (topo ? 'Encosta no teto ou em outro módulo: sarrafo' : 'Encosta no chão ou em outro módulo: sarrafo') : 'Sarrafo de 60 mm') : ''; }
    var fh = $('#fechT'); if (fh) fh.textContent = m.fechTeto !== 'auto' ? '' : inf.fechH > 0 ? 'Faixa de ' + inf.fechH + ' mm de altura, colada no teto (cor das frentes)' : 'Sem vão até o teto. Ligue o ambiente e informe o pé-direito para calcular.';
    if (tt) tt.textContent = tv(inf.tT, m.tampTopo, true); if (tb) tb.textContent = tv(inf.tB, m.tampBase, false);
  }
  /* distâncias travadas decidem o que muda: com o teto travado, o que estiver destravado se ajusta sozinho.
     mode: 'bottom' = a distância de baixo acabou de ser editada (a altura se ajusta); 'H' = a altura foi editada (a posição se ajusta) */
  function vertLocked(p, m) {
    var CL = p.cotaLock || {};
    return typeof CL['c:' + m.id] === 'number' && (!!CL['p:' + m.id + ':y'] || p.modulos.some(function (o) { return o.id !== m.id && (o.parede || 'fundo') === (m.parede || 'fundo') && CL['g:' + [o.id, m.id].sort().join('|') + ':y'] && o.y + o.H <= m.y + 1; }));
  }
  function enforceCeil(m, mode) {
    var p = proj(); if (!p || !p.amb.on) return;
    var cd = p.cotaLock && p.cotaLock['c:' + m.id]; if (typeof cd !== 'number') return;
    var CL = p.cotaLock, ceil = p.amb.H, top = ceil - cd, E = 1;
    var bottomFixed = mode === 'bottom' || !!CL['p:' + m.id + ':y'] || p.modulos.some(function (o) {
      return o.id !== m.id && (o.parede || 'fundo') === (m.parede || 'fundo') && CL['g:' + [o.id, m.id].sort().join('|') + ':y'] && o.y + o.H <= m.y + E;
    });
    if (mode === 'H' || !bottomFixed) { m.y = Math.max(0, Math.round(top - m.H)); }
    else {
      var nh = Math.round(top - m.y), lh = LIM.H;
      if (CL['s:' + m.id + ':H'] && nh !== m.H) { toast('A altura está travada: não dá para fechar a distância do teto'); return; }
      m.H = Math.max(lh[0], Math.min(lh[1], nh));
    }
  }
  function wallLen(p, m) { return (m.parede || 'fundo') === 'fundo' ? p.amb.W : p.amb.D; }
  function leftFixed(p, m) {
    var CL = p.cotaLock || {};
    return !!CL['p:' + m.id + ':x'] || p.modulos.some(function (o) {
      return o.id !== m.id && (o.parede || 'fundo') === (m.parede || 'fundo') && CL['g:' + [o.id, m.id].sort().join('|') + ':x'] && o.x + o.W <= m.x + 1;
    });
  }
  /* mesma ideia do teto, na horizontal: distância até a parede do outro lado travada */
  function enforceRight(m, mode) {
    var p = proj(); if (!p || !p.amb.on) return;
    var rd = p.cotaLock && p.cotaLock['r:' + m.id]; if (typeof rd !== 'number') return;
    var right = wallLen(p, m) - rd;
    if (mode === 'W' || (mode !== 'left' && !leftFixed(p, m))) { m.x = Math.max(0, Math.round(right - m.W)); }
    else {
      var nw = Math.round(right - m.x);
      if ((p.cotaLock['s:' + m.id + ':W']) && nw !== m.W) { toast('A largura está travada: não dá para fechar a distância da parede'); return; }
      m.W = Math.max(LIM.W[0], Math.min(LIM.W[1], nw));
    }
  }
  function enforceAll(mode, id) {
    var p = proj(); if (!p) return;
    p.modulos.forEach(function (m) { enforceCeil(m, id === m.id && (mode === 'bottom' || mode === 'H') ? mode : null); enforceRight(m, id === m.id && (mode === 'left' || mode === 'W') ? mode : null); });
  }
  function after(rerenderForm, mode, id) {
    enforceAll(mode, id);
    touchP(); save(); derive(); refresh3D(); renderChips(); tampTxt();
    if (rerenderForm) renderForm();
  }
  function byId(id) { var p = proj(); return p ? p.modulos.filter(function (m) { return m.id === id; })[0] : null; }
  function dimEdit(def, v) {
    var p = proj(); if (!p || isNaN(v)) { refresh3D(); return; }
    var ck = MC.cotaKey(def), CL = p.cotaLock || {};
    if (ck && CL[ck]) { toast('Cota travada: toque no cadeadinho dela para destravar'); refresh3D(); return; }
    var fz = function (id, ax) { return Object.keys(CL).some(function (k) { var q = k.split(':'); if (q[0] === 'p') return q[1] === id && q[2] === ax; if (q[0] === 'g') return q[1].split('|').indexOf(id) >= 0 && q[2] === ax; return false; }); };
    v = Math.round(v);
    if (def.act === 'wallR') {
      var mr = byId(def.id); if (!mr || !p.amb.on) return;
      var rightn = wallLen(p, mr) - Math.max(0, v);
      if (leftFixed(p, mr)) {
        if ((p.cotaLock || {})['s:' + mr.id + ':W']) { toast('A largura e a distância da esquerda estão travadas: destrave uma delas'); refresh3D(); return; }
        var nw2 = Math.round(rightn - mr.x); if (nw2 < LIM.W[0] || nw2 > LIM.W[1]) { toast('Essa distância da parede não cabe nesse módulo'); refresh3D(); return; } mr.W = nw2;
      } else { var nx2 = Math.round(rightn - mr.W); if (nx2 < 0) { toast('Essa distância da parede não cabe nesse módulo'); refresh3D(); return; } mr.x = nx2; }
      after(true); return;
    }
    if (def.act === 'ceil') {
      var mc = byId(def.id); if (!mc || !p.amb.on) return;
      var topn = p.amb.H - Math.max(0, v), CLc = p.cotaLock || {}, bfix = !!CLc['p:' + mc.id + ':y'] || p.modulos.some(function (o) { return o.id !== mc.id && (o.parede || 'fundo') === (mc.parede || 'fundo') && CLc['g:' + [o.id, mc.id].sort().join('|') + ':y'] && o.y + o.H <= mc.y + 1; });
      if (bfix) { if (CLc['s:' + mc.id + ':H']) { toast('A altura e a distância de baixo estão travadas: destrave uma delas'); refresh3D(); return; } var nh2 = Math.round(topn - mc.y); if (nh2 < LIM.H[0] || nh2 > LIM.H[1]) { toast('Essa distância do teto não cabe nesse módulo'); refresh3D(); return; } mc.H = nh2; }
      else { var ny2 = Math.round(topn - mc.H); if (ny2 < 0) { toast('Essa distância do teto não cabe nesse módulo'); refresh3D(); return; } mc.y = ny2; }
      after(true); return;
    }
    if (def.act === 'size') {
      var m = byId(def.id); if (!m) return;
      if (def.k === 'H' && vertLocked(p, m)) { toast('A altura é calculada pelas distâncias travadas (chão e teto): destrave uma delas'); refresh3D(); return; }
      var l = LIM[def.k]; m[def.k] = Math.max(l[0], Math.min(l[1], v)); after(true, def.k === 'H' ? 'H' : def.k === 'W' ? 'W' : null, m.id); return;
    }
    if (def.act === 'pos') {
      var m2 = byId(def.id); if (!m2) return;
      if (m2.lock) { toast('Módulo travado: destrave o cadeado para mexer na posição'); refresh3D(); return; }
      var l2 = LIM[def.k]; m2[def.k] = Math.max(l2[0], Math.min(l2[1], v)); after(true, def.k === 'y' ? 'bottom' : def.k === 'x' ? 'left' : null, m2.id); return;
    }
    if (def.act === 'gap') {
      var a = byId(def.a), b = byId(def.b); if (!a || !b) return;
      var ax = def.axis, sz = ax === 'x' ? a.W : a.H, g = Math.max(0, v);
      if (a.lock && b.lock) { toast('Os dois módulos estão travados: destrave um deles'); refresh3D(); return; }
      var mover = b.lock ? a : b;
      if (fz(mover.id, ax)) { mover = mover === b ? a : b; if (fz(mover.id, ax) || mover.lock) { toast('As cotas desses módulos estão travadas: destrave um cadeadinho'); refresh3D(); return; } }
      var nv = mover === b ? a[ax] + sz + g : b[ax] - g - sz;
      var lm = LIM[ax];
      if (nv < lm[0] || nv > lm[1]) { toast('Essa medida não cabe: o módulo sairia do limite'); refresh3D(); return; }
      mover[ax] = Math.round(nv); after(true, ax === 'y' ? 'bottom' : 'left', mover.id); return;
    }
  }
  var PAR_NOME = { fundo: 'parede do fundo', esq: 'parede da esquerda', dir: 'parede da direita' };
  function setWall(id, par) {
    var p = proj(), m = byId(id); if (!p || !m) return;
    if ((m.parede || 'fundo') === par) { refresh3D(); return; }
    if (!p.amb.on) { toast('Ligue o ambiente (paredes) para escolher outra parede'); refresh3D(); return; }
    if ((par === 'esq' && !p.amb.esq) || (par === 'dir' && !p.amb.dir)) { toast('Essa parede não existe: ligue a ' + PAR_NOME[par] + ' no Ambiente'); refresh3D(); return; }
    if (m.lock) { toast('Módulo travado: destrave o cadeado para mudar de parede'); refresh3D(); return; }
    var d = 0;
    if (par === 'esq') p.modulos.forEach(function (o) { if ((o.parede || 'fundo') === 'fundo' && o.x <= 30 && o.id !== m.id) d = Math.max(d, MC.prof(o)); });
    if (par === 'dir') p.modulos.forEach(function (o) { if ((o.parede || 'fundo') === 'fundo' && o.x + o.W >= p.amb.W - 30 && o.id !== m.id) d = Math.max(d, MC.prof(o)); });
    m.parede = par;
    var moved = true, guard = 0;
    while (moved && guard++ < 50) {
      moved = false;
      p.modulos.forEach(function (o) {
        if (o.id === m.id || (o.parede || 'fundo') !== par) return;
        if (o.y < m.y + m.H && o.y + o.H > m.y && o.x < d + m.W && o.x + o.W > d) { d = o.x + o.W; moved = true; }
      });
    }
    m.x = Math.round(d);
    after(true); toast(m.nome + ' agora está na ' + PAR_NOME[par]);
  }
  function lockMod(id) { var m = byId(id); if (!m) return; m.lock = !m.lock; after(true); }
  function selectMod(id) { selMod = id; refresh3D(); renderChips(); renderForm(); }
  function setField(m, k, raw, isChange) {
    var el = $('#modForm [data-k="' + k + '"]');
    if (LIM[k]) {
      var CLs = (proj() || {}).cotaLock || {};
      if (k === 'H' && isChange && vertLocked(proj(), m)) { toast('A altura é calculada pelas distâncias travadas (chão e teto): destrave uma delas'); var elh = $('#modForm [data-k="H"]'); if (elh) elh.value = m.H; return; }
      if (CLs['s:' + m.id + ':' + k]) { if (isChange) { toast('Essa medida está travada pelo cadeadinho da cota'); if (el) el.value = m[k]; } return; }
      var v = parseFloat(raw);
      if (isNaN(v)) return;
      if (v < LIM[k][0] || v > LIM[k][1]) { if (!isChange) return; v = Math.max(LIM[k][0], Math.min(LIM[k][1], v)); if (el) el.value = v; }
      v = Math.round(v); m[k] = v;
      after(isChange && (k === 'portas' || k === 'gavetas'));
    } else if (k === 'parede') { setWall(m.id, raw); renderForm(); }
    else if (k === 'fundo') { m.fundo = !!raw; after(true); }
    else if (k === 'base') { m.base = raw; if (raw === 'nenhum') m.hb = 0; else if (!m.hb) m.hb = 100; after(true); }
    else { m[k] = raw; after(false); if (k === 'nome') renderChips(); }
  }

  function addModule(tipo) {
    var p = proj(); if (!p) return;
    var pre = MC.PRESETS[tipo], x = 0, n = p.modulos.filter(function (m) { return m.tipo === tipo; }).length + 1;
    p.modulos.forEach(function (m) { if (m.y < pre.y + pre.H && m.y + m.H > pre.y) x = Math.max(x, m.x + m.W); });
    var m = MC.novoModulo(tipo, n, x, uid());
    padApply(m, p.padrao || {});
    p.modulos.push(m); selMod = m.id; after(true);
  }


  /* ---------- ambiente: paredes, piso, janelas e portas ---------- */
  var ALIM = { W: [1000, 15000], D: [1000, 15000], H: [2000, 4000] };
  var FLIM = { x: [0, 15000], w: [200, 15000], h: [200, 4000], y: [0, 4000] };
  var PAREDES = [['#efece6', 'Branco'], ['#e0d3bd', 'Areia'], ['#cfd0cf', 'Cinza claro'], ['#c9d3c2', 'Verde sálvia'], ['#cddbe3', 'Azul claro']];
  var PISOS = [['#c9a97a', 'Madeira clara'], ['#7a5a3a', 'Madeira escura'], ['#aeb0b2', 'Porcelanato cinza'], ['#9a9894', 'Cimento queimado']];
  function renderAmb() {
    var p = proj(), box = $('#ambBox'); if (!p || !box) return;
    var a = p.amb;
    function nf(k, label) { return '<label class="f">' + label + '<input type="number" inputmode="numeric" step="1" min="' + ALIM[k][0] + '" max="' + ALIM[k][1] + '" data-a="' + k + '" value="' + a[k] + '"></label>'; }
    var h = '<summary>Ambiente: piso, paredes, janelas e portas</summary><div class="ambin">' +
      '<div class="grid col1"><label class="f">Altura padrão do chão, em mm (pés ou rodapé de todos os móveis)<input type="number" inputmode="numeric" step="1" min="0" max="300" data-a="alturaBase" value="' + p.alturaBase + '"></label></div>' +
      '<label class="ck"><input type="checkbox" data-a="on"' + (a.on ? ' checked' : '') + '> Mostrar o ambiente (paredes e piso)</label>';
    if (a.on) {
      h += '<div class="grid col1" style="margin-top:10px">' + nf('W', 'Largura da parede do fundo (mm)') + nf('D', 'Profundidade do ambiente (mm)') + nf('H', 'Pé-direito (mm)') + '</div>' +
        '<div class="bar"><label class="ck"><input type="checkbox" data-a="esq"' + (a.esq ? ' checked' : '') + '> Parede à esquerda</label>' +
        '<label class="ck"><input type="checkbox" data-a="dir"' + (a.dir ? ' checked' : '') + '> Parede à direita</label></div>' +
        '<div class="grid"><label class="f">Cor da parede<select data-a="parede">' + opts(PAREDES, a.parede) + '</select></label>' +
        '<label class="f">Piso<select data-a="piso">' + opts(PISOS, a.piso) + '</select></label></div>' +
        '<h3>Janelas e portas na parede do fundo</h3>';
      a.ab.forEach(function (ab, i) {
        function ff(k, label) { return '<label class="f">' + label + '<input type="number" inputmode="numeric" step="1" min="' + FLIM[k][0] + '" max="' + FLIM[k][1] + '" data-f="' + k + '" data-i="' + i + '" value="' + ab[k] + '"></label>'; }
        h += '<div class="abx"><b>' + (ab.tipo === 'porta' ? 'Porta' : 'Janela') + ' ' + (i + 1) + '</b><div class="grid col1">' + ff('x', 'Distância da parede esquerda (mm)') + ff('w', 'Largura (mm)') + ff('h', 'Altura (mm)') + ff('y', ab.tipo === 'porta' ? 'Altura do chão (mm)' : 'Peitoril: altura do chão (mm)') + '</div>' +
          '<button class="btn del sm" data-act="ab-del" data-id="' + i + '">Remover</button></div>';
      });
      h += '<div class="bar"><button class="btn sec sm" data-act="ab-add" data-t="janela">+ Janela</button><button class="btn sec sm" data-act="ab-add" data-t="porta">+ Porta</button></div>' +
        '<p class="help">Os módulos ficam encostados na parede do fundo. A parede da esquerda fica em 0 mm. O tamponamento automático usa as paredes marcadas aqui. O 3D avisa se um módulo cobrir uma janela ou porta.</p>';
    } else h += '<p class="help">Desligado, o 3D mostra só uma parede e um piso de apoio.</p>';
    box.innerHTML = h + '</div>';
  }
  /* padrão do projeto: valem para os módulos que forem adicionados e podem ser aplicados a todos de uma vez */
  var PAD_FIX = [['confirmat', 'Parafuso (aparece na lateral)'], ['minifix', 'Parafuso escondido (com tambor e pino)'], ['cavilha', 'Pino de madeira e cola']];
  function renderPad() {
    var p = proj(), box = $('#padBox'); if (!p || !box) return;
    var d = p.padrao = p.padrao || {};
    function sel(k, label, list, cur) { return '<label class="f">' + label + '<select data-pd="' + k + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; }
    var puxL = MC.PUXADORES.map(function (pu) { return [pu.id, pu.nome]; });
    var open = box.open;
    box.innerHTML = '<summary>Padrão do projeto: cor, puxador, estrutura e tamponamento</summary><div class="ambin">' +
      '<p class="help">O que você escolher aqui vale para todo módulo novo que adicionar. O botão no fim aplica nos módulos que já existem.</p>' +
      '<div class="grid col1">' +
      sel('acab', 'Acabamento das frentes (cor)', MC.FINISHES.map(function (fi) { return [fi.id, fi.nome]; }), d.acab || 'carvalho') +
      sel('puxPorta', 'Puxador das portas', [['', 'Padrão de cada tipo (aéreo com gola)']].concat(puxL), d.puxPorta || '') +
      sel('puxGaveta', 'Puxador das gavetas', [['', 'Padrão']].concat(puxL), d.puxGaveta || '') +
      sel('construcao', 'Estrutura', [['laterais-fora', 'Laterais por fora'], ['base-fora', 'Base e tampo por fora']], d.construcao || 'laterais-fora') +
      sel('fixacao', 'Fixação', PAD_FIX, d.fixacao || 'confirmat') +
      sel('tampEsp', 'Espessura do tamponamento', [['simples', 'Simples (15 mm)'], ['engrossado', 'Engrossado (30 mm)']], d.tampEsp || 'simples') +
      '<label class="f">Largura do tamponamento em sarrafo (mm)<input type="number" inputmode="numeric" min="20" max="300" data-pd="tampLarg" value="' + (d.tampLarg || 60) + '"></label>' +
      '<label class="f">Sobra do tamponamento para a frente (mm)<input type="number" inputmode="numeric" min="0" max="100" data-pd="tampSobra" value="' + (d.tampSobra || 0) + '"></label>' +
      '<label class="f">Recuo do roda-teto, da frente para trás (mm)<input type="number" inputmode="numeric" min="0" max="200" data-pd="fechRecuo" value="' + (d.fechRecuo || 0) + '"></label>' +
      '<label class="f">Espaçamento entre portas e frentes (mm)<input type="number" inputmode="numeric" min="0" max="10" data-pd="folga" value="' + (d.folga == null ? 3 : d.folga) + '"></label>' +
      '<label class="f">Largura das gavetas (mm), 0 = metade<input type="number" inputmode="numeric" min="0" max="3000" data-pd="gavLarg" value="' + (d.gavLarg || 0) + '"></label>' +
      '</div><div class="bar"><button class="btn sec sm" data-act="pad-all">Aplicar a todos os módulos que já existem</button></div></div>';
    box.open = open;
  }
  function padApply(m, d) {
    ['acab', 'puxPorta', 'puxGaveta', 'construcao', 'fixacao', 'tampEsp', 'tampLarg', 'tampSobra', 'fechRecuo', 'folga', 'gavLarg'].forEach(function (k) { if (d[k] !== undefined && d[k] !== '' && d[k] !== null) m[k] = d[k]; });
  }
  function ambAfter(re) { touchP(); save(); derive(); refresh3D(); renderChips(); tampTxt(); if (re) renderAmb(); }
  function ambSet(t, isChange) {
    var p = proj(), a = p.amb, k = t.getAttribute('data-a');
    if (k === 'alturaBase') {
      var hv = parseFloat(t.value); if (isNaN(hv)) return;
      if (hv < 0 || hv > 300) { if (!isChange) return; hv = Math.max(0, Math.min(300, hv)); t.value = hv; }
      p.alturaBase = Math.round(hv); ambAfter(false); renderForm(); return;
    }
    if (t.type === 'checkbox') { a[k] = t.checked; ambAfter(true); return; }
    if (ALIM[k]) {
      var v = parseFloat(t.value); if (isNaN(v)) return;
      if (v < ALIM[k][0] || v > ALIM[k][1]) { if (!isChange) return; v = Math.max(ALIM[k][0], Math.min(ALIM[k][1], v)); t.value = v; }
      a[k] = Math.round(v); if (k === 'H') enforceAll(null, null); ambAfter(false); return;
    }
    a[k] = t.value; ambAfter(false);
  }
  function abSet(t, isChange) {
    var p = proj(), ab = p.amb.ab[parseInt(t.getAttribute('data-i'), 10)], k = t.getAttribute('data-f');
    if (!ab || !FLIM[k]) return;
    var v = parseFloat(t.value); if (isNaN(v)) return;
    if (v < FLIM[k][0] || v > FLIM[k][1]) { if (!isChange) return; v = Math.max(FLIM[k][0], Math.min(FLIM[k][1], v)); t.value = v; }
    ab[k] = Math.round(v); ambAfter(false);
  }

  /* ---------- tela Plano de corte ---------- */
  function sheetSvg(sh, SW, SH) {
    return '<svg viewBox="0 0 ' + SW + ' ' + SH + '" role="img"><rect class="chapa" width="' + SW + '" height="' + SH + '"/>' + sh.items.map(function (it) {
      var big = it.w > 330 && it.h > 150, fs = Math.min(64, it.h * 0.3), nm = it.name.split(' · ').slice(1).join(' · ') || it.name;
      var mc = Math.max(4, Math.floor(it.w / (fs * 0.56))); if (nm.length > mc) nm = nm.slice(0, mc - 1) + '…';
      return '<rect x="' + it.x + '" y="' + it.y + '" width="' + it.w + '" height="' + it.h + '" fill="' + hslCss(it.mi || 0) + '" stroke="#2b1d14" stroke-width="5"/>' +
        (big ? '<text x="' + (it.x + it.w / 2) + '" y="' + (it.y + it.h / 2 - fs * 0.1) + '" text-anchor="middle" font-size="' + fs + '" fill="#2b1d14" font-family="IBM Plex Sans,sans-serif">' + esc(nm) + '</text><text x="' + (it.x + it.w / 2) + '" y="' + (it.y + it.h / 2 + fs) + '" text-anchor="middle" font-size="' + (fs * 0.85) + '" fill="#2b1d14" font-family="IBM Plex Mono,monospace">' + it.w + '×' + it.h + '</text>' : '');
    }).join('') + '</svg>';
  }
  function renderCorte() {
    var el = $('#s-corte'); if (!needProj('#s-corte')) return;
    derive(); var p = proj(), c = p.cfg;
    if (!p.modulos.length) { el.innerHTML = '<div class="card"><p>Adicione módulos na tela Módulos para ver o plano de corte.</p></div>'; return; }
    var h = '<div class="card"><div class="kpis"><div><span>Chapas 15 mm</span><b>' + D.plan15.sheets.length + '</b></div><div><span>Aproveitamento</span><b>' + Math.round(D.plan15.util * 100) + '%</b></div>' +
      (D.plan6.sheets.length ? '<div><span>Chapas 6 mm (fundo)</span><b>' + D.plan6.sheets.length + '</b></div>' : '') + '<div><span>Chapa</span><b>' + c.chapaW + ' × ' + c.chapaH + '</b></div></div>' +
      '<div class="chips">' + p.modulos.map(function (m, i) { return '<span class="chip"><span class="sw0" style="background:' + hslCss(i) + '"></span>' + esc(m.nome) + '</span>'; }).join('') + '</div></div>';
    D.groups.map(function (g) { return [g.nome, g.plan]; }).concat([['MDF 6 mm', D.plan6]]).forEach(function (g) {
      g[1].sheets.forEach(function (sh, i) {
        var u = sh.items.reduce(function (s, it) { return s + it.w * it.h; }, 0) / (c.chapaW * c.chapaH);
        h += '<div class="card sheetc"><div class="cap"><span>' + g[0] + ' · chapa ' + (i + 1) + '</span><span>' + Math.round(u * 100) + '% usada · ' + sh.items.length + ' peças</span></div>' + sheetSvg(sh, c.chapaW, c.chapaH) + '</div>';
      });
      if (g[1].over.length) h += '<div class="warn">Peças maiores que a chapa: ' + g[1].over.map(function (o) { return esc(o.name); }).join(', ') + '</div>';
    });
    h += '<div class="card"><h2>Lista de peças</h2><div class="tw"><table><thead><tr><th>Peça</th><th class="n">Medida (mm)</th><th class="n">MDF</th><th class="n">Fita (m)</th></tr></thead><tbody>';
    p.modulos.forEach(function (m, i) {
      h += '<tr><td colspan="4"><b><span class="sw0" style="background:' + hslCss(i) + '"></span>' + esc(m.nome) + '</b></td></tr>';
      D.infos[m.id].pieces.forEach(function (pc) {
        if (pc.mat === 'ferr') return;
        h += '<tr><td>' + esc(pc.nome) + '</td><td class="n">' + pc.cw + ' × ' + pc.ch + '</td><td class="n">' + pc.mat + ' mm</td><td class="n">' + NF.format(pc.fita / 1000) + '</td></tr>';
      });
    });
    el.innerHTML = h + '</tbody></table></div></div>';
  }

  /* ---------- tela Orçamento ---------- */
  var CFG_FIELDS = [['p15', 'Chapa MDF 15 mm branco (R$)'], ['p15cor', 'Chapa MDF 15 mm de cor, preço padrão (R$)'], ['p6', 'Chapa MDF 6 mm (R$)'], ['fitaRoloPreco', 'Fita de borda: preço do rolo (R$)'], ['fitaRoloM', 'Fita de borda: metros no rolo'], ['perdaFita', 'Perda da fita (%)'], ['dob', 'Dobradiça (R$)'], ['corr', 'Corrediça, par (R$)'], ['pe', 'Pé regulável (R$)'], ['sup', 'Suporte de aéreo (R$)'], ['kit', 'Cola e acabamentos por módulo (R$)'], ['hora', 'Hora de trabalho (R$)'], ['margem', 'Margem (%)'], ['chapaW', 'Chapa, comprimento (mm)'], ['chapaH', 'Chapa, largura (mm)'], ['kerf', 'Espessura do corte (mm)']];
  var FIX_LABEL = { confirmat: 'Parafuso de junção 7 × 50', minifix: 'Parafuso escondido (tambor)', cavilha: 'Pino de madeira 8 × 30', p13: 'Parafuso 3,5 × 13', p16: 'Parafuso 3,5 × 16', p25: 'Parafuso do fundo', pino: 'Pino de prateleira', bucha: 'Bucha e parafuso de parede' };
  function renderOrc() {
    var el = $('#s-orc'); if (!needProj('#s-orc')) return;
    derive(); var p = proj(), c = p.cfg, B = D.budget;
    if (!p.modulos.length) { el.innerHTML = '<div class="card"><p>Adicione módulos para calcular o orçamento.</p></div>'; return; }
    var rows = B.rows.map(function (r) {
      return '<tr><td>' + esc(r[0]) + '</td><td class="n">' + NF.format(r[1]) + ' ' + r[2] + '</td><td class="n">' + BR.format(r[3]) + '</td><td class="n">' + BR.format(r[1] * r[3]) + '</td></tr>';
    }).join('');
    var h = '<div class="cols"><div><div class="card"><h2>Itens do orçamento</h2><div class="tw"><table><thead><tr><th>Item</th><th class="n">Qtd</th><th class="n">Unitário</th><th class="n">Total</th></tr></thead><tbody>' + rows +
      '<tr><td>Mão de obra e instalação</td><td class="n">' + NF.format(B.hours) + ' h</td><td class="n">' + BR.format(c.hora) + '</td><td class="n">' + BR.format(B.labor) + '</td></tr>' +
      '<tr><td colspan="3"><b>Custo total</b></td><td class="n"><b>' + BR.format(B.cost) + '</b></td></tr>' +
      '<tr><td colspan="3">Margem de ' + c.margem + '%</td><td class="n">' + BR.format(B.price - B.cost) + '</td></tr></tbody></table></div>' +
      '<div class="bar"><span class="tag">Preço para o cliente</span><span class="total">' + BR.format(B.price) + '</span></div></div>' +
      '<div class="card"><h2>Chapas de 15 mm por cor</h2><p class="help">A parte interna (laterais, base, prateleiras, gavetas) usa chapa branca. Frentes e tamponamentos usam a cor do acabamento de cada módulo. Cada grupo é cortado e contado separado.</p>' +
      '<div class="tw"><table><thead><tr><th>Chapa</th><th class="n">Calculado</th><th class="n">Quantidade</th><th class="n">Preço da chapa (R$)</th></tr></thead><tbody>' + D.groups.map(function (g) {
        var pin = g.key === 'branco' ? '<input type="number" inputmode="decimal" step="0.01" min="0" data-c="p15" value="' + c.p15 + '">' : '<input type="number" inputmode="decimal" step="0.01" min="0" data-pc="' + g.fin + '" value="' + g.preco + '">';
        var qin = c.chapasManual ? '<input type="number" inputmode="numeric" step="1" min="0" data-qc="' + g.key + '" value="' + g.qtd + '">' : g.qtd;
        return '<tr><td><span class="sw0" style="background:' + g.cor + ';border:1px solid #8a7a64"></span>' + esc(g.nome) + '</td><td class="n">' + g.calc + '</td><td class="n">' + qin + '</td><td class="n">' + pin + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<label class="ck"><input type="checkbox" data-p="chapasManual"' + (c.chapasManual ? ' checked' : '') + '> Informar a quantidade de chapas manualmente</label>' +
      '<p class="help">Ligado, você digita quantas chapas comprar de cada cor, e o orçamento usa o que você digitou.</p></div>' +
      '<div class="card"><h2>Prévia da fita de borda</h2><div class="kpis"><div><span>Fita líquida</span><b>' + NF.format(B.fita.net) + ' m</b></div><div><span>Com perda de ' + c.perdaFita + '%</span><b>' + NF.format(B.fita.total) + ' m</b></div><div><span>Rolos de ' + B.fita.roloM + ' m</span><b>' + B.fita.rolos + '</b></div></div>' +
      '<div class="tw"><table><thead><tr><th>Módulo</th><th class="n">Fita (m)</th></tr></thead><tbody>' + B.fita.perMod.map(function (x) { return '<tr><td>' + esc(x.nome) + '</td><td class="n">' + NF.format(x.fita) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="help">Fita calculada nas bordas visíveis: frentes nos quatro lados, e as demais peças na borda da frente.</p></div>' +
      '<div class="card"><h2>Cadastro de parafusos e fixadores</h2><p class="help">Digite o que você compra: nome, quantas peças vêm na caixa e o preço da caixa. O app calcula o preço de cada peça e a quantidade usada. Remova o que você não usa.</p>' +
      Object.keys(c.fixCad).filter(function (k) { return !c.fixOff[k]; }).map(function (k) {
        var f = c.fixCad[k], un = f.qtd > 0 ? f.preco / f.qtd : 0;
        return '<div class="abx"><label class="f">Nome<input type="text" data-fc="' + k + '|nome" value="' + esc(f.nome) + '"></label><div class="grid">' +
          '<label class="f">Peças na caixa<input type="number" inputmode="numeric" min="1" step="1" data-fc="' + k + '|qtd" value="' + f.qtd + '"></label>' +
          '<label class="f">Preço da caixa (R$)<input type="number" inputmode="decimal" min="0" step="0.01" data-fc="' + k + '|preco" value="' + f.preco + '"></label></div>' +
          '<p class="help keep">Usado em: ' + esc(c.fixUso[k] || '') + ' · cada peça sai por ' + BR.format(un) + ' · no projeto: ' + (B.fix[k] || 0) + ' un</p>' +
          '<button class="btn del sm" data-act="fix-del" data-id="' + k + '">Remover (não uso)</button></div>';
      }).join('') +
      (Object.keys(c.fixOff).filter(function (k) { return c.fixOff[k]; }).length ? '<div class="bar"><select id="fixAddSel">' + Object.keys(c.fixOff).filter(function (k) { return c.fixOff[k]; }).map(function (k) { return '<option value="' + k + '">' + esc(c.fixCad[k].nome) + '</option>'; }).join('') + '</select><button class="btn sec sm" data-act="fix-add">Adicionar de volta</button></div>' : '') + '</div>' +
      '<div class="card"><h2>Prévia de parafusos e fixadores</h2><div class="tw"><table><thead><tr><th>Item</th><th class="n">Quantidade</th></tr></thead><tbody>' +
      Object.keys(B.fixNames).filter(function (k) { return B.fix[k] > 0 && !B.fixOff[k]; }).map(function (k) { return '<tr><td>' + esc(B.fixNames[k]) + '</td><td class="n">' + B.fix[k] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="help">Estimativa pela construção e pela fixação de cada módulo: uma fixação a cada 250 mm de junção com parafuso, e a cada 120 mm com pino de madeira. Confira antes de comprar.</p></div></div>' +
      '<div><div class="card"><h2>Preços e ajustes</h2><div class="grid">' + CFG_FIELDS.map(function (f) {
        return '<label class="f">' + f[1] + '<input type="number" inputmode="decimal" step="any" min="0" data-c="' + f[0] + '" value="' + c[f[0]] + '"></label>';
      }).join('') + '</div>' +
      '<h3>Puxadores</h3><div class="grid">' + MC.PUXADORES.filter(function (pu) { return pu.id !== 'nenhum'; }).map(function (pu) {
        var v = c.puxPreco[pu.id] != null ? c.puxPreco[pu.id] : pu.preco;
        return '<label class="f">' + pu.nome + ' (R$ por ' + (pu.un === 'm' ? 'metro' : 'unidade') + ')<input type="number" inputmode="decimal" step="any" min="0" data-cp="' + pu.id + '" value="' + v + '"></label>';
      }).join('') + '</div><p class="help">Os preços são de exemplo. Ajuste para os valores do seu fornecedor.</p></div></div></div>';
    el.innerHTML = h;
  }

  /* ---------- tela PDF ---------- */
  function renderPdf() {
    var el = $('#s-pdf'); if (!needProj('#s-pdf')) return;
    derive(); var p = proj(), c = p.cfg;
    if (!p.modulos.length) { el.innerHTML = '<div class="card"><p>Adicione módulos para gerar o PDF.</p></div>'; return; }
    el.innerHTML = '<div class="cols"><div class="card"><h2>Orçamento em PDF</h2>' +
      '<label class="f">Nome da sua marcenaria<input type="text" data-p="empresa" value="' + esc(c.empresa) + '" placeholder="Aparece no topo do PDF"></label>' +
      '<div class="grid" style="margin-top:10px"><label class="f">Validade (dias)<input type="number" inputmode="numeric" min="1" data-p="validade" value="' + c.validade + '"></label></div>' +
      '<label class="f" style="margin-top:10px">Observações<textarea rows="3" data-p="obs" placeholder="Prazo, forma de pagamento...">' + esc(c.obs) + '</textarea></label>' +
      '<label class="ck" style="margin-top:10px"><input type="checkbox" data-p="cortePdf"' + (c.cortePdf ? ' checked' : '') + '> Incluir o plano de corte no PDF</label>' +
      '<div class="bar"><button class="btn" data-act="pdf-go">Baixar PDF</button><button class="btn sec" data-act="pdf-prev">Atualizar imagem</button></div></div>' +
      '<div class="card"><h2>Imagem 3D do PDF</h2><img class="prev" id="prevImg" alt="Vista 3D do projeto"></div></div>';
    prevImg = V.ok() ? V.snapshot(1200, 800) : '';
    if (prevImg) $('#prevImg').src = prevImg; else $('#prevImg').replaceWith(document.createTextNode('Seu navegador não abriu o 3D, o PDF sai sem imagem.'));
  }
  function pdfGo() {
    var p = proj(); if (!p) return;
    derive();
    try {
      var img = V.ok() ? V.snapshot(1200, 800) : '';
      var r = MC.makePdf({ proj: p, cli: cli(p.clienteId), D: D, img: img });
      r.doc.save(r.name); toast('PDF gerado');
    } catch (e) { toast('Não consegui gerar o PDF: ' + e.message); }
  }

  /* ---------- ícones dos puxadores (desenhos) ---------- */
  var PUX_SVG = {
    alca: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><rect class="hd" x="84" y="22" width="7" height="36" rx="3"/><rect class="hd" x="78" y="25" width="7" height="3"/><rect class="hd" x="78" y="52" width="7" height="3"/></svg>',
    'alca-longa': '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><rect class="hd" x="84" y="12" width="7" height="56" rx="3"/><rect class="hd" x="78" y="16" width="7" height="3"/><rect class="hd" x="78" y="61" width="7" height="3"/></svg>',
    gola: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><path class="hd" d="M14 10a4 4 0 0 1 4-4h84a4 4 0 0 1 4 4v10H14z"/><rect fill="#6b6f73" x="14" y="20" width="92" height="3"/></svg>',
    cava: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><rect class="sl" x="84" y="22" width="10" height="36" rx="5"/><rect fill="#6b5a45" x="88" y="26" width="4" height="28" rx="2"/></svg>',
    concha: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><path class="hd" d="M60 28c14 0 24 6 24 14s-10 12-24 12-24-4-24-12 10-14 24-14z"/><path fill="#555b60" d="M60 33c9 0 16 4 16 9s-7 8-16 8-16-3-16-8 7-9 16-9z"/></svg>',
    bolinha: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><circle class="hd" cx="88" cy="40" r="9"/><circle fill="#7d848a" cx="85" cy="37" r="3"/></svg>',
    chanfro: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><polygon fill="#e6cfa6" points="14,10 18,6 102,6 106,10 98,22 22,22"/><line x1="22" y1="22" x2="98" y2="22" stroke="#7a6552" stroke-width="1.5"/></svg>',
    nenhum: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/></svg>',
    toque: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect class="pn" x="14" y="6" width="92" height="68" rx="4"/><circle cx="60" cy="40" r="11" fill="none" stroke="#2c3236" stroke-width="3"/><circle cx="60" cy="40" r="4" fill="#2c3236"/></svg>'
  };

  /* ---------- eventos ---------- */
  var armT = null;
  function arm(btn, texto, fn) {
    if (btn.classList.contains('arm')) { clearTimeout(armT); fn(); return; }
    var old = btn.textContent; btn.classList.add('arm'); btn.textContent = texto;
    armT = setTimeout(function () { btn.classList.remove('arm'); btn.textContent = old; }, 3200);
  }
  document.addEventListener('click', function (e) {
    var nb = e.target.closest('#nav button'); if (nb) { go(nb.getAttribute('data-s')); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id'), m, p;
    if (a === 'cli-sel') { S.sel.c = id; var ps = S.projetos.filter(function (x) { return x.clienteId === id; }); S.sel.p = ps.length ? ps[0].id : null; selMod = null; save(); renderClientes(); renderCtx(); }
    else if (a === 'cli-save') cliSave();
    else if (a === 'cli-new') { S.sel.c = null; S.sel.p = null; selMod = null; renderClientes(); renderCtx(); }
    else if (a === 'cli-del') arm(b, 'Toque de novo para excluir', function () {
      var t0 = Date.now(); S.del[S.sel.c] = t0;
      S.projetos.forEach(function (x) { if (x.clienteId === S.sel.c) S.del[x.id] = t0; });
      S.projetos = S.projetos.filter(function (x) { return x.clienteId !== S.sel.c; });
      S.clientes = S.clientes.filter(function (x) { return x.id !== S.sel.c; }); S.sel.c = null; S.sel.p = null; selMod = null; save(); renderClientes(); renderCtx();
    });
    else if (a === 'proj-new') {
      var nome = ($('#pn').value || '').trim() || 'Projeto ' + (S.projetos.filter(function (x) { return x.clienteId === S.sel.c; }).length + 1);
      projNew(nome, S.sel.c); toast('Projeto criado'); go('modulos');
    }
    else if (a === 'proj-quick') { projNew('Projeto rápido', S.sel.c || null); go('modulos'); }
    else if (a === 'proj-sel') { S.sel.p = id; selMod = null; save(); go('modulos'); }
    else if (a === 'proj-del') { e.stopPropagation(); arm(b, 'Confirmar', function () { S.del[id] = Date.now(); S.projetos = S.projetos.filter(function (x) { return x.id !== id; }); if (S.sel.p === id) S.sel.p = null; save(); renderClientes(); renderCtx(); }); }
    else if (a === 'preset') addModule(b.getAttribute('data-t'));
    else if (a === 'preset-add') { addModule($('#presetSel').value); $('#addPop').hidden = true; }
    else if (a === 'mod-sel') selectMod(id);
    else if (a === 'mod-dup') { m = curMod(); p = proj(); var c2 = clone(m); c2.id = uid(); c2.nome = m.nome + ' (cópia)'; c2.x = m.x + m.W; p.modulos.push(c2); selMod = c2.id; after(true); }
    else if (a === 'tamp-lado') {
      m = curMod(); if (m) {
        var sd = b.getAttribute('data-v'), key = { esq: 'tampEsq', dir: 'tampDir', topo: 'tampTopo', base: 'tampBase' }[sd], on = tampOn(m, sd);
        m[key] = on ? 'sem' : 'auto';
        m.tampOrd = (m.tampOrd || []).filter(function (s) { return s !== sd; });
        if (!on) m.tampOrd.push(sd);
        after(true);
      }
    }
    else if (a === 'mod-rot') {
      m = curMod(); p = proj();
      if (m && MC.isCanto(m)) { m.lado = m.lado === 'dir' ? 'esq' : 'dir'; after(true); }
      else if (m) {
        var ordem = ['fundo'].concat(p.amb.on && p.amb.dir ? ['dir'] : []).concat(p.amb.on && p.amb.esq ? ['esq'] : []);
        if (ordem.length < 2) toast('Para girar, ligue o ambiente e as paredes da esquerda ou da direita');
        else setWall(m.id, ordem[(ordem.indexOf(m.parede || 'fundo') + 1) % ordem.length]);
      }
    }
    else if (a === 'mod-del') arm(b, 'Toque de novo para excluir', function () { p = proj(); p.modulos = p.modulos.filter(function (x) { return x.id !== selMod; }); selMod = null; after(true); });
    else if (a === 'acab') { m = curMod(); if (m) { m.acab = b.getAttribute('data-v'); after(true); } }
    else if (a === 'pad-all') { p = proj(); p.modulos.forEach(function (mm) { padApply(mm, p.padrao || {}); }); touchP(); after(true); toast('Padrão aplicado em todos os módulos'); }
    else if (a === 'pux') { m = curMod(); if (m) { m[b.getAttribute('data-k')] = id; after(true); } }
    else if (a === 'fix-del') { p = proj(); p.cfg.fixOff[id] = true; touchP(); save(); renderOrc(); }
    else if (a === 'fix-add') { p = proj(); var sel = $('#fixAddSel'); if (sel) { delete p.cfg.fixOff[sel.value]; touchP(); save(); renderOrc(); } }
    else if (a === 'ab-add') {
      p = proj(); var tp = b.getAttribute('data-t'), am = p.amb;
      am.ab.push(tp === 'porta' ? { tipo: 'porta', x: 200, w: 800, h: 2100, y: 0 } : { tipo: 'janela', x: Math.min(1000, am.W - 1300), w: 1200, h: 1100, y: 900 });
      ambAfter(true);
    }
    else if (a === 'ab-del') { p = proj(); p.amb.ab.splice(parseInt(id, 10), 1); ambAfter(true); }
    else if (a === 'pdf-go') pdfGo();
    else if (a === 'pdf-prev') renderPdf();
    else if (a === 'backup') {
      try { var blob = new Blob([JSON.stringify(S)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'marcenaria-3d-dados.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); } catch (x) { toast('Não consegui salvar a cópia'); }
    }
    else if (a === 'btnReset') V.resetCamera();
  });
  function onField(e, isChange) {
    var t = e.target, k, m;
    if ((k = t.getAttribute('data-k')) && (m = curMod())) { setField(m, k, t.type === 'checkbox' ? t.checked : t.value, isChange); return; }
    var p = proj(); if (!p) return;
    if ((k = t.getAttribute('data-pd'))) {
      var dd = p.padrao = p.padrao || {}, pv = t.value;
      if (t.type === 'number') { var nv = parseInt(pv, 10); if (isNaN(nv)) return; var lim = k === 'tampLarg' ? [20, 300] : k === 'tampSobra' ? [0, 100] : k === 'folga' ? [0, 10] : k === 'gavLarg' ? [0, 3000] : [0, 200]; if (!isChange && (nv < lim[0] || nv > lim[1])) return; pv = Math.max(lim[0], Math.min(lim[1], nv)); if (isChange) t.value = pv; }
      dd[k] = pv; if (isChange) { touchP(); save(); } return;
    }
    if ((k = t.getAttribute('data-a'))) { ambSet(t, isChange); return; }
    if ((k = t.getAttribute('data-f'))) { abSet(t, isChange); return; }
    if ((k = t.getAttribute('data-c'))) { var v = parseFloat(t.value); if (!isNaN(v) && isChange) { p.cfg[k] = v; touchP(); save(); setTimeout(renderOrc, 0); } }
    else if ((k = t.getAttribute('data-fc'))) {
      var pr = k.split('|'), fc = p.cfg.fixCad[pr[0]];
      if (fc) { if (pr[1] === 'nome') { fc.nome = t.value; if (isChange) { touchP(); save(); setTimeout(renderOrc, 0); } } else { var v6 = parseFloat(t.value); if (!isNaN(v6) && v6 >= 0 && isChange) { fc[pr[1]] = pr[1] === 'qtd' ? Math.max(1, Math.round(v6)) : v6; touchP(); save(); setTimeout(renderOrc, 0); } } }
    }
    else if ((k = t.getAttribute('data-cf'))) { var v2 = parseFloat(t.value); if (!isNaN(v2) && isChange) { p.cfg.fix[k] = v2; touchP(); save(); setTimeout(renderOrc, 0); } }
    else if ((k = t.getAttribute('data-pc'))) { var v4 = parseFloat(t.value); if (!isNaN(v4) && isChange) { p.cfg.precoCor[k] = v4; touchP(); save(); setTimeout(renderOrc, 0); } }
    else if ((k = t.getAttribute('data-qc'))) { var v5 = parseInt(t.value, 10); if (!isNaN(v5) && v5 >= 0 && isChange) { p.cfg.chapasQtd[k] = v5; touchP(); save(); setTimeout(renderOrc, 0); } }
    else if ((k = t.getAttribute('data-cp'))) { var v3 = parseFloat(t.value); if (!isNaN(v3) && isChange) { p.cfg.puxPreco[k] = v3; touchP(); save(); setTimeout(renderOrc, 0); } }
    else if ((k = t.getAttribute('data-p'))) {
      p.cfg[k] = t.type === 'checkbox' ? t.checked : (t.type === 'number' ? (parseFloat(t.value) || 1) : t.value); touchP(); save();
      if (k === 'chapasManual') { if (t.checked) { derive(); p.cfg.chapasQtd = {}; D.groups.forEach(function (g) { p.cfg.chapasQtd[g.key] = g.calc; }); save(); } setTimeout(renderOrc, 0); }
    }
  }
  document.addEventListener('input', function (e) { onField(e, false); });
  document.addEventListener('change', function (e) {
    onField(e, true);
  });
  $('#btnReset').addEventListener('click', function () { V.resetCamera(); });
  $('#btnDims').addEventListener('click', function () {
    var on = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', on ? 'true' : 'false');
    V.setDims(on);
  });
  var DOORS = [['closed', 'Portas: fechadas'], ['open', 'Portas: abertas'], ['hidden', 'Portas e frentes: ocultas']], doorsI = 0;
  $('#btnAmb').addEventListener('click', function () { var d = $('#ambBox'); if (!d) return; $('#cfgBox').hidden = false; d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#btnDoors').addEventListener('click', function () {
    doorsI = (doorsI + 1) % DOORS.length; this.title = DOORS[doorsI][1]; this.setAttribute('aria-label', DOORS[doorsI][1]);
    var P = ['<rect x="6" y="3" width="12" height="18" rx="1.5"/><circle cx="15" cy="12" r="1"/>', '<path d="M6 3h8l4 3v15H6z"/><path d="M14 3v18" /><path d="M14 8l3-1.5" opacity=".0"/>', '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" opacity=".0"/><rect x="6" y="3" width="12" height="18" rx="1.5" stroke-dasharray="3 3"/>'];
    this.firstElementChild.innerHTML = P[doorsI]; V.setDoors(DOORS[doorsI][0]);
  });
  $('#btnPan').addEventListener('click', function () {
    var on = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', on ? 'true' : 'false');
    V.setPan(on);
  });
  $('#btnMove').addEventListener('click', function () {
    var on = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', on ? 'true' : 'false');
    V.setMove(on);
  });

  /* ---------- início ---------- */
  load();
  V.init($('#stage'), {
    select: function (id) { selectMod(id); },
    dim: dimEdit,
    lock: lockMod,
    wall: setWall,
    cotaLocked: function (k) { var p = proj(); return !!(p && p.cotaLock && p.cotaLock[k]); },
    cotaLock: function (k) { var p = proj(); if (!p) return; p.cotaLock = p.cotaLock || {}; if (p.cotaLock[k]) delete p.cotaLock[k]; else if (k.charAt(0) === 'r') { var mw = byId(k.slice(2)); p.cotaLock[k] = mw && p.amb.on ? Math.max(0, wallLen(p, mw) - mw.x - mw.W) : 0; } else if (k.charAt(0) === 'c') { var mq = byId(k.slice(2)); p.cotaLock[k] = mq && p.amb.on ? Math.max(0, p.amb.H - mq.y - mq.H) : 0; } else p.cotaLock[k] = true; touchP(); save(); refresh3D(); },
    frozen: function (id) {
      var p = proj(), r = { x: false, y: false }; if (!p || !p.cotaLock) return r;
      Object.keys(p.cotaLock).forEach(function (k) { var q = k.split(':'), ids = q[0] === 'p' ? [q[1]] : q[0] === 'g' ? q[1].split('|') : []; if (ids.indexOf(id) >= 0) r[q[2]] = true; });
      return r;
    },
    move: function (id, x, y, fin) {
      var xi = $('#modForm [data-k="x"]'), yi = $('#modForm [data-k="y"]');
      if (id === selMod) { if (xi) xi.value = x; if (yi) yi.value = y; }
      if (fin) after(false);
    }
  });
  if (S.sel.p && !proj()) S.sel.p = null;
  go(proj() ? 'modulos' : 'clientes');
  MC.cloud.init({ get: function () { return S; }, merge: merge });
})();

;(function(){
  var b=document.getElementById('btnFull'); if(!b) return;
  var el=document.documentElement, can=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!can){ b.title='Instalar na tela'; }
  function on(){ return document.fullscreenElement||document.webkitFullscreenElement; }
  b.addEventListener('click',function(){
    if(!can){ alert('No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início". Aí o app abre em tela cheia.'); return; }
    try{
      if(on()){ (document.exitFullscreen||document.webkitExitFullscreen).call(document); }
      else{
        var r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
        if(r&&r.catch) r.catch(function(){});
        try{ screen.orientation&&screen.orientation.lock&&screen.orientation.lock('any').catch(function(){}); }catch(e){}
      }
    }catch(e){}
  });
  function upd(){ if(can) b.title=on()?'Sair da tela cheia':'Tela cheia'; }
  document.addEventListener('fullscreenchange',upd); document.addEventListener('webkitfullscreenchange',upd);
})();

;(function(){
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
  var ev=null,b=document.getElementById('btnInst');
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;if(b)b.hidden=false;});
  window.addEventListener('appinstalled',function(){if(b)b.hidden=true;});
  if(b)b.addEventListener('click',function(){if(!ev)return;ev.prompt();ev.userChoice.then(function(){ev=null;b.hidden=true;});});
})();

;(function(){
  var st=document.getElementById('stage'), b=document.getElementById('btnStageFull'); if(!st||!b) return;
  var IN='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>', OUT=b.innerHTML, full=false;
  function nat(){ return document.fullscreenElement||document.webkitFullscreenElement; }
  function set(on){
    full=on; st.classList.toggle('stage-full',on); document.body.classList.toggle('noscroll',on);
    b.innerHTML=on?IN:OUT; b.setAttribute('aria-label',on?'Sair da tela inteira':'Tela inteira do 3D');
    setTimeout(function(){ try{ window.MC&&MC.View3d&&MC.View3d.resize&&MC.View3d.resize(); }catch(e){} window.dispatchEvent(new Event('resize')); },60);
  }
  b.addEventListener('click',function(){
    if(!full){ set(true); try{ var r=(st.requestFullscreen||st.webkitRequestFullscreen); if(r){ var p=r.call(st); if(p&&p.catch)p.catch(function(){}); } }catch(e){} }
    else { try{ if(nat()) (document.exitFullscreen||document.webkitExitFullscreen).call(document); }catch(e){} set(false); }
  });
  function chg(){ if(full&&!nat()&&st.dataset.nat==='1'){ st.dataset.nat=''; set(false); } else if(nat()) st.dataset.nat='1'; }
  document.addEventListener('fullscreenchange',chg); document.addEventListener('webkitfullscreenchange',chg);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&full) set(false); });
})();

;(function(){
  var ad=document.getElementById('btnAddIcon'), cf=document.getElementById('btnCfg');
  if(ad) ad.addEventListener('click',function(){ var p=document.getElementById('addPop'); p.hidden=!p.hidden; });
  if(cf) cf.addEventListener('click',function(){ var p=document.getElementById('cfgBox'); p.hidden=!p.hidden; });
})();

;(function(){ var b=document.getElementById('btnAcct'), a=document.getElementById('acct'); if(b&&a) b.addEventListener('click',function(){ a.classList.toggle('show'); }); })();

;(function(){ var b=document.getElementById('btnXray'); if(!b) return; b.addEventListener('click',function(){ var on=this.getAttribute('aria-pressed')!=='true'; this.setAttribute('aria-pressed',on?'true':'false'); MC.view.setXray(on); }); })();
