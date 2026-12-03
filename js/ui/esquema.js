// ===================================================================
//  Esquema elétrico do flyback (SVG) com os valores do projeto.
//  Disposição: entrada, partida, auxiliar e CI à esquerda; grampo, primário e
//  shunt à direita; um bloco por saída isolada, empilhados à direita.
//  Só usa line, polyline, polygon, circle, rect e text horizontal (o PDF entende).
// ===================================================================
const ESQ = (() => {
  const AZ = "#1d3b8f", NOME = "#7a1f1f", TXT = "#1c2127", MUT = "#5b6270";
  const f = (v, d = 1) => (isFinite(v) ? (+(+v).toFixed(d)).toLocaleString("pt-BR", { maximumFractionDigits: d }) : "—");
  const valR = (k) => (k >= 1000 ? f(k / 1000, 2) + " MΩ" : k >= 1 ? f(k, 1) + " kΩ" : f(k * 1000, 0) + " Ω");

  function svg(S, R) {
    const o = [];
    const L = (x1, y1, x2, y2, c = AZ, w = 1.6) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`);
    const W = (...p) => { for (let i = 0; i + 3 < p.length; i += 2) L(p[i], p[i + 1], p[i + 2], p[i + 3]); };
    const PL = (pts, c = AZ, w = 1.6, fill = "none") => o.push(`<polyline points="${pts.map((p) => p.join(",")).join(" ")}" stroke="${c}" stroke-width="${w}" fill="${fill}"/>`);
    const PG = (pts, c = AZ) => o.push(`<polygon points="${pts.map((p) => p.join(",")).join(" ")}" stroke="${c}" stroke-width="1.2" fill="${c}"/>`);
    const DOT = (x, y) => o.push(`<circle cx="${x}" cy="${y}" r="3.2" fill="${AZ}" stroke="${AZ}"/>`);
    const T = (x, y, s, o2 = {}) => o.push(`<text x="${x}" y="${y}" class="${o2.b ? "sqb" : "sq"}" font-size="${o2.b ? 14 : 12.5}" ${o2.b ? 'font-weight="600"' : ""} fill="${o2.c || TXT}" text-anchor="${o2.a || "start"}" font-family="IBM Plex Sans, Arial, sans-serif">${String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`);
    const ROT = (x, y, nome, val, a = "start") => { T(x, y, nome, { c: NOME, b: true, a }); if (val) (Array.isArray(val) ? val : [val]).forEach((v, i) => T(x, y + 14 + i * 13, v, { a })); };
    // resistor vertical entre y1 e y2 (zigue-zague central)
    const RV = (x, y1, y2) => { const m = (y1 + y2) / 2, h = 34, n = 6, p = [[x, y1], [x, m - h / 2]]; for (let i = 1; i <= n; i++) p.push([x + (i % 2 ? 7 : -7), m - h / 2 + (h * (i - 0.5)) / n]); p.push([x, m + h / 2], [x, y2]); PL(p); };
    const RH = (y, x1, x2) => { const m = (x1 + x2) / 2, h = 34, n = 6, p = [[x1, y], [m - h / 2, y]]; for (let i = 1; i <= n; i++) p.push([m - h / 2 + (h * (i - 0.5)) / n, y + (i % 2 ? -7 : 7)]); p.push([m + h / 2, y], [x2, y]); PL(p); };
    // capacitor vertical (eletrolítico: placa de baixo curva → aqui reta com "+")
    const CV = (x, y1, y2, ele) => { const m = (y1 + y2) / 2; W(x, y1, x, m - 4, x, m - 4); L(x - 13, m - 4, x + 13, m - 4, AZ, 2.2); L(x - 13, m + 4, x + 13, m + 4, AZ, 2.2); L(x, m + 4, x, y2); if (ele) T(x - 20, m - 6, "+", { c: AZ }); };
    // diodo: ânodo → cátodo. vertical (cátodo em cima) ou horizontal (cátodo à direita)
    const DV = (x, ya, yc, tvs) => { const m = (ya + yc) / 2, d = Math.sign(yc - ya); L(x, ya, x, m - d * 8); PG([[x - 9, m - d * 8], [x + 9, m - d * 8], [x, m + d * 7]]); L(x - 10, m + d * 7, x + 10, m + d * 7, AZ, 2.2); if (tvs) { L(x - 10, m + d * 7, x - 14, m + d * 7 - 4, AZ, 2); L(x + 10, m + d * 7, x + 14, m + d * 7 + 4, AZ, 2); } L(x, m + d * 7, x, yc); };
    const DH = (y, xa, xc) => { const m = (xa + xc) / 2; L(xa, y, m - 8, y); PG([[m - 8, y - 9], [m - 8, y + 9], [m + 7, y]]); L(m + 7, y - 10, m + 7, y + 10, AZ, 2.2); L(m + 7, y, xc, y); };
    // enrolamento vertical entre y1 e y2, bobinas para o lado s (+1 direita, −1 esquerda); ponto no fim "dot" ("cima" ou "baixo")
    const BOB = (x, y1, y2, s, dot) => {
      const n = 4, h = Math.min((y2 - y1 - 20) / n, 22), r = h / 2, yi = (y1 + y2) / 2 - (n * h) / 2, p = [[x, y1], [x, yi]];
      for (let i = 0; i < n; i++) { const yc = yi + h * i + r; for (let a = -90; a <= 90; a += 15) p.push([x + s * r * Math.cos((a * Math.PI) / 180), yc + r * Math.sin((a * Math.PI) / 180)]); }
      p.push([x, y2]); PL(p);
      o.push(`<circle cx="${x + s * (r + 6)}" cy="${dot === "cima" ? yi + 2 : yi + n * h - 2}" r="2.6" fill="${AZ}" stroke="${AZ}"/>`);
    };
    const TERRA = (x, y, nome) => { L(x, y, x, y + 10); L(x - 14, y + 10, x + 14, y + 10, AZ, 2); L(x - 9, y + 15, x + 9, y + 15, AZ, 2); L(x - 4, y + 20, x + 4, y + 20, AZ, 2); if (nome) T(x, y + 36, nome, { c: NOME, a: "middle" }); };
    const NET = (x, y, nome) => { L(x - 10, y, x + 10, y, NOME, 1.6); T(x, y - 6, nome, { c: NOME, a: "middle" }); };
    const TERM = (x, y, nome) => { o.push(`<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="${NOME}" stroke-width="1.6"/>`); T(x + 9, y + 5, nome, { c: NOME, b: true }); };
    const CAIXA = (x, y, t1, t2) => { o.push(`<rect x="${x}" y="${y}" width="156" height="48" fill="#22c55e" fill-opacity="0.85" stroke="none"/>`); T(x + 8, y + 18, t1, { b: true }); T(x + 8, y + 36, t2); };
    // salto de um fio horizontal sobre um vertical em xc
    const HOPH = (y, x1, x2, cruz) => { let x = x1; cruz.sort((a, b) => a - b).forEach((c) => { L(x, y, c - 6, y); const p = []; for (let a = 180; a >= 0; a -= 20) p.push([c + 6 * Math.cos((a * Math.PI) / 180), y - 6 * Math.sin((a * Math.PI) / 180)]); PL(p); x = c + 6; }); L(x, y, x2, y); };

    const so = S.saidas, a = S.aux, ic = R.ci, esp = R.esp;
    const nEsp = (i) => (esp ? `${esp[i]} esp.` : null);
    const pinos = (w) => `pinos ${w.pIni || "?"}→${w.pFim || "?"}`;
    const relN = (k) => (esp ? null : k === 0 ? "Np = 1" : `Np/N = ${f(k, 3)}`);

    // ---------- parte principal ----------
    const yT = 70, yB = 470, yV = 290, yF = 330, yC = 360, yG = 400;
    const xIn = 70, xAux = 130, xDiv = 270, xCv = 360, xRst = xCv, xCc = 450, xIc = 520, wIc = 130, xCl = 740, xP = 830;
    NET(xIn, yT - 22, "VIN"); L(xIn, yT - 22, xIn, yT);
    W(xIn, yT, xP, yT); DOT(xIn, yT); DOT(xRst, yT); DOT(xCl, yT);
    // capacitor de entrada
    CV(xIn, yT, yB, true); ROT(xIn - 12, (yT + yB) / 2 - 18, "C_IN", null, "end");
    W(xIn, yB, xCl, yB); DOT(xIn, yB); TERRA(xIn, yB, "GNDP");
    // partida
    RV(xRst, yT, yV); ROT(xRst - 14, (yT + yV) / 2 - 22, "R_START", valR(R.Rst), "end"); DOT(xRst, yV);
    // rede VCCA no pino VDD do CI (ramo vertical com o nome) e a caixa da saída auxiliar acima
    const xA = xIc - 34; DOT(xA, yV); L(xA, yV, xA, yV - 34); L(xA - 10, yV - 34, xA + 10, yV - 34, NOME, 1.8); T(xA, yV - 41, "VCCA", { c: NOME, b: true, a: "middle" });
    CAIXA(xA - 78, yV - 112, `Saída aux. (${a.nome})`, `VDD ${f(R.VDD, 1)} V · CI`);
    // auxiliar, diodo e divisor do FB
    BOB(xAux, yF + 10, yB - 20, -1, "cima"); W(xAux, yF + 10, xAux, yF); W(xAux, yB - 20, xAux, yB); DOT(xAux, yB);
    ROT(xAux + 14, yF + 66, a.nome, [nEsp(esp ? esp.length - 1 : 0) || relN(R.Na), pinos(a)].filter(Boolean));
    W(xAux, yF, xAux, yV); DOT(xAux, yF); DH(yV, xAux, xAux + 90); ROT(xAux + 26, yV - 30, "D_AUX", `Vrrm ≥ ${f(S.par.kdio * R.VrevAux, 0)} V`);
    W(xAux + 90, yV, xIc, yV);
    RH(yF, xAux, xDiv); ROT((xAux + xDiv) / 2 - 24, yF + 28, "R_FB1", valR(R.Rhi)); DOT(xDiv, yF);
    RV(xDiv, yF, yB); ROT(xDiv + 14, (yF + yB) / 2 + 10, "R_FB2", valR(S.par.Rlo)); DOT(xDiv, yB);
    // FB até o CI; salta o fio do C_VDD (R_start termina no VDD, acima do FB)
    HOPH(yF, xDiv, xIc, [xCv]);
    // capacitor do VDD
    CV(xCv, yV, yB, true); ROT(xCv + 18, (yV + yB) / 2 + 26, "C_VDD", f(S.par.Cvdd, 1) + " µF"); DOT(xCv, yB);
    // CC (só quando o CI tem pino de CC, K_CC não especificado)
    const temCC = !(ic.Kcc > 0);
    if (temCC) { W(xIc, yC, xCc, yC); CV(xCc, yC, yB); ROT(xCc - 18, yC + 54, "C_CC", null, "end"); DOT(xCc, yB); }
    // CI
    const yI1 = yV - 20, yI2 = yG + 20;
    o.push(`<rect x="${xIc}" y="${yI1}" width="${wIc}" height="${yI2 - yI1}" fill="#fff8c6" stroke="#8a1c1c" stroke-width="1.6"/>`);
    T(xIc + wIc / 2, yI1 - 8, ic.nome, { c: NOME, b: true, a: "middle" });
    [["VDD", yV], ["FB", yF], ...(temCC ? [["CC", yC]] : []), ["GND", yG]].forEach(([t, y]) => T(xIc + 8, y + 4, t));
    [["D", yV], ["CS", yG]].forEach(([t, y]) => T(xIc + wIc - 8, y + 4, t, { a: "end" }));
    W(xIc, yG, xIc - 30, yG, xIc - 30, yB); DOT(xIc - 30, yB);
    // grampo: TVS + diodo de bloqueio do VIN ao dreno
    W(xIc + wIc, yV, xP, yV); DOT(xCl, yV);
    DV(xCl, yV, yV - 75); DV(xCl, yT, yV - 75, true);
    ROT(xCl - 16, yT + 46, "TVS", R.tvs ? R.tvs.nome : "—", "end");
    ROT(xCl - 16, yV - 52, "D_BLQ", `Vrrm ≥ ${f(1.2 * (S.entrada.Vmax + R.Vor), 0)} V`, "end");
    // primário (ponto no lado do dreno)
    BOB(xP, yT, yV, 1, "baixo"); ROT(xP + 28, (yT + yV) / 2 - 10, S.prim.nome, [nEsp(0) || relN(0), pinos(S.prim), `Lp = ${f(R.x.Lp, 0)} µH`]);
    // shunt
    W(xIc + wIc, yG, xCl, yG); RV(xCl, yG, yB); ROT(xCl + 14, (yG + yB) / 2 + 4, "R_CS", f(R.Rcs, 3) + " Ω");
    T(xIc + wIc + 14, yG - 6, "CS", { c: NOME }); T(xIc + wIc + 14, yV - 6, "D", { c: NOME });

    // ---------- saídas: um bloco por secundário ----------
    const X0 = 1010, HB = 230;
    so.forEach((s, i) => {
      const y0 = 40 + i * HB, yt = y0 + 50, yb = y0 + 170, xw = X0 + 30, xd = X0 + 130, xc = X0 + 220, xo = X0 + 290;
      BOB(xw, yt, yb, -1, "cima"); ROT(xw - 26, yt + 50, `T_${s.nome}`, [nEsp(1 + i) || relN(R.Nk[i]), pinos(s)].filter(Boolean), "end");
      DH(yt, xw, xd + 40); ROT(xd - 10, yt - 34, `D_${s.nome}`, `Vrrm ≥ ${f(R.out[i].VrrmMin, 0)} V`);
      W(xd + 40, yt, xo, yt); DOT(xc, yt); CV(xc, yt, yb, true); ROT(xc + 18, (yt + yb) / 2 - 8, `C_${s.nome}`, [`${f(R.out[i].C, 0)} µF`, `ESR ≤ ${f(R.out[i].ESR, 0)} mΩ`]);
      W(xw, yb, xo, yb); DOT(xc, yb); TERRA(xc + 40, yb); DOT(xc + 40, yb);
      TERM(xo + 4, yt, "VCC" + (i + 1)); TERM(xo + 4, yb, "GND" + (i + 1));
      CAIXA(xo + 60, yt + 36, `Saída ${i + 1} (${s.nome})`, `${f(s.V, 1)} V @ ${f(s.I * 1000, 0)} mA`);
    });
    const Wt = X0 + 540, Ht = Math.max(530, 40 + so.length * HB + 20);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wt} ${Ht}" width="100%" style="background:#fff">${o.join("")}</svg>`;
  }
  return { svg };
})();
