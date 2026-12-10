// ===================================================================
//  Relatório de projeto do flyback em PDF (gerado no navegador, sem bibliotecas),
//  no mesmo formato do relatório do otimizador de magnéticos: faixa GEDRE, identificação,
//  especificação, projeto, magnético, componentes, perdas, verificações e gráficos.
//  montaRelatorio(S, R) → { bytes, fname, pages }
// ===================================================================
function montaRelatorio(S, R) {
  const pdf = new PdfDoc(), M = 14, CW = 210 - 2 * M, YMAX = 297 - 15;
  const ID = identity(), INF = S.proj || {};
  const BR = ID.c1, ACC = ID.c2, INK = "#1c2127", MUT = "#626a78", LINE = mixHex(BR, "#ffffff", 0.82);
  const HEAD = mixHex(BR, "#ffffff", 0.88), HTXT = mixHex(ACC, "#000000", 0.35);
  const logo = ID.logoJpg ? pdf.addJpeg(ID.logoJpg, ID.logoW, ID.logoH, ID.logoA, ID.logoAz) : null;
  const nf = (v, d = 2) => (isFinite(v) ? (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
  const data = new Date().toLocaleDateString("pt-BR");
  const pname = (INF.nome || "").trim();
  let y = 0;
  const newPage = () => {
    pdf.page();
    pdf.rect(0, 0, 210, 20, { fill: BR });
    pdf.rect(0, 20, 210, 1.2, { fill: ACC });
    let tx = M;
    if (logo) { const lh = 12, lw = Math.min(36, (lh * ID.logoW) / ID.logoH); pdf.image(logo, M, 4, lw, lh); tx = M + lw + 6; }
    pdf.text(tx, 9, "Relatório de projeto – Flyback PSR", { size: 13, bold: true, color: "#ffffff" });
    pdf.text(tx, 14.6, ID.org, { size: 8.5, color: mixHex(ACC, "#ffffff", 0.45) });
    y = 27;
  };
  const need = (h) => { if (y + h > YMAX) newPage(); };
  const secao = (t) => {
    need(14); y += 2;
    pdf.text(M, y + 4, t, { size: 11, bold: true, color: HTXT });
    pdf.rect(M, y + 6, CW, 0.5, { fill: ACC });
    y += 10;
  };
  const texto = (t, o = {}) => {
    const sz = o.size || 8.5;
    for (const ln of pdf.wrap(t, CW, sz, !!o.bold)) { need(4.4); pdf.text(M, y + 3, ln, { size: sz, color: o.color || INK, bold: !!o.bold }); y += 4.2; }
  };
  // tabela: cols = [{ t, w (mm), a: "l"|"r" }], linhas = [[…]]
  const tabela = (cols, linhas, o = {}) => {
    const rh = o.rh || 5.2, sz = o.size || 8;
    const cab = () => {
      need(rh + 1);
      pdf.rect(M, y, CW, rh, { fill: HEAD });
      let x = M;
      cols.forEach((c) => { pdf.text(c.a === "r" ? x + c.w - 1.5 : x + 1.5, y + rh - 1.5, c.t, { size: sz - 0.3, bold: true, color: HTXT, align: c.a === "r" ? "right" : "left" }); x += c.w; });
      y += rh;
    };
    cab();
    linhas.forEach((ln, i) => {
      // quebra cada célula na largura da coluna; a linha cresce com a célula mais alta
      const cel = cols.map((c, k) => { const v = ln[k] === undefined || ln[k] === null ? "" : String(ln[k]); return v ? pdf.wrap(v, c.w - 3, sz, o.negrito ? o.negrito(i, k) : false) : [""]; });
      const nl = Math.max(...cel.map((c) => c.length)), lh = sz * 0.42, alt = rh + (nl - 1) * lh;
      if (y + alt > YMAX) { newPage(); cab(); }
      if (o.zebra !== false && i % 2) pdf.rect(M, y, CW, alt, { fill: "#f6f8fb" });
      let x = M;
      cols.forEach((c, k) => {
        const cor = o.cor ? o.cor(i, k, String(ln[k] ?? "")) : INK;
        cel[k].forEach((t, j) => pdf.text(c.a === "r" ? x + c.w - 1.5 : x + 1.5, y + rh - 1.5 + j * lh, t, { size: sz, color: cor, bold: o.negrito ? o.negrito(i, k) : false, align: c.a === "r" ? "right" : "left" }));
        x += c.w;
      });
      pdf.line(M, y + alt, M + CW, y + alt, { stroke: LINE, lw: 0.15 });
      y += alt;
    });
    y += 3;
  };
  // pares chave/valor em duas colunas
  const pares = (lista) => {
    const half = Math.ceil(lista.length / 2), cw = CW / 2;
    const rows = [];
    for (let i = 0; i < half; i++) rows.push([lista[i], lista[i + half]]);
    rows.forEach((r) => {
      need(5);
      r.forEach((p, k) => {
        if (!p) return;
        const x = M + k * cw;
        pdf.text(x, y + 3.6, p[0], { size: 8, color: MUT });
        pdf.text(x + cw - 4, y + 3.6, String(p[1]), { size: 8, color: INK, align: "right" });
      });
      pdf.line(M, y + 5, M + CW, y + 5, { stroke: LINE, lw: 0.15 });
      y += 5;
    });
    y += 3;
  };
  const grafico = (svg, larg = CW) => {
    const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), h = vb ? (larg * +vb[2]) / +vb[1] : 60;
    need(h + 3);
    svgToPdf(pdf, svg, M + (CW - larg) / 2, y, larg);
    y += h + 3;
  };

  // ---------- página 1
  newPage();
  pdf.text(M, y + 5, pname || "Projeto de flyback", { size: 15, bold: true, color: BR });
  y += 9;
  const idt = [["Cliente / aplicação", INF.cliente || "—"], ["Código", INF.codigo || "—"], ["Revisão", INF.rev || "—"], ["Data", data],
    ["Projetista", INF.projetista || "—"], ["Contato", INF.email || "—"], ["CI", R.ci.nome], ["Situação", R.ok ? "todas as verificações OK" : "há verificações a revisar"]];
  pares(idt);
  if ((INF.obs || "").trim()) texto(INF.obs.trim(), { color: "#2e3a4f" });

  secao("Especificação");
  const L = R.cargas;
  pares([["Tensão de entrada (DC)", `${nf(S.entrada.Vmin, 0)} – ${nf(S.entrada.Vmax, 0)} V`], ["Potência de saída", `${nf(L.Pout, 2)} W`],
    ["Rendimento assumido", `${nf(S.entrada.eta * 100, 0)} %`], ["Potência de entrada", `${nf(R.Pin, 2)} W`]]);
  tabela([{ t: "Saída", w: 26 }, { t: "Vo (V)", w: 22, a: "r" }, { t: "Io (A)", w: 22, a: "r" }, { t: "Vf diodo (V)", w: 30, a: "r" }, { t: "Ripple máx. (mV)", w: 40, a: "r" }, { t: "Pinos", w: 42, a: "r" }],
    [...S.saidas.map((o, i) => [o.nome, nf(o.V, 2), nf(o.I, 3), nf(o.Vf, 2), nf(R.out[i].dVspec, 0), `${o.pIni || "—"} → ${o.pFim || "—"}`]),
      [S.aux.nome + " (VDD)", nf(S.aux.VDD, 1), nf(S.aux.Iext, 3), nf(S.aux.Vf, 2), "", `${S.aux.pIni || "—"} → ${S.aux.pFim || "—"}`]]);

  secao("Projeto do conversor");
  pares([["Relação Np/Ns1", nf(R.N1, 3)], ["Tensão refletida Vor", `${nf(R.Vor, 1)} V`], ["Indutância do primário Lp", `${nf(R.x.Lp, 0)} µH`],
    ["Espiras (Np : Ns : Naux)", Array.isArray(R.esp) ? R.esp.join(" : ") : "ideais"], ["Rcs", `${nf(R.Rcs, 3)} Ω`], ["R_FB sup. / inf.", `${nf(R.Rhi, 1)} / ${nf(S.par.Rlo, 1)} kΩ`],
    ["R_start", `${nf(R.Rst, 0)} kΩ`], ["C_VDD", `${nf(S.par.Cvdd, 1)} µF`], ["TVS do grampo", R.tvs ? R.tvs.nome : "—"], ["Diodo de bloqueio (Vrrm mín.)", `${nf(1.2 * (S.entrada.Vmax + R.Vor), 0)} V`]]);
  tabela([{ t: "Ponto de operação (carga plena)", w: 82 }, { t: `Vin ${nf(S.entrada.Vmin, 0)} V`, w: 50, a: "r" }, { t: `Vin ${nf(S.entrada.Vmax, 0)} V`, w: 50, a: "r" }],
    [["Frequência de comutação (kHz)", nf(R.lo.fs / 1e3, 1), nf(R.hi.fs / 1e3, 1)], ["Vale de entrada em condução", R.lo.n, R.hi.n], ["Ipk do primário (A)", nf(R.lo.Ipk, 3), nf(R.hi.Ipk, 3)],
      ["Ton (µs)", nf(R.lo.Ton * 1e6, 2), nf(R.hi.Ton * 1e6, 2)], ["Tdem (µs)", nf(R.lo.Td * 1e6, 2), nf(R.hi.Td * 1e6, 2)], ["D / D2", `${nf(R.lo.D, 3)} / ${nf(R.lo.D2, 3)}`, `${nf(R.hi.D, 3)} / ${nf(R.hi.D2, 3)}`]]);

  secao("Esquema");
  grafico(ESQ.svg(S, R));

  secao("Enrolamentos (pior caso: Vin mínima, carga plena)");
  tabela([{ t: "Enrolamento", w: 30 }, { t: "Pinos", w: 26, a: "r" }, { t: "Np/Nx", w: 24, a: "r" }, { t: "Nx/Np", w: 24, a: "r" }, { t: "Espiras", w: 22, a: "r" }, { t: "Ipk (A)", w: 28, a: "r" }, { t: "Irms (A)", w: 28, a: "r" }],
    [[S.prim.nome, `${S.prim.pIni || "—"} → ${S.prim.pFim || "—"}`, "1", "1", R.esp ? R.esp[0] : "—", nf(R.pior.Ipk, 3), nf(R.Irms, 3)],
      ...S.saidas.map((o, i) => [o.nome, `${o.pIni || "—"} → ${o.pFim || "—"}`, nf(R.Nk[i], 3), nf(1 / R.Nk[i], 4), R.esp ? R.esp[1 + i] : "—", nf(R.sec[i].ipk, 3), nf(R.sec[i].irms, 3)]),
      [S.aux.nome, `${S.aux.pIni || "—"} → ${S.aux.pFim || "—"}`, nf(R.Na, 3), nf(1 / R.Na, 4), R.esp ? R.esp[R.esp.length - 1] : "—", nf(R.auxI.ipk, 4), nf(R.auxI.irms, 4)]]);

  const mg = S.manual.mag;
  if (mg && mg.magnetico) {
    secao("Magnético (otimizador de magnéticos GEDRE)");
    const m = mg.magnetico;
    pares([["Núcleo / material", `${m.nucleo} / ${m.material}`], ["Espiras", (m.N || []).join(" : ")], ["Arranjo", (m.arranjo || "—") + (FLY.pinosExtra(m.arranjo) ? ` (+${FLY.pinosExtra(m.arranjo)} pino(s) livre(s) no carretel)` : "")], ["Entreferro", `${nf(mg.entreferro_mm, 2)} mm`],
      ["B pico", `${nf(mg.Bpk_T, 3)} T`], ["Perdas cobre + núcleo", `${nf(mg.Pcu_W, 3)} + ${nf(mg.Pnucleo_W, 3)} W`], ["Elevação de temperatura", `${nf(mg.dT_C, 0)} °C`], ["Dispersão", `${nf(mg.Llk_uH, 2)} µH (${nf(mg.Llk_pct, 2)} %)`],
      ["Ocupação da janela", `${nf(mg.ocupacao * 100, 0)} %`], ["Volume / área na placa", `${nf(mg.volume_cm3, 2)} cm³ / ${nf(mg.area_placa_cm2, 2)} cm²`]]);
    if (mg.enrolamentos) tabela([{ t: "Enrolamento", w: 34 }, { t: "N", w: 16, a: "r" }, { t: "Fio", w: 46 }, { t: "Irms (A)", w: 22, a: "r" }, { t: "J (A/mm²)", w: 22, a: "r" }, { t: "Camadas", w: 20, a: "r" }, { t: "Pcu (W)", w: 22, a: "r" }],
      mg.enrolamentos.map((e) => [e.nome, e.N, e.fio, nf(e.Irms_A, 3), nf(e.J_A_mm2, 1), e.camadas ?? "—", nf(e.Pcu_W, 3)]));
    if ((mg.alertas || []).length) texto("Alertas: " + mg.alertas.join("; "), { color: "#8a5a00", size: 8 });
    texto("O relatório de produção do magnético (bobinagem, materiais e conferência) sai do otimizador de magnéticos, a partir do JSON exportado na aba Projeto manual.", { color: MUT, size: 7.8 });
  }

  secao("Componentes e esforços");
  pares([["Corrente no OCP", `${nf(R.Iocp, 3)} A`], ["Margem até o OCP", `${nf(R.margOcp * 100, 0)} %`], ["Corrente do CC (ref. saída 1)", R.Icc ? `${nf(R.Icc, 2)} A` : "pino CC"],
    ["Vo1 pelo divisor do FB", `${nf(R.Vo1fb, 2)} V`], ["Partida em Vin mín.", isFinite(R.tst) ? `${nf(R.tst, 2)} s` : "não parte"], ["Dissipação em R_start", `${nf(R.Pst, 3)} W`],
    ["Grampeamento estimado V_C", `${nf(R.Vc, 0)} V`], ["Tensão máx. na chave", `${nf(R.Vsw, 0)} V`], ["Tensão no FB na condução", `${nf(R.Vfbn, 1)} V (${nf(R.Ifbn, 2)} mA)`], ["VDD pelas espiras", `${nf(R.VDD, 2)} V`]]);
  const iDio = (d) => [`${nf(d.med, 3)} A`, `${nf(d.pk, 2)} A`, `${nf(d.rms, 2)} A`, `${nf(d.P, 3)} W`];
  tabela([{ t: "Diodo", w: 22 }, { t: "Vo espiras", w: 24, a: "r" }, { t: "Vrev", w: 20, a: "r" }, { t: "Vrrm mín.", w: 22, a: "r" }, { t: "I média", w: 24, a: "r" }, { t: "I pico", w: 22, a: "r" }, { t: "I rms", w: 22, a: "r" }, { t: "P ≈ Vf·I", w: 26, a: "r" }],
    [...R.out.map((o) => [o.nome, `${nf(o.Vo, 2)} V`, `${nf(o.Vrev, 0)} V`, `${nf(o.VrrmMin, 0)} V`, ...iDio(o.dio)]),
      [S.aux.nome, `${nf(R.VDD, 2)} V`, `${nf(R.VrevAux, 0)} V`, `${nf(S.par.kdio * R.VrevAux, 0)} V`, ...iDio(R.dioAux)]]);
  texto(`Correntes dos diodos: pico e rms no pior caso da faixa de Vin, carga plena; média = corrente da saída. Diodo de bloqueio do grampo: pico = Ipk do primário (${nf(R.pior.Ipk, 2)} A).`, { color: MUT, size: 7.8 });
  tabela([{ t: "Capacitor", w: 24 }, { t: "Escolhido", w: 38, a: "r" }, { t: "Ripple C + ESR", w: 44, a: "r" }, { t: "Máx.", w: 20, a: "r" }, { t: "I rms", w: 22, a: "r" }, { t: "C mín. (ESR esc.)", w: 34, a: "r" }],
    R.out.map((o) => [`Cout ${o.nome}`, `${nf(o.C, 0)} µF / ${nf(o.ESR, 0)} mΩ`, `${nf(o.rippleC, 0)} + ${nf(o.rippleESR, 0)} = ${nf(o.ripple, 0)} mV`, `${nf(o.dVspec, 0)} mV`, `${nf(o.iac, 2)} A`, isFinite(o.Cmin) ? `${nf(o.Cmin, 1)} µF` : "—"]));

  secao("Perdas (pior caso)");
  tabela([{ t: "Parcela", w: 120 }, { t: "W", w: 62, a: "r" }],
    [["Magnético (cobre + núcleo)", isFinite(R.Pmag) ? nf(R.Pmag, 3) : "não escolhido"], [`Grampo TVS (Llk ${nf(R.Llk, 2)} µH)`, nf(R.Ptvs, 3)], ["Chave: condução", nf(R.Pcond, 3)], ["Chave: carga capacitiva no vale", nf(R.Pcap, 3)],
      ["Resistor de corrente Rcs", nf(R.Prcs, 3)], ["Diodos de saída e auxiliar", nf(R.Pdio, 3)], ["CI e R_start", nf(R.cargas.Pic + R.Pst, 3)], ["Rendimento estimado", `${nf(R.etaEst * 100, 1)} %`]],
    { negrito: (i) => i === 7 });

  secao("Verificações");
  tabela([{ t: "", w: 18 }, { t: "Verificação", w: 64 }, { t: "Valor", w: 36, a: "r" }, { t: "Limite", w: 64 }],
    R.chk.map((c) => [c.ok ? "OK" : "REVISAR", c.nome, c.valor, c.lim]),
    { cor: (i, k) => (k === 0 ? (R.chk[i].ok ? "#1f7a4d" : "#b42318") : INK), negrito: (i, k) => k === 0 });

  // ---------- gráficos
  const G = GRAF.curvas(S, R);
  secao("Gráficos");
  [G.fsV, G.valeV, G.ipkV, G.fsC, G.perdV, G.ondas].forEach((g) => grafico(g, CW * 0.92));
  texto("Modelo quase-ressonante com pulo de vales no limite de frequência do CI. Em carga leve o CI ainda reduz fs e Ipk no modo CV, o que o modelo não inclui.", { color: MUT, size: 7.8 });

  // rodapé com página
  const n = pdf.pages.length;
  pdf.pages.forEach((pg, i) => {
    pdf.cur = pg;
    pdf.line(M, 297 - 11, 210 - M, 297 - 11, { stroke: LINE, lw: 0.2 });
    pdf.text(M, 297 - 7, `${ID.org} · ${ID.contact}`, { size: 7, color: MUT });
    pdf.text(210 - M, 297 - 7, `${pname ? pname + " · " : ""}página ${i + 1} de ${n}`, { size: 7, color: MUT, align: "right" });
  });
  const fname = (pname || "flyback").replace(/[\\/:*?"<>|]+/g, "_") + (INF.rev ? `_rev${INF.rev}` : "") + ".pdf";
  return { bytes: pdf.save(), fname, pages: n };
}
