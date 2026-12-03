// ===================================================================
//  Gráficos em SVG (aba Gráficos e relatório). Só usa elementos que svgToPdf (js/relatorio/pdf.js)
//  converte: rect, line, polyline, circle e text, com as classes grid, ax e axl.
// ===================================================================
const GRAF = (() => {
  const CORES = ["#2f5fa8", "#d97706", "#059669", "#b91c1c", "#7c3aed", "#0891b2"];
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const nf = (v, d) => (+v).toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: 0 });
  // passo "bonito" para cerca de n divisões
  function passo(a, b, n = 5) {
    const r = (b - a) / n || 1, p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p;
    return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
  }
  function faixa(vals, zero) {
    let a = Math.min(...vals), b = Math.max(...vals);
    if (zero) a = Math.min(0, a);
    if (!(b > a)) { b = a + 1; }
    const s = passo(a, b);
    return { a: Math.floor(a / s) * s, b: Math.ceil(b / s) * s, s };
  }
  // linhas: series = [{ nome, cor?, pts: [[x, y]…], tracejado?, degraus? }]
  //  o = { titulo, xlab, ylab, zeroY, W, H, yInt }
  function linhas(series, o = {}) {
    const W = o.W || 640, H = o.H || 320, ml = 58, mr = 14, mt = 54, mb = 44;
    const xs = series.flatMap((s) => s.pts.map((p) => p[0])).filter(isFinite);
    const ys = series.flatMap((s) => s.pts.map((p) => p[1])).filter(isFinite);
    if (!xs.length || !ys.length) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"></svg>`;
    const fx = faixa(xs, false), fy = faixa(ys, !!o.zeroY);
    if (o.yInt) fy.s = Math.max(1, Math.round(fy.s));
    const X = (x) => ml + ((x - fx.a) / (fx.b - fx.a)) * (W - ml - mr);
    const Y = (y) => H - mb - ((y - fy.a) / (fy.b - fy.a)) * (H - mt - mb);
    let g = `<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`;
    if (o.titulo) g += `<text class="axl" x="${ml}" y="16" fill="#13294b">${esc(o.titulo)}</text>`;
    for (let v = fy.a; v <= fy.b + fy.s * 1e-6; v += fy.s) {
      g += `<line class="grid" x1="${ml}" y1="${Y(v).toFixed(1)}" x2="${W - mr}" y2="${Y(v).toFixed(1)}"/>`;
      g += `<text class="ax" x="${ml - 6}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${nf(v, 3)}</text>`;
    }
    for (let v = fx.a; v <= fx.b + fx.s * 1e-6; v += fx.s) {
      g += `<line class="grid" x1="${X(v).toFixed(1)}" y1="${mt}" x2="${X(v).toFixed(1)}" y2="${H - mb}"/>`;
      g += `<text class="ax" x="${X(v).toFixed(1)}" y="${H - mb + 14}" text-anchor="middle">${nf(v, 3)}</text>`;
    }
    g += `<line x1="${ml}" y1="${H - mb}" x2="${W - mr}" y2="${H - mb}" stroke="#9aa3b2" stroke-width="1"/>`;
    g += `<line x1="${ml}" y1="${mt}" x2="${ml}" y2="${H - mb}" stroke="#9aa3b2" stroke-width="1"/>`;
    if (o.xlab) g += `<text class="axl" x="${(ml + W - mr) / 2}" y="${H - 8}" text-anchor="middle">${esc(o.xlab)}</text>`;
    if (o.ylab) g += `<text class="axl" x="${ml - 6}" y="${mt - 10}" text-anchor="end">${esc(o.ylab)}</text>`;
    series.forEach((s, i) => {
      const cor = s.cor || CORES[i % CORES.length];
      let pts = s.pts.filter((p) => isFinite(p[0]) && isFinite(p[1]));
      if (s.degraus) { const q = []; pts.forEach((p, k) => { if (k) q.push([p[0], pts[k - 1][1]]); q.push(p); }); pts = q; }
      g += `<polyline fill="none" stroke="${cor}" stroke-width="${s.larg || 2}"${s.tracejado ? ' stroke-dasharray="6 4"' : ""} points="${pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")}"/>`;
    });
    // legenda (linha entre o título e o gráfico, à direita)
    let lx = W - mr, ly = 36;
    const leg = series.filter((s) => s.nome);
    leg.slice().reverse().forEach((s) => {
      const i = series.indexOf(s), cor = s.cor || CORES[i % CORES.length], w = 7 * s.nome.length + 26;
      lx -= w;
      g += `<line x1="${lx}" y1="${ly - 4}" x2="${lx + 16}" y2="${ly - 4}" stroke="${cor}" stroke-width="2.5"${s.tracejado ? ' stroke-dasharray="5 3"' : ""}/>`;
      g += `<text class="ax" x="${lx + 20}" y="${ly}">${esc(s.nome)}</text>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="graf">${g}</svg>`;
  }

  // curvas do projeto R (calculadas aqui, com FLY.ponto)
  function curvas(S, R) {
    const c = R.ci, E = S.entrada, Lp = R.x.Lp * 1e-6, Cd = S.par.Cd * 1e-12, fsmax = c.fsmax * 1e3;
    const cargas = [0.25, 0.5, 0.75, 1];
    const nV = 81, Vins = Array.from({ length: nV }, (_, i) => E.Vmin + ((E.Vmax - E.Vmin) * i) / (nV - 1));
    const porCarga = cargas.map((f) => ({ f, pts: Vins.map((v) => FLY.ponto(Lp, R.Vor, v, R.Pin * f, Cd, fsmax)) }));
    const nome = (f) => `${Math.round(f * 100)} %`;
    const fsV = linhas([...porCarga.map((s) => ({ nome: nome(s.f), pts: s.pts.map((p) => [p.Vin, p.fs / 1e3]) })), { nome: "fs máx", cor: "#9ca3af", tracejado: true, larg: 1.5, pts: [[E.Vmin, c.fsmax], [E.Vmax, c.fsmax]] }],
      { titulo: "Frequência de comutação × Vin", xlab: "Vin (V)", ylab: "fs (kHz)", zeroY: true });
    const valeV = linhas(porCarga.map((s) => ({ nome: nome(s.f), pts: s.pts.map((p) => [p.Vin, p.n]), degraus: true })), { titulo: "Vale de entrada em condução × Vin", xlab: "Vin (V)", ylab: "vale", zeroY: true, yInt: true });
    const ipkV = linhas([...porCarga.map((s) => ({ nome: nome(s.f), pts: s.pts.map((p) => [p.Vin, p.Ipk]) })), { nome: "OCP", cor: "#b91c1c", tracejado: true, larg: 1.5, pts: [[E.Vmin, R.Iocp], [E.Vmax, R.Iocp]] }],
      { titulo: "Corrente de pico do primário × Vin", xlab: "Vin (V)", ylab: "Ipk (A)", zeroY: true });
    // fs × carga em três tensões
    const Fs = Array.from({ length: 46 }, (_, i) => 0.1 + (0.9 * i) / 45);
    const tens = [E.Vmin, (E.Vmin + E.Vmax) / 2, E.Vmax];
    const fsC = linhas([...tens.map((v) => ({ nome: `${Math.round(v)} V`, pts: Fs.map((f) => [f * 100, FLY.ponto(Lp, R.Vor, v, R.Pin * f, Cd, fsmax).fs / 1e3]) })), { nome: "fs máx", cor: "#9ca3af", tracejado: true, larg: 1.5, pts: [[10, c.fsmax], [100, c.fsmax]] }],
      { titulo: "Frequência de comutação × carga", xlab: "carga (%)", ylab: "fs (kHz)", zeroY: true });
    // perdas × Vin (carga plena)
    const tv = R.tvs, Llk = R.Llk * 1e-6, Rd = tv ? (tv.Vc - tv.Vbr) / tv.Ipp : 0;
    const plena = porCarga[porCarga.length - 1].pts;
    const perd = (p) => {
      const vc = tv ? tv.Vbr + Rd * p.Ipk : NaN;
      const Ptvs = tv ? 0.5 * Llk * p.Ipk * p.Ipk * p.fs * (vc / (vc - R.Vor)) : NaN;
      const Irms = p.Ipk * Math.sqrt(p.D / 3);
      const Pcond = c.tipo === "BJT" ? (c.Vce * p.D * p.Ipk) / 2 : Irms * Irms * c.Rds;
      const Vv = Math.max(p.Vin - R.Vor, 0), Pcap = 0.5 * Cd * Vv * Vv * p.fs;
      return { Ptvs, Pcond, Pcap, Prcs: Irms * Irms * R.Rcs };
    };
    const pp = plena.map((p) => [p.Vin, perd(p)]);
    const perdV = linhas([
      { nome: "TVS", pts: pp.map(([v, q]) => [v, q.Ptvs]) }, { nome: "chave: condução", pts: pp.map(([v, q]) => [v, q.Pcond]) },
      { nome: "chave: vale", pts: pp.map(([v, q]) => [v, q.Pcap]) }, { nome: "Rcs", pts: pp.map(([v, q]) => [v, q.Prcs]) },
    ], { titulo: "Perdas no primário × Vin (carga plena)", xlab: "Vin (V)", ylab: "P (W)", zeroY: true });
    // correntes do primário e do secundário 1 em um período (Vin mín. e máx., carga plena)
    const forma = (p, cor1, cor2, nomeV) => {
      const T = p.T * 1e6, Ton = p.Ton * 1e6, Td = p.Td * 1e6, Is = p.Ipk * R.N1;
      return [
        { nome: `primário ${nomeV}`, cor: cor1, pts: [[0, 0], [Ton, p.Ipk], [Ton, 0], [T, 0]] },
        { nome: `S1/N1 ${nomeV}`, cor: cor2, tracejado: true, pts: [[0, 0], [Ton, 0], [Ton, Is / R.N1], [Ton + Td, 0], [T, 0]] },
      ];
    };
    const ondas = linhas([...forma(R.lo, "#2f5fa8", "#60a5fa", `${Math.round(E.Vmin)} V`), ...forma(R.hi, "#d97706", "#fbbf24", `${Math.round(E.Vmax)} V`)],
      { titulo: "Correntes em um período (carga plena; secundário referido ao primário)", xlab: "t (µs)", ylab: "i (A)", zeroY: true });
    return { fsV, valeV, ipkV, fsC, perdV, ondas };
  }
  return { linhas, curvas };
})();
