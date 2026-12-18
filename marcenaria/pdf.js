/* PDF do orçamento: capa com imagem 3D, resumo dos módulos, valor e (opcional) plano de corte. */
(function () {
  var MC = window.MC;
  var BR = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function hsl(i) {
    var h = (i * 47 + 20) % 360, s = 0.45, l = 0.78, a = s * Math.min(l, 1 - l);
    function f(n) { var k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
    return [f(0), f(8), f(4)];
  }
  function clean(s) { return String(s == null ? '' : s).replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ''); }

  MC.makePdf = function (o) {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) throw new Error('Biblioteca de PDF não carregou');
    var p = o.proj, cli = o.cli, D = o.D, cfg = p.cfg, B = D.budget;
    var doc = new J({ unit: 'mm', format: 'a4' });
    var PW = 210, M = 15, y = 0;
    var brown = [90, 58, 34], amber = [184, 116, 44], ink = [43, 29, 20], grey = [122, 101, 82];

    // faixa do topo
    doc.setFillColor(brown[0], brown[1], brown[2]); doc.rect(0, 0, PW, 26, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
    doc.text(clean(cfg.empresa || 'Orçamento de marcenaria'), M, 12);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('Orçamento nº ' + String(p.num || 1).padStart(4, '0') + '  ·  ' + new Date().toLocaleDateString('pt-BR'), M, 19);
    y = 34;

    // cliente
    doc.setTextColor(ink[0], ink[1], ink[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    doc.text('Cliente', M, y); y += 5.5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    var linhas = [cli ? cli.nome : 'Cliente não informado'];
    if (cli) {
      if (cli.tel) linhas.push('Telefone: ' + cli.tel);
      if (cli.email) linhas.push('E-mail: ' + cli.email);
      if (cli.end) linhas.push('Endereço: ' + cli.end);
    }
    linhas.push('Projeto: ' + p.nome);
    linhas.forEach(function (t) { doc.text(clean(t), M, y); y += 5; });
    y += 2;

    // imagem 3D
    if (o.img) {
      var iw = PW - 2 * M, ih = iw * 2 / 3;
      doc.addImage(o.img, 'JPEG', M, y, iw, ih);
      doc.setDrawColor(220, 205, 182); doc.rect(M, y, iw, ih);
      y += ih + 6;
    }

    // módulos
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Módulos', M, y); y += 5;
    doc.setFontSize(9);
    doc.setTextColor(grey[0], grey[1], grey[2]);
    doc.text('Módulo', M, y); doc.text('Medidas (L × A × P, mm)', M + 52, y); doc.text('Detalhes', M + 108, y);
    y += 2; doc.setDrawColor(220, 205, 182); doc.line(M, y, PW - M, y); y += 4.5;
    doc.setTextColor(ink[0], ink[1], ink[2]); doc.setFont('helvetica', 'normal');
    p.modulos.forEach(function (m) {
      if (y > 262) { doc.addPage(); y = 20; }
      var det = [];
      if (m.portas) det.push(m.portas + (m.portas > 1 ? ' portas' : ' porta'));
      if (m.gavetas) det.push(m.gavetas + (m.gavetas > 1 ? ' gavetas' : ' gaveta'));
      if (m.prateleiras) det.push(m.prateleiras + ' prat.');
      det.push(MC.finish(m.acab).nome);
      doc.text(clean(m.nome), M, y);
      doc.text(m.W + ' × ' + m.H + ' × ' + MC.prof(m), M + 52, y);
      var t = doc.splitTextToSize(clean(det.join(', ')), PW - M - (M + 108));
      doc.text(t, M + 108, y); y += Math.max(5.5, t.length * 4.6);
    });
    y += 4;

    // total
    if (y > 250) { doc.addPage(); y = 20; }
    doc.setDrawColor(ink[0], ink[1], ink[2]); doc.setLineWidth(0.5); doc.line(M, y, PW - M, y); y += 8;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Total', M, y);
    doc.setTextColor(amber[0], amber[1], amber[2]); doc.setFontSize(17);
    doc.text(BR.format(B.price).replace(/\u00A0/g, ' '), PW - M, y, { align: 'right' });
    y += 9; doc.setTextColor(grey[0], grey[1], grey[2]); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    var val = new Date(Date.now() + (cfg.validade || 7) * 864e5).toLocaleDateString('pt-BR');
    doc.text('Orçamento válido até ' + val + '. Medidas em milímetros.', M, y); y += 5;
    if (cfg.obs) {
      var ob = doc.splitTextToSize(clean(cfg.obs), PW - 2 * M);
      doc.text(ob, M, y); y += ob.length * 4.4;
    }

    // plano de corte (uso interno)
    if (cfg.cortePdf) {
      var groups = D.groups.map(function (g) { return [g.nome, g.plan]; }).concat([['MDF 6 mm (fundos)', D.plan6]]);
      var SW = cfg.chapaW, SH = cfg.chapaH, sc = (PW - 2 * M) / SW, bh = SH * sc;
      doc.addPage(); y = 18;
      doc.setTextColor(ink[0], ink[1], ink[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
      doc.text('Plano de corte (uso interno)', M, y); y += 7;
      groups.forEach(function (g) {
        g[1].sheets.forEach(function (sh, si) {
          if (y + bh + 12 > 285) { doc.addPage(); y = 18; }
          doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(ink[0], ink[1], ink[2]);
          doc.text(g[0] + ' · chapa ' + (si + 1) + ' de ' + g[1].sheets.length + '  (' + SW + ' × ' + SH + ')', M, y); y += 3;
          doc.setFillColor(238, 230, 216); doc.setDrawColor(60, 45, 30); doc.setLineWidth(0.3);
          doc.rect(M, y, SW * sc, bh, 'FD');
          sh.items.forEach(function (it) {
            var c = hsl(it.mi || 0);
            doc.setFillColor(c[0], c[1], c[2]); doc.setDrawColor(60, 45, 30); doc.setLineWidth(0.15);
            doc.rect(M + it.x * sc, y + it.y * sc, it.w * sc, it.h * sc, 'FD');
            var w = it.w * sc, h = it.h * sc;
            if (w > 22 && h > 7) {
              doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(30, 20, 12);
              var nm = clean(it.name.split(' · ').slice(1).join(' · ') || it.name);
              var tx = doc.splitTextToSize(nm, w - 2);
              doc.text(tx[0], M + it.x * sc + 1.2, y + it.y * sc + 3.4);
              doc.text(it.w + ' × ' + it.h, M + it.x * sc + 1.2, y + it.y * sc + 6.6);
            }
          });
          y += bh + 9;
        });
      });
    }

    var nm = clean('Orcamento ' + (cli ? cli.nome : 'sem cliente') + ' ' + new Date().toISOString().slice(0, 10)).replace(/[^\w .-]/g, '').trim();
    return { doc: doc, name: nm + '.pdf' };
  };
})();
