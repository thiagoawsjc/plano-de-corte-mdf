/* Modelo do móvel: presets, acabamentos, peças de cada módulo, plano de corte e orçamento.
   Todas as medidas em milímetros. */
(function () {
  var MC = window.MC = window.MC || {};
  var T = 15;            // espessura do MDF
  var FUNDO = 6;         // espessura do fundo
  MC.T = T; MC.FUNDO = FUNDO;

  /* ---------- acabamentos amadeirados ---------- */
  MC.FINISHES = [
    { id: 'carvalho', nome: 'Carvalho', cor: '#c8a06a', veio: '#a47c48', madeira: true },
    { id: 'carvalho-claro', nome: 'Carvalho claro', cor: '#dcc39b', veio: '#bb9c6c', madeira: true },
    { id: 'freijo', nome: 'Freijó', cor: '#b98a55', veio: '#946838', madeira: true },
    { id: 'cumaru', nome: 'Cumaru', cor: '#9a6a38', veio: '#764d24', madeira: true },
    { id: 'nogueira', nome: 'Nogueira', cor: '#7b5334', veio: '#5a3822', madeira: true },
    { id: 'imbuia', nome: 'Imbuia', cor: '#4f3424', veio: '#35221a', madeira: true },
    { id: 'branco', nome: 'Branco', cor: '#ecebe6', veio: '#ecebe6', madeira: false },
    { id: 'cinza', nome: 'Cinza', cor: '#8f9598', veio: '#8f9598', madeira: false },
    { id: 'grafite', nome: 'Grafite', cor: '#3b4247', veio: '#3b4247', madeira: false }
  ];
  MC.finish = function (id) {
    for (var i = 0; i < MC.FINISHES.length; i++) if (MC.FINISHES[i].id === id) return MC.FINISHES[i];
    return MC.FINISHES[0];
  };

  /* ---------- puxadores (tipos citados em lojas e guias de marcenaria) ---------- */
  MC.PUXADORES = [
    { id: 'nenhum', nome: 'Sem puxador', un: 'un', preco: 0, txt: 'Sem nenhum puxador na frente. Nada entra no orçamento.' },
    { id: 'alca', nome: 'Alça', un: 'un', preco: 22, txt: 'Barra aparafusada. Pegada firme, comum em cozinhas.' },
    { id: 'alca-longa', nome: 'Alça longa', un: 'un', preco: 55, txt: 'Barra comprida, acompanha boa parte da porta ou gaveta.' },
    { id: 'gola', nome: 'Gola (perfil)', un: 'm', preco: 38, txt: 'Perfil de alumínio na borda, sem peça saliente. Preço por metro.' },
    { id: 'cava', nome: 'Cava', un: 'un', preco: 16, txt: 'Embutido na frente, com recorte para os dedos. Visual limpo.' },
    { id: 'concha', nome: 'Concha', un: 'un', preco: 18, txt: 'Formato de concha, muito usado em gavetas.' },
    { id: 'bolinha', nome: 'Bolinha', un: 'un', preco: 9, txt: 'Botão pequeno e redondo, para portas e gavetas leves.' },
    { id: 'chanfro', nome: 'Chanfro', un: 'm', preco: 6, txt: 'Corte inclinado na própria borda da frente. Preço de usinagem por metro.' },
    { id: 'toque', nome: 'Toque (push)', un: 'un', preco: 28, txt: 'Sem puxador: aperta e solta para abrir. Mola ou amortecedor.' }
  ];
  MC.puxador = function (id) {
    for (var i = 0; i < MC.PUXADORES.length; i++) if (MC.PUXADORES[i].id === id) return MC.PUXADORES[i];
    return MC.PUXADORES[0];
  };

  /* ---------- presets de módulo ---------- */
  MC.PRESETS = {
    balcao: { nome: 'Balcão', tipo: 'balcao', W: 800, H: 850, D: 550, portas: 2, gavetas: 0, prateleiras: 1, y: 0, fundoTipo: 'sobreposto', base: 'pes', hb: 100 },
    aereo: { nome: 'Aéreo', tipo: 'aereo', W: 800, H: 700, D: 330, portas: 2, gavetas: 0, prateleiras: 1, y: 1450, fundoTipo: 'embutido', base: 'nenhum', hb: 0 },
    alto: { nome: 'Armário alto', tipo: 'alto', W: 600, H: 2100, D: 550, portas: 2, gavetas: 0, prateleiras: 4, y: 0, fundoTipo: 'embutido', base: 'pes', hb: 100 },
    guardaroupa: { nome: 'Guarda-roupa', tipo: 'guardaroupa', W: 1000, H: 2400, D: 600, portas: 2, gavetas: 3, prateleiras: 3, y: 0, fundoTipo: 'embutido', base: 'rodape', hb: 100 },
    cantoBalcao: { nome: 'Balcão de canto', tipo: 'cantoBalcao', W: 1000, W2: 1000, H: 850, D: 550, portas: 2, gavetas: 0, prateleiras: 1, y: 0, fundoTipo: 'sobreposto', base: 'pes', hb: 100 },
    cantoAereo: { nome: 'Aéreo de canto', tipo: 'cantoAereo', W: 700, W2: 700, H: 700, D: 330, portas: 2, gavetas: 0, prateleiras: 1, y: 1450, fundoTipo: 'embutido', base: 'nenhum', hb: 0 },
    gaveteiro: { nome: 'Gaveteiro', tipo: 'gaveteiro', W: 450, H: 700, D: 550, portas: 0, gavetas: 4, prateleiras: 0, y: 0, fundoTipo: 'sobreposto', base: 'pes', hb: 100 }
  };

  MC.DEFAULT_CFG = {
    chapaW: 2750, chapaH: 1850, kerf: 4,
    p15: 290, p15cor: 340, precoCor: {}, chapasManual: false, chapasQtd: {}, p6: 118, fitaRoloPreco: 95, fitaRoloM: 50, perdaFita: 10,
    dob: 12, corr: 48, pe: 6, sup: 18, kit: 35, hora: 45, margem: 35,
    fix: { confirmat: 0.35, minifix: 1.9, cavilha: 0.10, p13: 0.06, p16: 0.08, p25: 0.10, pino: 0.30, bucha: 0.80 },
    puxPreco: {},
    fixCad: {   // cadastro de parafusos e fixadores: nome, peças na caixa e preço da caixa
      confirmat: { nome: 'Parafuso de junção 7 × 50', qtd: 100, preco: 35 },
      minifix: { nome: 'Parafuso escondido (parafuso e tambor)', qtd: 50, preco: 95 },
      cavilha: { nome: 'Pino de madeira 8 × 30', qtd: 500, preco: 50 },
      p13: { nome: 'Parafuso 3,5 × 13 (dobradiças)', qtd: 500, preco: 30 },
      p16: { nome: 'Parafuso 3,5 × 16 (corrediças)', qtd: 500, preco: 40 },
      p25: { nome: 'Parafuso 3,5 × 25 (fundo)', qtd: 500, preco: 50 },
      pino: { nome: 'Pino de prateleira', qtd: 100, preco: 30 },
      bucha: { nome: 'Bucha e parafuso de parede', qtd: 50, preco: 40 }
    },
    fixUso: { confirmat: 'Junção dos painéis, parafuso à vista', minifix: 'Junção dos painéis, parafuso escondido', cavilha: 'Junção dos painéis com pino e cola', p13: 'Dobradiças', p16: 'Corrediças das gavetas', p25: 'Fixação do fundo', pino: 'Prateleiras', bucha: 'Fixação do aéreo na parede' },
    fixOff: {},
    empresa: '', validade: 7, obs: '', cortePdf: true
  };

  MC.folga = function (m) { var g = m && m.folga != null ? +m.folga : 3; return isNaN(g) ? 3 : Math.max(0, Math.min(10, g)); };
  MC.isCanto = function (m) { return m.tipo === 'cantoBalcao' || m.tipo === 'cantoAereo'; };
  MC.isAereo = function (m) { return m.tipo === 'aereo' || m.tipo === 'cantoAereo'; };
  MC.prof = function (m) { return MC.isCanto(m) ? m.W2 : m.D; };   // profundidade total ocupada na parede
  MC.novoModulo = function (tipo, n, x, id) {
    var p = MC.PRESETS[tipo];
    return {
      id: id, tipo: tipo, nome: p.nome + ' ' + n,
      W: p.W, W2: p.W2 || 0, gavLarg: 0, folga: 3, lado: 'esq', H: p.H, D: p.D, portas: p.portas, gavetas: p.gavetas, prateleiras: p.prateleiras,
      x: x, y: p.y,
      acab: 'carvalho',
      construcao: 'laterais-fora',         // ou 'base-fora'
      fixacao: 'confirmat',                // ou 'minifix', 'cavilha'
      fundo: true, fundoTipo: p.fundoTipo, // 'sobreposto' ou 'embutido'
      base: p.base, hb: p.hb,              // 'pes', 'rodape' ou 'nenhum'
      tampEsq: 'auto', tampDir: 'auto',      // 'sem', 'auto', 'chapa', 'sarrafo'
      parede: 'fundo', fechRecuo: 0, tampEsp: 'simples', tampLarg: 60, tampSobra: 0, tampOrd: [],
      fechTeto: (tipo === 'aereo' || tipo === 'cantoAereo' || tipo === 'alto' || tipo === 'guardaroupa') ? 'auto' : 'sem',   // fechamento até o teto
      lock: false,                         // posição travada (cadeado)
      tampTopo: 'auto', tampBase: 'sem',    // idem, para cima e para baixo
      puxPorta: (tipo === 'aereo' || tipo === 'cantoAereo') ? 'gola' : 'alca',
      puxGaveta: 'alca'
    };
  };

  /* ---------- tamponamento: chapa inteira se exposto, sarrafo se encosta ---------- */
  /* o que cobre o lado de um módulo: 'wall' (parede), 'full' (vizinho de mesma altura ou maior e tão fundo quanto ele) ou 'open' (algum pedaço fica à vista) */
  MC.sideCover = function (m, side, all, walls) {
    var wall = side === 'esq' ? (walls.esq && m.x <= 30) : (walls.dir > 0 && Math.abs(m.x + m.W - walls.dir) <= 30);
    if (wall) return 'wall';
    var rasa = all.some(function (o) {   // encostou em módulo mais raso: sobra parte à vista, mesmo que também encoste em outro da mesma profundidade
      if (o.id === m.id || !(o.y < m.y + m.H && o.y + o.H > m.y)) return false;
      var hit = side === 'esq' ? Math.abs(o.x + o.W - m.x) <= 20 : Math.abs(m.x + m.W - o.x) <= 20;
      return hit && MC.prof(o) < MC.prof(m) - 5;
    });
    if (rasa) return 'open';
    var full = all.some(function (o) {
      if (o.id === m.id) return false;
      var hit = side === 'esq' ? Math.abs(o.x + o.W - m.x) <= 20 : Math.abs(m.x + m.W - o.x) <= 20;
      return hit && o.y <= m.y + 5 && o.y + o.H >= m.y + m.H - 5 && MC.prof(o) >= MC.prof(m) - 5;
    });
    return full ? 'full' : 'open';
  };
  function resolveTamp(mode, m, side, all, walls) {
    if (!mode || mode === 'sem') return null;
    if (mode === 'chapa' || mode === 'sarrafo') return mode;
    var cv = MC.sideCover(m, side, all, walls);
    if (m.tipo === 'aereo') return cv === 'open' ? 'chapa' : null;   // aéreo: só tampa o lado se ele estiver à vista
    return cv === 'open' ? 'chapa' : 'sarrafo';                      // à vista (inclusive o pedaço acima de um vizinho mais baixo ou mais raso): chapa inteira
  }
  /* walls: { esq: há parede à esquerda (em x = 0), dir: posição x da parede da direita, 0 se não houver } */
  function resolveTampV(mode, m, side, all, walls) {
    if (!mode || mode === 'sem') return null;
    if (side === 'topo') return 'sarrafo';   // em cima só vai sarrafo, qualquer que seja a opção marcada
    if (mode === 'chapa' || mode === 'sarrafo') return mode;
    var xOver = function (o) { return o.x < m.x + m.W - 20 && o.x + o.W > m.x + 20; };
    var cover;
    if (side === 'topo') {
      cover = (walls.teto > 0 && Math.abs(m.y + m.H - walls.teto) <= 20) ||
        all.some(function (o) { return o.id !== m.id && xOver(o) && Math.abs(o.y - (m.y + m.H)) <= 20; });
    } else {
      cover = (m.y <= 20 && m.base === 'nenhum') ||
        all.some(function (o) { return o.id !== m.id && xOver(o) && Math.abs(o.y + o.H - m.y) <= 20; });
    }
    return cover ? 'sarrafo' : 'chapa';
  }
  /* chave de uma cota de distância (para o cadeado de cada cota) */
  MC.cotaKey = function (d) {
    if (!d) return null;
    if (d.act === 'wallR') return 'r:' + d.id;
    if (d.act === 'ceil') return 'c:' + d.id;
    if (d.act === 'size') return 's:' + d.id + ':' + d.k;
    if (d.act === 'pos') return 'p:' + d.id + ':' + d.k;
    if (d.act === 'gap') return 'g:' + [d.a, d.b].sort().join('|') + ':' + d.axis;
    return null;
  };
  MC.tampInfo = function (m, all, walls) {
    return { esq: resolveTamp(m.tampEsq, m, 'esq', all, walls), dir: resolveTamp(m.tampDir, m, 'dir', all, walls),
      topo: resolveTampV(m.tampTopo, m, 'topo', all, walls), base: resolveTampV(m.tampBase, m, 'base', all, walls) };
  };

  /* ---------- peças de um módulo ----------
     Coordenadas locais: x e z centrados no módulo, y a partir do chão do módulo. */
  /* módulo de canto em L: um braço ao longo da parede do fundo (largura W) e outro ao longo da parede lateral (comprimento W2) */
  function buildCorner(m, walls) {
    var W = m.W, P = m.W2, H = m.H, D = Math.min(m.D, Math.min(W, P) - 100), out = [], joints = [];
    var sg = m.lado === 'dir' ? -1 : 1;
    var hb0 = m.base === 'nenhum' ? 0 : Math.max(0, Math.min(m.hb || 0, H - 200));
    var hb = hb0, Hc = H - hb;
    var emb = m.fundo && m.fundoTipo === 'embutido', sob = m.fundo && m.fundoTipo !== 'embutido';
    var backExtra = sob ? FUNDO : 0;
    var zb = -P / 2, xl = -W / 2;
    function add(name, type, cw, ch, sx, sy, sz, x, y, z, handle, hs) {
      var pc = {
        nome: name, full: m.nome + ' · ' + name, type: type, mat: type === 'fundo' ? '6' : (type === 'ferragem' ? 'ferr' : '15'),
        modId: m.id, cw: Math.round(cw), ch: Math.round(ch), sx: sx, sy: sy, sz: sz, x: sg * x, y: y, z: z,
        handle: handle || null, hs: (hs || 1) * sg,
        fita: type === 'frente' ? 2 * (cw + ch) : (type === 'fundo' || type === 'ferragem' ? 0 : Math.max(cw, ch))
      };
      out.push(pc); return pc;
    }
    var yMid = hb + Hc / 2, inY0 = hb + T, inH = Hc - 2 * T;
    // laterais (por fora, do chão ao topo)
    add('Lateral da parede', 'carcaca', P, Hc, T, Hc, P, xl + T / 2, yMid, 0);
    add('Lateral do braço de fundo', 'carcaca', D, Hc, T, Hc, D, W / 2 - T / 2, yMid, zb + D / 2);
    add('Lateral da ponta', 'carcaca', D - T, Hc, D - T, Hc, T, xl + (D + T) / 2, yMid, P / 2 - T / 2);
    joints.push(P, D, D);
    // base e tampo em L (duas peças cada)
    var aW = W - 2 * T, bL = P - D - T, bW = D - T;
    ['Base', 'Tampo'].forEach(function (nm, i) {
      var y = i === 0 ? hb + T / 2 : hb + Hc - T / 2;
      add(nm + ' (braço de fundo)', 'carcaca', aW, D, aW, T, D, 0, y, zb + D / 2);
      add(nm + ' (braço lateral)', 'carcaca', bW, bL, bW, T, bL, xl + T + bW / 2, y, zb + D + bL / 2);
      joints.push(P, D, D);
    });
    // fundo
    if (m.fundo) {
      if (emb) add('Fundo (embutido)', 'fundo', W - 2 * T + 16, inH + 16, W - 2 * T, inH, FUNDO, 0, yMid, zb + 20);
      else add('Fundo (sobreposto)', 'fundo', W, Hc, W, Hc, FUNDO, 0, yMid, zb - FUNDO / 2);
    }
    // prateleiras em L
    for (var s = 0; s < m.prateleiras; s++) {
      var ys = inY0 + (s + 1) * inH / (m.prateleiras + 1), s0 = emb ? 25 : 0, sd = D - 20 - s0;
      add('Prateleira ' + (s + 1) + ' (braço de fundo)', 'prateleira', aW, sd, aW, T, sd, 0, ys, zb + s0 + sd / 2);
      add('Prateleira ' + (s + 1) + ' (braço lateral)', 'prateleira', D - T - 20, bL, D - T - 20, T, bL, xl + T + (D - T - 20) / 2, ys, zb + D - 20 + bL / 2);
    }
    // portas: uma em cada braço, nas faces voltadas para o ambiente
    var gp = MC.folga(m), dA = W - D - gp, zA = zb + D + T / 2 + 1;
    add('Porta do braço de fundo', 'frente', dA, Hc - gp, dA, Hc - gp, T, xl + D + (W - D) / 2, yMid, zA, 'porta', -1);
    var zB0 = zb + D + T + 2, dB = P - D - T - 2 - gp, xB = xl + D + T / 2 + 1;
    var pb = add('Porta do braço lateral', 'frente', dB, Hc - gp, T, Hc - gp, dB, xB, yMid, zB0 + dB / 2 + gp / 2, 'porta', 1);
    pb.face = 'x'; pb.cw = Math.round(dB); pb.ch = Math.round(Hc - gp); pb.x = sg * xB; pb.hs = sg;
    // fechamento até o teto
    var fechH = 0, vao = (walls.teto || 0) - (m.y + H);
    if (m.fechTeto === 'auto' && vao > 5) {
      fechH = Math.round(vao);
      var fa = add('Fechamento até o teto (braço de fundo)', 'fechamento', dA, fechH, dA, fechH, T, xl + D + (W - D) / 2, H + fechH / 2, zA); fa.fita = dA;
      var fb = add('Fechamento até o teto (braço lateral)', 'fechamento', dB, fechH, T, fechH, dB, xB, H + fechH / 2, zB0 + dB / 2 + 1.5); fb.fita = dB;
      fb.x = sg * xB;
    }
    // pés
    var pes = 0;
    if (m.base === 'pes' && hb0 > 0) {
      [[xl + 60, zb + 60], [W / 2 - 60, zb + 60], [W / 2 - 60, zb + D - 60], [xl + D - 60, zb + D + 40], [xl + 60, P / 2 - 60]].forEach(function (c) {
        add('Pé regulável', 'ferragem', 0, 0, 40, hb0, 40, c[0], hb0 / 2, c[1]); pes++;
      });
    } else if (m.base === 'rodape' && hb0 > 0) {
      add('Rodapé (braço de fundo)', 'carcaca', W - 2 * T, hb0, W - 2 * T, hb0, T, 0, hb0 / 2, zb + D - 60);
    }
    return { pieces: out, Wc: W, dx: 0, hb: hb0, Hc: Hc, backExtra: backExtra, tE: null, tD: null, tT: null, tB: null, fechH: fechH, joints: joints, drawerJoints: [], pes: pes };
  }
  /* parede de referência: o módulo pode ficar no fundo, na parede esquerda ou na direita.
     Para calcular as peças, os módulos da mesma parede são vistos "de frente" (coordenada x ao longo da parede, da esquerda para a direita). */
  MC.wallCtx = function (m, all, amb, walls) {
    var par = m.parede || 'fundo', same = all.filter(function (o) { return (o.parede || 'fundo') === par; });
    if (par === 'fundo' || !amb) return { m: m, all: same, walls: walls };
    var RD = amb.D, virt = function (o) { return par === 'esq' ? Object.assign({}, o, { x: RD - (o.x + o.W) }) : o; };
    return { m: virt(m), all: same.map(virt), walls: par === 'esq' ? { esq: false, dir: RD, teto: walls.teto } : { esq: true, dir: 0, teto: walls.teto } };
  };
  MC.buildPieces = function (m, all, walls) {
    if (MC.isCanto(m)) return buildCorner(m, walls);
    var W = m.W, H = m.H, D = m.D, out = [];
    var tp = MC.tampInfo(m, all, walls), tE = tp.esq, tD = tp.dir, tT = tp.topo, tB = tp.base;
    var nT = m.tampEsp === 'engrossado' ? 2 : 1, TT = nT * T, LG = Math.max(20, Math.min(m.tampLarg || 60, D - 40));   // espessura do tamponamento: simples 15, engrossado 30
    var Wc = W - (tE ? TT : 0) - (tD ? TT : 0);
    var dx = ((tE ? TT : 0) - (tD ? TT : 0)) / 2;
    var hb0 = m.base === 'nenhum' ? 0 : Math.max(0, Math.min(m.hb || 0, H - 200));
    var hb = hb0 + (tB ? TT : 0);                       // fundo do corpo (acima do pé e do tampão de baixo)
    var Hc = H - hb - (tT ? TT : 0);                                   // altura do corpo, sem pé ou rodapé
    var emb = m.fundo && m.fundoTipo === 'embutido';
    var sob = m.fundo && m.fundoTipo !== 'embutido';
    var backExtra = sob ? FUNDO : 0;
    var fechado = m.tipo === 'aereo' || m.tipo === 'alto' || m.tipo === 'guardaroupa';
    var baseFora = m.construcao === 'base-fora';
    var joints = [];

    function add(name, type, cw, ch, sx, sy, sz, x, y, z, handle, hs) {
      var pc = {
        nome: name, full: m.nome + ' · ' + name, type: type, mat: type === 'fundo' ? '6' : (type === 'ferragem' ? 'ferr' : '15'),
        modId: m.id, cw: Math.round(cw), ch: Math.round(ch), sx: sx, sy: sy, sz: sz, x: x, y: y, z: z,
        handle: handle || null, hs: hs || 1,
        fita: type === 'frente' ? 2 * (cw + ch) : (type === 'fundo' || type === 'ferragem' ? 0 : Math.max(cw, ch))
      };
      out.push(pc); return pc;
    }

    var xl = dx - Wc / 2, xr = dx + Wc / 2;
    var yTop = hb + Hc;                                // topo do corpo
    var lh = baseFora ? Hc - 2 * T : Hc;               // altura da lateral
    var ly = baseFora ? hb + T + lh / 2 : hb + Hc / 2;
    var bw = baseFora ? Wc : Wc - 2 * T;               // largura da base e do tampo
    var bx = dx;

    add('Lateral esquerda', 'carcaca', D, lh, T, lh, D, xl + T / 2, ly, 0);
    add('Lateral direita', 'carcaca', D, lh, T, lh, D, xr - T / 2, ly, 0);
    add('Base', 'carcaca', bw, D, bw, T, D, bx, hb + T / 2, 0);
    if (fechado) {
      add('Tampo', 'carcaca', bw, D, bw, T, D, bx, yTop - T / 2, 0);
      joints.push(D, D);
    } else {
      add('Travessa frontal', 'carcaca', bw, 100, bw, T, 100, bx, yTop - T / 2, D / 2 - 50);
      add('Travessa traseira', 'carcaca', bw, 100, bw, T, 100, bx, yTop - T / 2, -D / 2 + 50);
      joints.push(100, 100, 100, 100);
    }
    joints.push(D, D);                                  // base com as duas laterais

    var inY0 = hb + T, inH = Hc - 2 * T;                // vão interno
    var sD = emb ? D - 50 : D - 20, sZ = emb ? 5 : -10;

    if (m.fundo) {
      if (emb) add('Fundo (embutido)', 'fundo', Wc - 2 * T + 16, inH + 16, Wc - 2 * T, inH, FUNDO, dx, hb + Hc / 2, -D / 2 + 20);
      else add('Fundo (sobreposto)', 'fundo', Wc, Hc, Wc, Hc, FUNDO, dx, hb + Hc / 2, -D / 2 - FUNDO / 2);
    }

    var both = m.portas > 0 && m.gavetas > 0;
    var dv = dx; if (both && m.gavLarg > 0) dv = Math.max(xl + 200, Math.min(xr - 200, xr - m.gavLarg)); // divisória: gavetas à direita com a largura escolhida
    var dz1 = both ? dv : xr;                           // fim da zona das portas
    var gz0 = both ? dv : xl;                           // início da zona das gavetas
    if (both) {
      add('Divisória', 'carcaca', sD, inH, T, inH, sD, dx, hb + Hc / 2, sZ);
      joints.push(sD, sD);
    }

    var shelfZone = m.portas > 0 || m.gavetas === 0;
    if (shelfZone && m.prateleiras > 0) {
      var inL = xl + T, inR = both ? dv - T / 2 : xr - T;
      for (var s = 0; s < m.prateleiras; s++) {
        add('Prateleira ' + (s + 1), 'prateleira', inR - inL, sD, inR - inL, T, sD, (inL + inR) / 2, inY0 + (s + 1) * inH / (m.prateleiras + 1), sZ);
      }
    }

    var fz = D / 2 + T / 2 + 1;
    if (m.portas > 0) {
      var gp = MC.folga(m), zw = (dz1 - xl) / m.portas;
      for (var i = 0; i < m.portas; i++) {
        add('Porta ' + (i + 1), 'frente', zw - gp, Hc - gp, zw - gp, Hc - gp, T, xl + (i + 0.5) * zw, hb + Hc / 2, fz, 'porta', (i < m.portas / 2) ? 1 : -1);
      }
    }
    var drawers = [];
    if (m.gavetas > 0) {
      var gp2 = MC.folga(m), gzw = xr - gz0, gh = Hc / m.gavetas, cx = (gz0 + xr) / 2;
      var boxW = gzw - 2 * T - 26, bd = D - 60, bz = 20;
      var boxH = Math.max(40, Math.min(120, gh - 50));
      for (var j = 0; j < m.gavetas; j++) {
        var cy = hb + (j + 0.5) * gh, n = j + 1;
        add('Frente gaveta ' + n, 'frente', gzw - gp2, gh - gp2, gzw - gp2, gh - gp2, T, cx, cy, fz, 'gaveta', 1);
        add('Lateral gaveta ' + n + 'E', 'gaveta', bd, boxH, T, boxH, bd, cx - boxW / 2 + T / 2, cy, bz);
        add('Lateral gaveta ' + n + 'D', 'gaveta', bd, boxH, T, boxH, bd, cx + boxW / 2 - T / 2, cy, bz);
        add('Traseira gaveta ' + n, 'gaveta', boxW - 2 * T, boxH, boxW - 2 * T, boxH, T, cx, cy, bz - bd / 2 + T / 2);
        add('Frente interna gaveta ' + n, 'gaveta', boxW - 2 * T, boxH, boxW - 2 * T, boxH, T, cx, cy, bz + bd / 2 - T / 2);
        add('Fundo gaveta ' + n, 'fundo', boxW - 2 * T + 16, bd - 2 * T + 16, boxW - 2 * T, FUNDO, bd - 2 * T, cx, cy - boxH / 2 + 12, bz);
        drawers.push(boxH, boxH, boxH, boxH);
      }
    }

    // tamponamento: o tampão fica dentro da largura total do módulo.
    // Ordem dos cliques: o último a ser marcado "passa" por cima dos anteriores (vai até a ponta); os anteriores ficam mais curtos.
    // Engrossado (30 mm): a face que aparece é chapa inteira e por dentro fica oco, só com um sarrafo na frente e outro atrás.
    // Sobra: o tampão passa da frente do móvel em tampSobra mm.
    var sob2 = Math.max(0, Math.min(m.tampSobra || 0, 100));
    var ord = (m.tampOrd && m.tampOrd.length ? m.tampOrd : []).concat(['esq', 'dir', 'topo', 'base']).filter(function (s, ix, ar) { return ar.indexOf(s) === ix; });
    function later(a, b) { return ord.indexOf(a) > ord.indexOf(b); }
    var thk = { esq: tE ? TT : 0, dir: tD ? TT : 0, topo: tT ? TT : 0, base: tB ? TT : 0 };
    function tamp(mode, side) {
      if (!mode) return;
      var sn = side < 0 ? 'esq' : 'dir', nm = side < 0 ? 'esquerdo' : 'direito', xo = side * (W / 2 - T / 2);
      var upT = later(sn, 'topo') ? thk.topo : 0, upB = later(sn, 'base') ? thk.base : 0;   // este lado passa por cima do tampão de cima/baixo
      var hh = Hc + upT + upB, yc = hb + (Hc - upB + upT) / 2 + 0;   // centro vertical
      yc = (hb - upB) + hh / 2;
      var dz = D + sob2, zc = sob2 / 2;
      if (mode === 'chapa') {
        var p = add('Tamponamento ' + nm + ' (chapa inteira)', 'tampon', dz, hh, T, hh, dz, xo, yc, zc);
        p.fita = hh + dz;
        if (nT === 2) p.v = { sx: 2 * T, sy: hh, sz: dz, x: side * (W / 2 - T), y: yc, z: zc };   // no 3D: uma peça só de 30 mm
        if (nT === 2) [1, -1].forEach(function (fz) {
          var s = add('Tamponamento ' + nm + ' (sarrafo ' + (fz > 0 ? 'da frente' : 'de trás') + ', engrossado)', 'tampon', LG, hh, T, hh, LG, side * (W / 2 - T - T / 2), yc, fz > 0 ? D / 2 + sob2 - LG / 2 : -D / 2 + LG / 2);
          s.fita = fz > 0 ? hh : 0; s.hide3d = true;
        });
      } else {
        for (var k = 0; k < nT; k++) {
          var q = add('Tamponamento ' + nm + ' (sarrafo' + (nT === 2 ? ', camada ' + (k + 1) : '') + ')', 'tampon', LG, hh, T, hh, LG, side * (W / 2 - T / 2 - k * T), yc, D / 2 + sob2 - LG / 2);
          q.fita = k === 0 ? 2 * hh : 0;
          if (nT === 2) { if (k === 0) q.v = { sx: 2 * T, sy: hh, sz: LG, x: side * (W / 2 - T), y: yc, z: D / 2 + sob2 - LG / 2 }; else q.hide3d = true; }
        }
      }
    }
    tamp(tE, -1); tamp(tD, 1);
    function tampH(mode, topo) {
      if (!mode) return;
      var sn = topo ? 'topo' : 'base', nm = topo ? 'superior' : 'inferior';
      var yo = topo ? H - T / 2 : hb0 + T / 2, yi = topo ? H - T - T / 2 : hb0 + T + T / 2;
      var cl = later(sn, 'esq') ? 0 : thk.esq, cr = later(sn, 'dir') ? 0 : thk.dir;   // lateral mais nova passa por cima: o tampão horizontal fica entre elas
      var ww = W - cl - cr, xc = (cl - cr) / 2;
      var dz = D + sob2, zc = sob2 / 2;
      if (mode === 'chapa') {
        var p = add('Tamponamento ' + nm + ' (chapa inteira)', 'tampon', ww, dz, ww, T, dz, xc, yo, zc);
        p.fita = ww;
        if (nT === 2) p.v = { sx: ww, sy: 2 * T, sz: dz, x: xc, y: topo ? H - T : hb0 + T, z: zc };
        if (nT === 2) [1, -1].forEach(function (fz) {
          var s = add('Tamponamento ' + nm + ' (sarrafo ' + (fz > 0 ? 'da frente' : 'de trás') + ', engrossado)', 'tampon', ww, LG, ww, T, LG, xc, yi, fz > 0 ? D / 2 + sob2 - LG / 2 : -D / 2 + LG / 2);
          s.fita = fz > 0 ? ww : 0; s.hide3d = true;
        });
      } else {
        for (var k = 0; k < nT; k++) {
          var q = add('Tamponamento ' + nm + ' (sarrafo' + (nT === 2 ? ', camada ' + (k + 1) : '') + ')', 'tampon', ww, LG, ww, T, LG, xc, topo ? H - T / 2 - k * T : hb0 + T / 2 + k * T, D / 2 + sob2 - LG / 2);
          q.fita = k === 0 ? ww : 0;
          if (nT === 2) { if (k === 0) q.v = { sx: ww, sy: 2 * T, sz: LG, x: xc, y: topo ? H - T : hb0 + T, z: D / 2 + sob2 - LG / 2 }; else q.hide3d = true; }
        }
      }
    }
    tampH(tT, true); tampH(tB, false);
    // aéreo: o tamponamento de cima leva sarrafos também nas laterais que ficam à vista (a que encosta em parede ou módulo não leva)
    if (m.tipo === 'aereo' && tT) {
      var yt = H - T / 2;
      [['esq', -1, 'esquerdo'], ['dir', 1, 'direito']].forEach(function (sd) {
        if (MC.sideCover(m, sd[0], all, walls) !== 'open') return;
        var ln = D + sob2 - LG;
        if (ln > 20) { var sq = add('Tamponamento superior (sarrafo lateral ' + sd[2] + ')', 'tampon', LG, ln, LG, T, ln, sd[1] * (W / 2 - LG / 2), yt, (sob2 - LG) / 2); sq.fita = ln; }
      });
    }
    // fechamento até o teto: faixa da altura do vão, colada no teto, na frente do módulo
    var fechH = 0, vao = (walls.teto || 0) - (m.y + H);
    if (m.fechTeto === 'auto' && vao > 5) {
      fechH = Math.round(vao);
      var rc = Math.max(0, Math.min(m.fechRecuo || 0, D - 100));        // recuo do roda-teto, da frente do móvel para trás
      var fp = add('Fechamento até o teto', 'fechamento', W, fechH, W, fechH, T, 0, H + fechH / 2, D / 2 - rc - T / 2);
      fp.fita = W;
      // laterais do fechamento: contornam o conjunto (lado exposto: até a parede; vizinho de outra profundidade: degrau)
      var ceil = walls.teto || 0, topA = m.y + H, rcOf = function (o) { return Math.max(0, Math.min(o.fechRecuo || 0, MC.prof(o) - 100)); };
      ['esq', 'dir'].forEach(function (sd) {
        var wall = sd === 'esq' ? (walls.esq && m.x <= 30) : (walls.dir > 0 && Math.abs(m.x + m.W - walls.dir) <= 30);
        if (wall) return;
        var nb = null;
        all.forEach(function (o) {
          if (o.id === m.id || nb) return;
          if (!(o.y < m.y + m.H && o.y + o.H > m.y)) return;
          if (sd === 'esq' ? Math.abs(o.x + o.W - m.x) <= 20 : Math.abs(m.x + m.W - o.x) <= 20) nb = o;
        });
        var len, zc, hh;
        var xs = (sd === 'esq' ? -1 : 1) * (W / 2 - T / 2);
        if (!nb || !(nb.fechTeto === 'auto' && ceil - (nb.y + nb.H) > 5)) {
          hh = ceil - Math.max(topA, nb ? nb.y + nb.H : 0);                      // lado exposto, vai até a parede
          len = D - rc - T; zc = -(rc + T) / 2;
        } else {
          var Dn = MC.prof(nb), rn = rcOf(nb);
          if (Dn >= D - 5) return;                                              // o vizinho mais fundo faz o degrau
          hh = ceil - Math.max(topA, nb.y + nb.H);
          return;
        }
        if (hh > 5 && len > 5) {
          var rt = add('Fechamento até o teto (lateral ' + (sd === 'esq' ? 'esquerda' : 'direita') + ')', 'fechamento', len, hh, T, hh, len, xs, ceil - m.y - hh / 2, zc);
          rt.fita = len;
        }
      });
      // degrau: este módulo é mais fundo que o vizinho que também tem fechamento
      ['esq', 'dir'].forEach(function (sd) {
        var wall = sd === 'esq' ? (walls.esq && m.x <= 30) : (walls.dir > 0 && Math.abs(m.x + m.W - walls.dir) <= 30);
        if (wall) return;
        var nb = null;
        all.forEach(function (o) {
          if (o.id === m.id || nb) return;
          if (!(o.y < m.y + m.H && o.y + o.H > m.y)) return;
          if (sd === 'esq' ? Math.abs(o.x + o.W - m.x) <= 20 : Math.abs(m.x + m.W - o.x) <= 20) nb = o;
        });
        if (!nb || !(nb.fechTeto === 'auto' && ceil - (nb.y + nb.H) > 5)) return;
        var Dn = MC.prof(nb), rn = rcOf(nb);
        if (D <= Dn + 5) return;
        var z0 = (Dn - rn), z1 = D - rc - T, len2 = z1 - z0;
        var hh2 = ceil - Math.max(topA, nb.y + nb.H);
        if (hh2 > 5 && len2 > 5) {
          var rs = add('Fechamento até o teto (degrau ' + (sd === 'esq' ? 'esquerdo' : 'direito') + ')', 'fechamento', len2, hh2, T, hh2, len2, (sd === 'esq' ? -1 : 1) * (W / 2 - T / 2), ceil - m.y - hh2 / 2, (z0 + z1) / 2 - D / 2);
          rs.fita = len2;
        }
      });
    }

    // pés ou rodapé
    var pes = 0;
    if (m.base === 'rodape' && hb0 > 0) {
      add('Rodapé', 'carcaca', Wc, hb0, Wc, hb0, T, dx, hb0 / 2, D / 2 - 60);
    } else if (m.base === 'pes' && hb0 > 0) {
      var px = Wc / 2 - 60, pz = D / 2 - 60;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
        add('Pé regulável', 'ferragem', 0, 0, 40, hb0, 40, dx + c[0] * px, hb0 / 2, c[1] * pz);
      });
      pes = 4;
    }

    var anyDrawerJoints = drawers;
    return { pieces: out, Wc: Wc, dx: dx, hb: hb0, Hc: Hc, backExtra: backExtra, tE: tE, tD: tD, tT: tT, tB: tB, fechH: fechH, joints: joints, drawerJoints: anyDrawerJoints, pes: pes };
  };

  /* ---------- plano de corte: prateleiras de corte com giro de 90° ---------- */
  MC.packCuts = function (list, SW, SH, kerf) {
    var res = { sheets: [], util: 0, usedArea: 0, over: [] };
    if (!list.length) return res;
    var items = list.map(function (pc) {
      return { pc: pc, name: pc.full, mi: pc.mi, w: Math.max(pc.cw, pc.ch), h: Math.min(pc.cw, pc.ch) };
    }).sort(function (a, b) { return b.h - a.h || b.w - a.w; });
    var sheets = res.sheets;
    function tryPlace(sh, w, h) {
      var r, row;
      for (r = 0; r < sh.rows.length; r++) {
        row = sh.rows[r];
        if (h <= row.h && row.x + w <= SW) { var pos = { x: row.x, y: row.y }; row.x += w + kerf; return pos; }
      }
      if (sh.usedH + h <= SH && w <= SW) {
        row = { y: sh.usedH, h: h, x: w + kerf }; sh.rows.push(row); sh.usedH += h + kerf; return { x: 0, y: row.y };
      }
      return null;
    }
    items.forEach(function (it) {
      var opts = [[it.w, it.h], [it.h, it.w]], done = false, si, o, pos, sh;
      for (si = 0; si < sheets.length && !done; si++) {
        for (o = 0; o < 2 && !done; o++) {
          pos = tryPlace(sheets[si], opts[o][0], opts[o][1]);
          if (pos) { sheets[si].items.push({ name: it.name, w: opts[o][0], h: opts[o][1], x: pos.x, y: pos.y, mi: it.mi }); done = true; }
        }
      }
      if (!done) {
        sh = { items: [], rows: [], usedH: 0 };
        for (o = 0; o < 2 && !done; o++) {
          pos = tryPlace(sh, opts[o][0], opts[o][1]);
          if (pos) { sh.items.push({ name: it.name, w: opts[o][0], h: opts[o][1], x: pos.x, y: pos.y, mi: it.mi }); done = true; }
        }
        if (done) sheets.push(sh); else res.over.push(it);
      }
    });
    res.usedArea = items.reduce(function (s, it) { return s + it.w * it.h; }, 0);
    res.util = sheets.length ? res.usedArea / (sheets.length * SW * SH) : 0;
    return res;
  };

  /* ---------- fixadores e fita: prévia por módulo ---------- */
  MC.fixacoes = function (m, info) {
    var c = { confirmat: 0, minifix: 0, cavilha: 0, p13: 0, p16: 0, p25: 0, pino: 0, bucha: 0 };
    function junta(len) {
      if (m.fixacao === 'minifix') { var n = Math.ceil(len / 250) + 1; c.minifix += n; c.cavilha += n; }
      else if (m.fixacao === 'cavilha') { c.cavilha += Math.ceil(len / 120) + 1; }
      else { c.confirmat += Math.ceil(len / 250) + 1; }
    }
    info.joints.forEach(junta);
    info.drawerJoints.forEach(junta);
    c.pino += 4 * info.pieces.filter(function (p) { return p.type === 'prateleira'; }).length;
    info.pieces.forEach(function (p) {
      if (p.type === 'frente' && p.handle === 'porta') {
        var dob = p.ch <= 900 ? 2 : p.ch <= 1500 ? 3 : p.ch <= 2000 ? 4 : 5;
        c.p13 += dob * 4;
      }
      if (p.type === 'fundo') {
        var per = 2 * (p.cw + p.ch);
        if (p.nome.indexOf('gaveta') < 0) c.p25 += Math.ceil(per / (p.nome.indexOf('sobreposto') >= 0 ? 150 : 250));
      }
    });
    c.p16 += m.gavetas * 8;
    if (MC.isAereo(m)) c.bucha += 4;
    return c;
  };
  MC.dobradicas = function (info) {
    var n = 0;
    info.pieces.forEach(function (p) { if (p.type === 'frente' && p.handle === 'porta') n += p.ch <= 900 ? 2 : p.ch <= 1500 ? 3 : p.ch <= 2000 ? 4 : 5; });
    return n;
  };

  /* ---------- orçamento ---------- */
  /* chapas de 15 mm por cor: parte interna em branco, frentes e tamponamentos na cor do acabamento */
  MC.sheetGroups = function (all, mods, cfg) {
    var acab = {}; mods.forEach(function (m) { acab[m.id] = m.acab; });
    var by = {}, order = [];
    all.filter(function (x) { return x.mat === '15'; }).forEach(function (pc) {
      var fin = MC.finish(acab[pc.modId]), ext = pc.type === 'frente' || pc.type === 'tampon' || pc.type === 'fechamento';
      var white = !ext || fin.id === 'branco', key = white ? 'branco' : 'cor:' + fin.id;
      if (!by[key]) {
        by[key] = { key: key, fin: fin.id, list: [], nome: white ? 'MDF 15 mm branco (parte interna)' : 'MDF 15 mm ' + fin.nome + ' (frentes e tamponamentos)', cor: white ? '#f2f0ea' : fin.cor };
        order.push(key);
      }
      by[key].list.push(pc);
    });
    order.sort(function (a, b) { return a === 'branco' ? -1 : b === 'branco' ? 1 : 0; });
    return order.map(function (k) {
      var g = by[k];
      g.plan = MC.packCuts(g.list, cfg.chapaW, cfg.chapaH, cfg.kerf);
      g.preco = k === 'branco' ? cfg.p15 : (cfg.precoCor && cfg.precoCor[g.fin] != null ? cfg.precoCor[g.fin] : cfg.p15cor);
      g.calc = g.plan.sheets.length;
      g.qtd = cfg.chapasManual && cfg.chapasQtd && cfg.chapasQtd[k] != null ? cfg.chapasQtd[k] : g.calc;
      return g;
    });
  };
  MC.calcBudget = function (p, D) {
    var cfg = p.cfg, cad = cfg.fixCad, off = cfg.fixOff || {};
    var fitaUn = cfg.fitaRoloM > 0 ? cfg.fitaRoloPreco / cfg.fitaRoloM : 0;
    var rows = [], mods = p.modulos;
    var perMod = [], tot = { fita: 0, fix: { confirmat: 0, minifix: 0, cavilha: 0, p13: 0, p16: 0, p25: 0, pino: 0, bucha: 0 } };
    var dob = 0, corr = 0, pes = 0, sup = 0, hours = 0;
    var pux = {};        // id -> {un, qtd, preco}

    mods.forEach(function (m) {
      var info = D.infos[m.id], f = MC.fixacoes(m, info);
      var fita = 0;
      info.pieces.forEach(function (pc) {
        fita += pc.fita || 0;
        if (pc.type === 'frente') {
          var pid = pc.handle === 'porta' ? m.puxPorta : m.puxGaveta, pu = MC.puxador(pid);
          if (pid === 'nenhum') return;
          var o = pux[pid] || (pux[pid] = { id: pid, nome: pu.nome, un: pu.un, qtd: 0, preco: cfg.puxPreco[pid] != null ? cfg.puxPreco[pid] : pu.preco });
          o.qtd += pu.un === 'm' ? pc.cw / 1000 : 1;
        }
      });
      Object.keys(f).forEach(function (k) { tot.fix[k] += f[k]; });
      tot.fita += fita / 1000;
      dob += MC.dobradicas(info); corr += m.gavetas; pes += info.pes;
      if (MC.isAereo(m)) sup += 2;
      hours += 4 + 1.2 * m.gavetas + 0.7 * m.portas + 0.2 * m.prateleiras + m.W / 1000 + 1.5;
      perMod.push({ id: m.id, nome: m.nome, fita: fita / 1000, fix: f });
    });

    var fitaTotal = tot.fita * (1 + cfg.perdaFita / 100);
    D.groups.forEach(function (g) { rows.push([g.nome + ', chapa ' + cfg.chapaW + ' × ' + cfg.chapaH, g.qtd, 'chapa', g.preco]); });
    rows.push(['MDF 6 mm (fundos)', D.plan6.sheets.length, 'chapa', cfg.p6]);
    rows.push(['Fita de borda (com ' + cfg.perdaFita + '% de perda)', +fitaTotal.toFixed(1), 'm', fitaUn]);
    rows.push(['Dobradiça com amortecedor', dob, 'un', cfg.dob]);
    rows.push(['Corrediça telescópica (par)', corr, 'par', cfg.corr]);
    Object.keys(pux).forEach(function (k) {
      var o = pux[k]; rows.push(['Puxador: ' + o.nome, +o.qtd.toFixed(1), o.un, o.preco]);
    });
    rows.push(['Pé regulável', pes, 'un', cfg.pe]);
    rows.push(['Suporte de fixação de aéreo', sup, 'un', cfg.sup]);
    var names = {};
    Object.keys(cad).forEach(function (k) { names[k] = cad[k].nome || k; });
    Object.keys(names).forEach(function (k) {
      if (off[k] || !(tot.fix[k] > 0)) return;
      var un = cad[k].qtd > 0 ? cad[k].preco / cad[k].qtd : 0;
      rows.push([names[k], tot.fix[k], 'un', un]);
    });
    rows.push(['Cola, vedação e acabamentos', mods.length, 'kit', cfg.kit]);
    var mat = rows.reduce(function (s, r) { return s + r[1] * r[3]; }, 0);
    var labor = hours * cfg.hora;
    var cost = mat + labor, price = cost * (1 + cfg.margem / 100);
    return {
      rows: rows, mat: mat, hours: hours, labor: labor, cost: cost, price: price, margem: cfg.margem / 100,
      fita: { net: tot.fita, total: fitaTotal, rolos: cfg.fitaRoloM > 0 ? Math.ceil(fitaTotal / cfg.fitaRoloM) : 0, roloM: cfg.fitaRoloM, perMod: perMod },
      fix: tot.fix, fixNames: names, fixOff: off, dob: dob
    };
  };
})();
