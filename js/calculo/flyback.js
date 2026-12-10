// ===================================================================
//  Flyback PSR quase-ressonante: modelo de cálculo (sem tela)
//  Mesmas equações da planilha Design_Spreadsheet_GP8632.xlsx, generalizadas para N saídas.
//  Entrada: o estado do projeto (ver js/dados/padrao.js). Sem tela; roda também no Node.
//  Modelo:
//   - ponto de operação QR no 1º vale, com pulo de vales quando o período cairia abaixo de 1/fs_max
//     (o ciclo começa no 1º vale depois de 1/fs_max; tempo morto (2n−1)·Tv no balanço de energia)
//   - correntes de cada enrolamento (pior caso: Vin_min, carga plena), Rcs, divisor do FB, partida,
//     grampo com TVS, perdas na chave, verificações do CI
// ===================================================================
const FLY = (() => {
  const PI = Math.PI;

  // ponto de operação a uma tensão de entrada e potência de entrada
  //  Lp [H], Vor [V], Vin [V], Pin [W], Cd [F], fsmax [Hz]
  function ponto(Lp, Vor, Vin, Pin, Cd, fsmax) {
    const k = 1 / Vin + 1 / Vor, Tv = PI * Math.sqrt(Lp * Cd), Tmin = 1 / fsmax;
    const td = Tmin - Lp * Math.sqrt((2 * Pin * Tmin) / Lp) * k;
    const n = td <= Tv ? 1 : Math.ceil((td / Tv + 1) / 2);
    const Tvn = (2 * n - 1) * Tv;
    const Ipk = Pin * k + Math.sqrt((Pin * k) ** 2 + (2 * Pin * Tvn) / Lp);
    const Ton = (Lp * Ipk) / Vin, Td = (Lp * Ipk) / Vor, T = Ton + Td + Tvn;
    return { Vin, n, Tv, Tvn, Ipk, Ton, Td, T, fs: 1 / T, D: Ton / T, D2: Td / T };
  }

  const ci = (S) => S.ciLib.find((c) => c.nome === S.ci) || S.ciLib[0];
  const tvsDe = (S, nome) => S.tvsLib.find((t) => t.nome === nome) || null;

  // potência de saída e equivalente de corrente referido à saída 1
  function cargas(S, VDDreal) {
    const so = S.saidas, a = S.aux, c = ci(S);
    const VDD = VDDreal ?? a.VDD;
    const Pout = so.reduce((s, o) => s + o.V * o.I, 0) + VDD * a.Iext;
    const Pic = VDD * c.Iop * 1e-3;
    const Pin = Pout / S.entrada.eta + Pic;
    const Ioeq = (so.reduce((s, o) => s + (o.V + o.Vf) * o.I, 0) + (VDD + a.Vf) * a.Iext) / (so[0].V + so[0].Vf);
    return { Pout, Pic, Pin, Ioeq, VDD };
  }

  // Lp sugerida para fs alvo em Vin_min (1º vale), N1 dado
  function lpSugerida(S, N1) {
    const L = cargas(S), Vor = N1 * (S.saidas[0].V + S.saidas[0].Vf);
    const k = 1 / S.entrada.Vmin + 1 / Vor, T = 1 / (S.par.fsAlvo * 1e3), Cd = S.par.Cd * 1e-12;
    const L0 = T / (2 * L.Pin * k * k);
    const Tv = PI * Math.sqrt(L0 * Cd);
    return ((T - Tv) ** 2) / (2 * L.Pin * T * k * k);
  }

  // projeto completo
  //  x = { N1, Lp[µH], Rcs[Ω], Rhi[kΩ], Rst[kΩ], tvs, espiras?: [Np, Ns1.., Naux], Llk?[µH], mag?: resumo da MagAPI }
  function projetar(S, x) {
    // x.ci troca o CI só neste cálculo (varredura de CIs no Projeto Ótimo)
    if (x.ci && x.ci !== S.ci && S.ciLib.some((k) => k.nome === x.ci)) S = { ...S, ci: x.ci };
    const c = ci(S), so = S.saidas, a = S.aux, E = S.entrada, p = S.par;
    const Lp = x.Lp * 1e-6, Cd = p.Cd * 1e-12, fsmax = c.fsmax * 1e3;
    const esp = Array.isArray(x.espiras) && x.espiras.length === so.length + 2 ? x.espiras.map(Number) : null;
    const N1 = esp ? esp[0] / esp[1] : +x.N1;
    const V1 = so[0].V + so[0].Vf, Vor = N1 * V1;
    // relações e tensões reais (com espiras inteiras) ou ideais
    const Nk = so.map((o, i) => (esp ? esp[0] / esp[1 + i] : Vor / (o.V + o.Vf)));
    const Vo = so.map((o, i) => (i === 0 || !esp ? o.V : (V1 * esp[1 + i]) / esp[1] - o.Vf));
    const Na = esp ? esp[0] / esp[esp.length - 1] : Vor / (a.VDD + a.Vf);
    const VDD = esp ? (V1 * esp[esp.length - 1]) / esp[1] - a.Vf : a.VDD;
    const L = cargas(S, VDD);
    const Pin = L.Pin;

    // pontos de operação: Vin_min e Vin_max, e varredura para os piores casos
    const lo = ponto(Lp, Vor, E.Vmin, Pin, Cd, fsmax), hi = ponto(Lp, Vor, E.Vmax, Pin, Cd, fsmax);
    let pior = { Ipk: 0, D2: 0, Td: Infinity, Ptvs: 0, Pcap: 0, VinIpk: E.Vmin };
    const passos = 50;
    const varre = [];
    for (let i = 0; i <= passos; i++) {
      const Vin = E.Vmin + ((E.Vmax - E.Vmin) * i) / passos;
      const o = ponto(Lp, Vor, Vin, Pin, Cd, fsmax);
      varre.push(o);
      if (o.Ipk > pior.Ipk) { pior.Ipk = o.Ipk; pior.VinIpk = Vin; }
      pior.D2 = Math.max(pior.D2, o.D2);
      pior.Td = Math.min(pior.Td, o.Td);
    }

    // correntes (Vin_min, carga plena)
    const Irms = lo.Ipk * Math.sqrt(lo.D / 3);
    const sec = so.map((o) => { const ipk = (2 * o.I) / lo.D2; const irms = ipk * Math.sqrt(lo.D2 / 3); return { ipk, irms, iac: Math.sqrt(Math.max(irms * irms - o.I * o.I, 0)) }; });
    const Iaux = a.Iext + c.Iop * 1e-3;
    const auxI = { ipk: (2 * Iaux) / lo.D2 }; auxI.irms = auxI.ipk * Math.sqrt(lo.D2 / 3);

    // sensor de corrente
    const Rpk = (p.kcs * c.Vcs) / pior.Ipk;
    const Rcc = c.Kcc > 0 ? (c.Kcc * N1 * c.Vcs) / (2 * p.kccm * L.Ioeq) : null;
    const RcsSug = Rcc ? Math.min(Rpk, Rcc) : Rpk;
    const Rcs = +x.Rcs > 0 ? +x.Rcs : RcsSug;
    const Iocp = c.Vocp / Rcs;
    const margOcp = c.Vocp / (pior.Ipk * Rcs) - 1;
    const Icc = c.Kcc > 0 ? (c.Kcc * N1 * c.Vcs) / (2 * Rcs) : null;
    const Prcs = Irms * Irms * Rcs;

    // FB e partida
    const Vaux = (N1 / Na) * V1;
    const RhiSug = p.Rlo * (Vaux / c.Vfb - 1);
    const Rhi = +x.Rhi > 0 ? +x.Rhi : RhiSug;
    const Vo1fb = c.Vfb * (1 + Rhi / p.Rlo) * (Na / N1) - so[0].Vf;
    const Vfbn = -(E.Vmax / Na) * (p.Rlo / (p.Rlo + Rhi));
    const Ifbn = (E.Vmax / Na - 0.7) / Rhi; // mA (kΩ)
    const Ist = c.Ist * 1e-6, Cv = p.Cvdd * 1e-6;
    const RstSug = (E.Vmin - c.VDDon) / (Ist + (Cv * c.VDDon) / p.tst) / 1e3;
    const Rst = +x.Rst > 0 ? +x.Rst : RstSug;
    const Ich = (E.Vmin - c.VDDon) / (Rst * 1e3) - Ist;
    const tst = Ich > 0 ? (Cv * c.VDDon) / Ich : Infinity;
    const Pst = (E.Vmax - VDD) ** 2 / (Rst * 1e3);

    // grampo (TVS + diodo de bloqueio)
    const tv = tvsDe(S, x.tvs);
    const llkMag = x.mag && isFinite(+x.mag.Llk_uH) && +x.mag.Llk_uH > 0 ? +x.mag.Llk_uH : NaN;
    const LlkH = (isFinite(+x.Llk) && +x.Llk > 0 ? +x.Llk : isFinite(llkMag) ? llkMag : (p.klk / 100) * x.Lp) * 1e-6;
    let Vc = NaN, Rd = NaN, Ptvs = NaN, mult = NaN;
    if (tv) {
      Rd = (tv.Vc - tv.Vbr) / tv.Ipp;
      Vc = tv.Vbr + Rd * pior.Ipk;
      mult = Vc / (Vc - Vor);
      Ptvs = 0;
      varre.forEach((o) => { const vc = tv.Vbr + Rd * o.Ipk; Ptvs = Math.max(Ptvs, 0.5 * LlkH * o.Ipk * o.Ipk * o.fs * (vc / (vc - Vor))); });
    }
    const Vsw = E.Vmax + Vc;

    // chave: condução (Vin_min) e carga capacitiva na entrada em condução (pior Vin)
    const Pcond = c.tipo === "BJT" ? (c.Vce * lo.D * lo.Ipk) / 2 : Irms * Irms * c.Rds;
    let Pcap = 0;
    varre.forEach((o) => { const Vv = Math.max(o.Vin - Vor, 0); Pcap = Math.max(Pcap, 0.5 * Cd * Vv * Vv * o.fs); });
    const Pdio = so.reduce((s, o) => s + o.Vf * o.I, 0) + a.Vf * Iaux;

    // magnético (se escolhido)
    const mg = x.mag || null;
    const Pmag = mg && isFinite(mg.Ptot_W) ? mg.Ptot_W : NaN;

    const Pperdas = (isFinite(Pmag) ? Pmag : 0) + (isFinite(Ptvs) ? Ptvs : 0) + Pcond + Pcap + Prcs;
    const etaEst = L.Pout / (L.Pout + Pperdas + Pdio + L.Pic + Pst);

    // diodos e capacitores de saída
    //  carga entregue ao capacitor por ciclo: corrente do diodo em rampa de ipk a 0 em Td, saída Io
    //  Q = (ipk − Io)²·Td/(2·ipk); ripple = Q/C + ipk·ESR (pior caso na faixa de Vin, carga plena).
    //  Capacitor real: ESR ≈ τ/C (τ = ESR·C da tecnologia, Parâmetros) → C mín. = (Q + ipk·τ)/ΔV.
    //  Com C e ESR escolhidos: C mín. para a ESR escolhida = Q/(ΔV − ipk·ESR); ESR máx. para o C escolhido = (ΔV − Q/C)/ipk.
    const tau = (p.tauC ?? 20) * 1e-6;
    const out = so.map((o, i) => {
      const cap = (Array.isArray(x.cout) && x.cout[i]) || o;
      let Q = 0, ipkM = 0, irmsM = 0;
      varre.forEach((op) => { const ip = (2 * o.I) / op.D2, td = op.Td; Q = Math.max(Q, ((ip - o.I) ** 2 * td) / (2 * ip)); ipkM = Math.max(ipkM, ip); irmsM = Math.max(irmsM, ip * Math.sqrt(op.D2 / 3)); });
      const dV = (o.dV > 0 ? o.dV : 10 * o.V) * 1e-3;
      const C = cap.C * 1e-6, ESR = cap.ESR * 1e-3;
      const CminTec = ((Q + ipkM * tau) / dV) * 1e6;
      const folga = dV - ipkM * ESR;
      return {
        nome: o.nome, Vo: Vo[i], N: Nk[i], ipk: sec[i].ipk, irms: sec[i].irms, iac: sec[i].iac,
        Vrev: o.V + E.Vmax / Nk[i], VrrmMin: p.kdio * (o.V + E.Vmax / Nk[i]),
        // diodo: média = Io; pico e rms no pior caso da faixa de Vin (carga plena); dissipação ≈ Vf·Io
        dio: { med: o.I, pk: ipkM, rms: irmsM, P: o.Vf * o.I },
        C: cap.C, ESR: cap.ESR, dVspec: dV * 1e3, Q, ipkM,
        Cmin: folga > 0 ? (Q / folga) * 1e6 : Infinity,          // para a ESR escolhida
        ESRmax: Math.max(((dV - Q / C) / ipkM) * 1e3, 0),        // para o C escolhido
        CminTec, ESRtec: (tau / (CminTec * 1e-6)) * 1e3,           // pela tecnologia (τ)
        ripple: (Q / C + ESR * ipkM) * 1e3,
        rippleC: (Q / C) * 1e3, rippleESR: ESR * ipkM * 1e3,
        erro: o.V ? Vo[i] / o.V - 1 : 0,
      };
    });
    const VrevAux = VDD + E.Vmax / Na;
    const dioAux = { med: Iaux, pk: 0, rms: 0, P: a.Vf * Iaux };
    varre.forEach((op) => { const ip = (2 * Iaux) / op.D2; dioAux.pk = Math.max(dioAux.pk, ip); dioAux.rms = Math.max(dioAux.rms, ip * Math.sqrt(op.D2 / 3)); });

    // verificações
    const chk = [];
    const add = (nome, ok, valor, lim) => chk.push({ nome, ok, valor, lim });
    add("TVS: V_RWM ≥ k·Vor", tv ? tv.Vrwm >= p.kvrwm * Vor : false, tv ? `${tv.Vrwm} V` : "sem TVS", `≥ ${(p.kvrwm * Vor).toFixed(0)} V`);
    if (tv && tv.Pd > 0) add("Dissipação no TVS", Ptvs <= (p.kPd ?? 0.5) * tv.Pd, `${Ptvs.toFixed(2)} W`, `≤ ${((p.kPd ?? 0.5) * tv.Pd).toFixed(2)} W (${((p.kPd ?? 0.5) * 100).toFixed(0)} % de Pd)`);
    add("Tensão na chave", isFinite(Vsw) && Vsw <= p.kder * c.VBR, `${Vsw.toFixed(0)} V`, `≤ ${(p.kder * c.VBR).toFixed(0)} V`);
    add("Ton máximo (Vin_min)", lo.Ton * 1e6 < c.Tonmax, `${(lo.Ton * 1e6).toFixed(1)} µs`, `< ${c.Tonmax} µs`);
    add("Tdem mínimo (amostragem do FB)", pior.Td * 1e6 >= c.Tdmin, `${(pior.Td * 1e6).toFixed(2)} µs`, `≥ ${c.Tdmin} µs`);
    add("Margem até o OCP", margOcp >= p.ocpMin && margOcp <= p.ocpMax, `${(margOcp * 100).toFixed(0)} %`, `${(p.ocpMin * 100).toFixed(0)}–${(p.ocpMax * 100).toFixed(0)} %`);
    if (c.Kcc > 0) add("CC acima da carga plena", Icc >= p.kccm * L.Ioeq && pior.D2 <= c.Kcc, `Icc ${Icc.toFixed(2)} A, D2 ${pior.D2.toFixed(2)}`, `≥ ${(p.kccm * L.Ioeq).toFixed(2)} A, D2 ≤ ${c.Kcc.toFixed(3)}`);
    if (c.Ipk > 0) add("Corrente no OCP vs CI", Iocp <= c.Ipk, `${Iocp.toFixed(2)} A`, `≤ ${c.Ipk} A`);
    add("VDD na faixa do CI", VDD >= c.VDDmin && VDD <= c.VDDmax, `${VDD.toFixed(1)} V`, `${c.VDDmin}–${c.VDDmax} V`);
    add("Potência vs CI", L.Pout <= c.Pmax, `${L.Pout.toFixed(1)} W`, `≤ ${c.Pmax} W`);
    add("Vo1 pelo divisor do FB", Math.abs(Vo1fb / so[0].V - 1) <= 0.02, `${Vo1fb.toFixed(2)} V`, `±2 %`);
    add("Partida (Vin_min)", isFinite(tst) && tst <= p.tst * 3, isFinite(tst) ? `${tst.toFixed(2)} s` : "não parte", `≤ ${(p.tst * 3).toFixed(1)} s`);
    out.forEach((o) => add(`${o.nome}: ripple da saída`, o.ripple <= o.dVspec * 1.0001, `${o.ripple.toFixed(0)} mV`, `≤ ${o.dVspec.toFixed(0)} mV (C ${o.rippleC.toFixed(0)} + ESR ${o.rippleESR.toFixed(0)} mV)`));
    out.slice(1).forEach((o) => add(`${o.nome}: tensão pelas espiras`, Math.abs(o.erro) <= 0.03, `${o.Vo.toFixed(2)} V`, "±3 %"));
    if (mg) add("Magnético viável", !!mg.viavel, mg.viavel ? "sim" : (mg.motivos || []).join("; "), "");
    else add("Magnético", false, x.magFalha || "não calculado", x.magFalha ? "revise núcleos, materiais e limites" : "use Otimizar magnético");
    if (etaEst < E.eta - 0.03) add("Rendimento estimado", false, `${(etaEst * 100).toFixed(1)} %`, `η assumido ${(E.eta * 100).toFixed(0)} %`);

    const okFly = chk.filter((k) => !k.nome.startsWith("Magnético") && !k.nome.includes("ripple")).every((k) => k.ok);
    const okCap = chk.filter((k) => k.nome.includes("ripple")).every((k) => k.ok);
    return {
      x: { ...x, N1, ci: c.nome }, ci: c, tvs: tv, Vor, N1, Nk, Na, VDD, Vo, esp, cargas: L, Pin, lo, hi, pior, varre,
      Irms, sec, auxI, out, VrevAux, dioAux,
      Rpk, Rcc, RcsSug, Rcs, Iocp, margOcp, Icc, Prcs,
      Vaux, RhiSug, Rhi, Vo1fb, Vfbn, Ifbn, RstSug, Rst, tst, Pst,
      Llk: LlkH * 1e6, Rd, Vc, mult, Ptvs, Vsw, Pcond, Pcap, Pdio, Pmag, Pperdas, etaEst,
      LpSug: lpSugerida(S, N1) * 1e6,
      chk, okFly, okCap, ok: okFly && okCap && !!mg && !!mg.viavel,
    };
  }

  // mapa de frequência (Vin × fração de carga) com pulo de vales
  function mapa(S, R, nV = 11, cargasF = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
    const c = R.ci, E = S.entrada, Lp = R.x.Lp * 1e-6, Cd = S.par.Cd * 1e-12;
    const linhas = [];
    for (let i = 0; i < nV; i++) {
      const Vin = E.Vmin + ((E.Vmax - E.Vmin) * i) / (nV - 1);
      linhas.push({ Vin, pts: cargasF.map((f) => ponto(Lp, R.Vor, Vin, R.Pin * f, Cd, c.fsmax * 1e3)) });
    }
    return { cargas: cargasF, linhas };
  }

  // lista de AWGs disponíveis a partir de texto: "22-29, 34, 37" → [22..29, 34, 37] (vazio = todos da faixa)
  function awgsDisp(txt) {
    const s = new Set();
    String(txt || "").split(/[,;\s]+/).forEach((t) => {
      const m = t.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      const a = +m[1], b = m[2] ? +m[2] : a;
      for (let k = Math.min(a, b); k <= Math.max(a, b); k++) s.add(k);
    });
    return [...s].sort((x, y) => x - y);
  }

  // pinos livres a mais no carretel que o arranjo pede: cada parte cortada (P/2*) termina num pino,
  //  então um enrolamento cortado em n partes pede n − 1 pinos além dos dois dele; ramos em paralelo
  //  (P‖2) usam os mesmos dois pinos
  function pinosExtra(arranjo) {
    const n = {};
    String(arranjo || "").split("\u00b7").map((t) => t.trim()).forEach((t) => { const m = t.match(/^(.+?)(?:\/\d+)?\*$/); if (m) n[m[1]] = (n[m[1]] || 0) + 1; });
    return Object.values(n).reduce((a, c) => a + c - 1, 0);
  }

  // entradas da MagAPI (mesmo formato do .json do otimizador de magnéticos)
  function entradasMag(S, R, extra = {}) {
    const m = S.mag, so = S.saidas, a = S.aux;
    // com lista de AWGs disponíveis: vai em opt.awgs (MagAPI que aceita lista) e a faixa vai do menor ao maior
    //  da lista (MagAPI antiga, que ignora opt.awgs; aí MAG.otimizarDisp troca os fios fora da lista)
    const disp = awgsDisp(m.awgs);
    const awgMin = disp.length ? disp[0] : m.awgMin, awgMax = disp.length ? disp[disp.length - 1] : m.awgMax;
    const allow = (sec) => ({ E: 1, ...(m.litz ? { L: 1 } : {}), ...(sec && m.tiw ? { T: 1 } : {}) });
    const usaEsp = extra.espiras && R.esp;
    const N = usaEsp ? R.esp.slice() : [1, ...R.Nk.map((n) => 1 / n), 1 / R.Na];
    const wind = [
      { name: S.prim.nome || "P", N: N[0], ipk: +R.pior.Ipk.toFixed(4), irms: +R.Irms.toFixed(4), forma: "serra", allow: allow(false), pIni: S.prim.pIni || "", pFim: S.prim.pFim || "" },
      ...so.map((o, i) => ({ name: o.nome, N: N[1 + i], ipk: +R.sec[i].ipk.toFixed(4), irms: +R.sec[i].irms.toFixed(4), forma: "serra", allow: allow(true), pIni: o.pIni || "", pFim: o.pFim || "" })),
      { name: a.nome || "Aux", N: N[N.length - 1], ipk: +R.auxI.ipk.toFixed(5), irms: +R.auxI.irms.toFixed(5), forma: "serra", allow: allow(false), pIni: a.pIni || "", pFim: a.pFim || "" },
    ];
    const w = S.otim.pesos;
    return {
      info: { nome: S.proj.nome, projetista: S.proj.projetista, email: S.proj.email, cliente: S.proj.cliente, codigo: S.proj.codigo, rev: S.proj.rev, obs: S.proj.obs },
      op: { f: +(R.lo.fs / 1e3).toFixed(2), L: +R.x.Lp, T: m.T, Tcore: m.Tcore, NH: m.NH, fluxo: "corrente", V: S.entrada.Vmin, formaV: "quad2" },
      wind,
      tgt: { Bmax: m.Bmax, J: m.J, dT: m.dT, Llk: m.LlkMax, LlkReq: false, gapMax: m.gapMax },
      opt: { tolS: m.tol, tolA: m.tol, awgMin, awgMax, ...(disp.length ? { awgs: disp } : {}), npMax: m.npMax, ligExt: m.ligExt !== false, K: m.K, ...(m.litz ? {} : { litzSel: [] }), foils: [] },
      weights: { P: Math.max(w.perdas, 0.01), L: 0.5 * w.perdas, M: w.fab, V: w.volume, A: w.area },
      coreSel: m.cores.slice(), matSel: m.mats.slice(),
      ...(extra.mag ? restringir(extra.mag, wind) : {}),
    };
  }
  // restringe a busca do otimizador de magnéticos ao magnético escolhido (núcleo, material, arranjo e fios),
  // para que ele reencontre o mesmo projeto e dê o relatório de produção
  function restringir(mg, wind) {
    const mag = mg.magnetico || {}, fios = mag.fios || [];
    const tipo = { round: "E", litz: "L", tiw: "T", foil: "F" };
    fios.forEach((f, i) => { if (wind[i] && tipo[f.tipo]) wind[i].allow = { [tipo[f.tipo]]: 1 }; });
    return {
      coreSel: mag.nucleo ? [mag.nucleo] : undefined, matSel: mag.material ? [mag.material] : undefined,
      customArr: (mag.arranjo || "").split("·").map((t) => t.trim()).filter(Boolean).join(" "),
    };
  }

  return { ponto, projetar, mapa, entradasMag, awgsDisp, pinosExtra, lpSugerida, cargas, ci };
})();
if (typeof module !== "undefined") module.exports = FLY;
