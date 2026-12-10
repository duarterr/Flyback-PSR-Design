// ===================================================================
//  Tela: entradas, projeto manual, otimização (varredura do flyback + MagAPI), mapa de fs, ajuda
// ===================================================================
(() => {
  // ---------- utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, a = {}, ...ch) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(a || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "style") e.style.cssText = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    ch.flat(9).forEach((c) => { if (c === null || c === undefined || c === false) return; e.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); });
    return e;
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const num = (s) => { if (typeof s === "number") return s; const v = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return isFinite(v) ? v : NaN; };
  const fx = (v, d = 2) => (isFinite(v) ? (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
  const fs3 = (v, k = 3) => (isFinite(v) ? (+(+v).toPrecision(k)).toLocaleString("pt-BR", { maximumFractionDigits: 6 }) : "—");
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const set = (o, p, v) => { const ks = p.split("."); const l = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[l] = v; };
  const stx = (ok) => h("span", { class: "st " + (ok === true ? "ok" : ok === false ? "no" : "av") }, ok === true ? "OK" : ok === false ? "REVISAR" : "—");
  // séries E
  const E24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
  const E96 = [1, 1.02, 1.05, 1.07, 1.1, 1.13, 1.15, 1.18, 1.21, 1.24, 1.27, 1.3, 1.33, 1.37, 1.4, 1.43, 1.47, 1.5, 1.54, 1.58, 1.62, 1.65, 1.69, 1.74, 1.78, 1.82, 1.87, 1.91, 1.96, 2, 2.05, 2.1, 2.15, 2.21, 2.26, 2.32, 2.37, 2.43, 2.49, 2.55, 2.61, 2.67, 2.74, 2.8, 2.87, 2.94, 3.01, 3.09, 3.16, 3.24, 3.32, 3.4, 3.48, 3.57, 3.65, 3.74, 3.83, 3.92, 4.02, 4.12, 4.22, 4.32, 4.42, 4.53, 4.64, 4.75, 4.87, 4.99, 5.11, 5.23, 5.36, 5.49, 5.62, 5.76, 5.9, 6.04, 6.19, 6.34, 6.49, 6.65, 6.81, 6.98, 7.15, 7.32, 7.5, 7.68, 7.87, 8.06, 8.25, 8.45, 8.66, 8.87, 9.09, 9.31, 9.53, 9.76];
  const E6 = [1, 1.5, 2.2, 3.3, 4.7, 6.8];
  const serie = (S_, v, modo) => {
    if (!(v > 0)) return v;
    const d = Math.pow(10, Math.floor(Math.log10(v)));
    const c = [...S_.map((x) => x * d / 10), ...S_.map((x) => x * d), ...S_.map((x) => x * d * 10)];
    if (modo === "abaixo") return c.filter((x) => x <= v * 1.0001).pop();
    if (modo === "acima") return c.find((x) => x >= v * 0.9999);
    return c.reduce((a, b) => (Math.abs(b / v - 1) < Math.abs(a / v - 1) ? b : a));
  };
  const rnd = (v) => +(+v).toPrecision(4);
  const baixar = (nome, txt, tipo = "application/json") => {
    const a = h("a", { href: URL.createObjectURL(new Blob([txt], { type: tipo })), download: nome });
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const nomeArq = (s) => (s || "flyback").replace(/[\\/:*?"<>|]+/g, "_").trim();

  // ---------- estado ----------
  const CHAVE = "gedre_flyback_psr_v1";
  const mesclar = (b, o) => {
    if (Array.isArray(b)) return Array.isArray(o) ? o : b;
    if (b && typeof b === "object") { const r = { ...b }; if (o && typeof o === "object") for (const k of Object.keys(o)) r[k] = k in b ? mesclar(b[k], o[k]) : o[k]; return r; }
    return o === undefined ? b : o;
  };
  // o projeto guarda cópias das bibliotecas; acrescenta o que os arquivos de dados têm e o projeto não
  const completar = (st) => {
    [["ciLib", CIS], ["tvsLib", TVS]].forEach(([k, base]) => {
      if (!Array.isArray(st[k])) st[k] = [];
      base.forEach((it) => { if (!st[k].some((x) => x.nome === it.nome)) st[k].push(clone(it)); });
      st[k].forEach((x) => base.forEach((b) => { if (b.nome === x.nome) for (const q of Object.keys(b)) if (x[q] === undefined) x[q] = b[q]; }));
    });
    st.tvsLib.sort((a, b) => a.Vrwm - b.Vrwm);
    if (!st.ciLib.some((c) => c.nome === st.ci)) st.ci = st.ciLib[0].nome;
    return st;
  };
  const abrirEstado = (o) => completar(mesclar(clone(FLY_DEF), o));
  let S = clone(FLY_DEF);
  try { const t = localStorage.getItem(CHAVE); if (t) S = abrirEstado(JSON.parse(t)); } catch {}
  let R = null;          // projeto atual (manual)
  let magLista = [];     // projetos de magnético da última consulta (aba Projeto)
  let OT = { cand: [], rodando: false, parar: false, msg: "" };
  let catalogo = null;
  const salvarLocal = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch {} };

  // ---------- campos ----------
  // linha padrão: rótulo | caixa (alinhada à direita) | unidade. Dicas vão no title, sem texto extra na tela.
  function campo(rot, path, un = "", o = {}) {
    const v = get(S, path);
    const inp = h("input", { class: "num" + (o.edit ? " edit" : ""), type: "text", inputmode: "decimal", value: v === null || v === undefined ? "" : (typeof v === "number" ? String(+v.toPrecision(8)) : String(v)).replace(".", ","),
      onchange: (e) => { const x = num(e.target.value); if (!isFinite(x)) { e.target.value = String(get(S, path)).replace(".", ","); return; } set(S, path, x); mudou(o.re); } });
    return h("div", { class: "f", title: o.dica || o.hint || "" }, h("label", {}, rot), inp, h("span", { class: "u" }, un));
  }
  // campos no estilo do otimizador de magnéticos: grade de 2 colunas (rótulo, caixa, unidade)
  function campoG(rot, path, un = "", o = {}) {
    const v = get(S, path);
    const inp = h("input", { class: "num", type: "text", inputmode: "decimal", value: v === null || v === undefined ? "" : String(+(+v).toPrecision(8)).replace(".", ","),
      onchange: (e) => { const x = num(e.target.value); if (!isFinite(x)) { e.target.value = String(get(S, path)).replace(".", ","); return; } set(S, path, x); mudou(o.re); } });
    return h("label", { class: "fld", title: o.dica || "" }, h("span", { class: "fl" }, rot), inp, h("span", { class: "un" }, un));
  }
  const g2 = (...ch) => h("div", { class: "g2" }, ...ch);
  // texto com o rótulo em cima (como a identificação do otimizador)
  function campoTopo(rot, path, o = {}) {
    return h("label", { class: "fld ff" + (o.largo ? " s2" : "") }, h("span", { class: "fl" }, rot),
      h("input", { type: "text", class: "wide", value: get(S, path) ?? "", onchange: (e) => { set(S, path, e.target.value); if (o.ao) o.ao(e.target.value); salvarLocal(); } }));
  }
  function campoTxt(rot, path, o = {}) {
    return h("div", { class: "f w", title: o.dica || "" }, h("label", {}, rot), h("input", { type: "text", value: get(S, path) ?? "", onchange: (e) => { set(S, path, e.target.value); if (o.ao) o.ao(e.target.value); if (o.calc) mudou(o.re); else salvarLocal(); } }));
  }
  function seletor(rot, valor, ops, aoMudar, un = "") {
    return h("div", { class: "f" }, h("label", {}, rot), h("select", { onchange: (e) => aoMudar(e.target.value) }, ops.map((op) => { const [v, t, a] = Array.isArray(op) ? op : [op, op]; return h("option", { value: v, selected: v === valor, ...(a || {}) }, t); })), h("span", { class: "u" }, un));
  }
  function caixa(rot, path, o = {}) {
    return h("label", { class: "row", style: "margin:4px 0" }, h("input", { type: "checkbox", checked: !!get(S, path), onchange: (e) => { set(S, path, e.target.checked); mudou(o.re); } }), rot);
  }
  // tabela editável de uma lista de objetos
  function tabelaEd(lista, cols, o = {}) {
    const tb = h("tbody");
    lista.forEach((it, i) => {
      tb.appendChild(h("tr", {}, cols.map((c) => h("td", { style: c.w ? `width:${c.w}` : "" },
        c.tipo === "sel" ? h("select", { onchange: (e) => { it[c.k] = e.target.value; mudou(o.re); } }, c.ops.map((op) => h("option", { value: op, selected: it[c.k] === op }, op)))
          : c.tipo === "chk" ? h("input", { type: "checkbox", checked: !!it[c.k], onchange: (e) => { it[c.k] = e.target.checked; mudou(o.re); } })
            : h("input", { class: c.txt ? "" : "num", style: c.w ? "min-width:" + c.w : null, type: "text", value: c.txt ? it[c.k] ?? "" : String(it[c.k] ?? "").replace(".", ","), onchange: (e) => { if (c.txt) it[c.k] = e.target.value; else { const x = num(e.target.value); if (isFinite(x)) it[c.k] = x; } mudou(o.re); } }))),
        o.remover && lista.length > (o.min || 0) ? h("td", {}, h("button", { class: "mini", title: "remover", onclick: () => { lista.splice(i, 1); mudou(true); } }, "×")) : h("td")));
    });
    return h("div", { class: "tw" }, h("table", { class: "ed" }, h("thead", {}, h("tr", {}, cols.map((c) => h("th", { class: c.txt ? "" : "n", title: c.dica || "" }, c.t)), h("th"))), tb));
  }

  // ---------- recálculo ----------
  // reconstruir = refaz também a coluna de entradas (mudança de estrutura ou de valores vindos de fora dela)
  // Um campo alterado dispara "change" ao perder o foco, ou seja, no mousedown de um botão.
  // Refazer a tela nesse instante troca o botão por outro e o clique se perde; por isso,
  // com o botão do mouse pressionado, o redesenho espera o clique terminar.
  let _pressionado = false, _pendente = null;
  document.addEventListener("pointerdown", () => (_pressionado = true), true);
  document.addEventListener("pointerup", () => setTimeout(() => { _pressionado = false; if (_pendente) { const r = _pendente.r; _pendente = null; redesenhar(r); } }, 60), true);
  function redesenhar(reconstruir) {
    if (reconstruir) renderTudo(); else { renderDir(); atualizarSug(); renderVisivel(); }
  }
  function mudou(reconstruir) {
    salvarLocal();
    calcular();
    if (_pressionado) { _pendente = { r: !!reconstruir || !!(_pendente && _pendente.r) }; return; }
    redesenhar(reconstruir);
  }
  function calcular() {
    if (!S.ciLib.some((c) => c.nome === S.ci)) S.ci = S.ciLib[0].nome;
    // espiras só vêm do magnético escolhido; sem magnético, relações ideais a partir de N1
    if (!S.manual.mag) S.manual.espiras = null;
    try { R = FLY.projetar(S, S.manual); } catch (e) { R = null; console.error(e); }
  }

  // ---------- projeto de saída: o manual ou o resultado ótimo selecionado ----------
  let SAI = null; // candidato do Projeto ótimo escolhido (null = projeto manual)
  function saida() {
    if (!SAI || !SAI.R) return { S, R, nome: "Projeto manual", man: true };
    const c = SAI, k = OT.cand.indexOf(c);
    const Sx = { ...S, ci: c.x.ci || S.ci, manual: { ...S.manual, ...c.x }, saidas: S.saidas.map((o, i) => ({ ...o, ...(c.x.cout && c.x.cout[i] ? c.x.cout[i] : {}) })) };
    return { S: Sx, R: c.R, nome: `Projeto ótimo #${k >= 0 ? k + 1 : "?"}`, man: false };
  }
  // abas que mostram o projeto de saída: refaz a que estiver aberta
  function renderVisivel() {
    if (!$("#p-res").hidden) renderResumo();
    if (!$("#p-graf").hidden) renderGraficos();
  }

  // ---------- cabeçalho e abas ----------
  function renderCab() {
    document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => abrirAba(b.dataset.t)));
    $("#arq").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then((t) => { try { S = abrirEstado(JSON.parse(t)); magLista = []; OT.cand = []; SAI = null; mudou(true); status(`Projeto aberto: ${f.name}`); } catch (err) { alert("Arquivo inválido: " + err.message); } });
      e.target.value = "";
    };
  }
  function pjbar(...extra) {
    return h("div", { class: "pjbar" },
      h("button", { class: "bs", title: "Volta ao projeto padrão (as bibliotecas dos arquivos são mantidas)", onclick: () => { if (confirm("Começar um projeto novo com os valores padrão? O projeto atual não salvo será perdido.")) { S = completar(clone(FLY_DEF)); magLista = []; OT.cand = []; SAI = null; mudou(true); status("Projeto novo."); } } }, "Novo"),
      h("button", { class: "bs", title: "Abrir um projeto salvo (.flyback.json)", onclick: () => $("#arq").click() }, "Abrir"),
      h("button", { class: "bs", title: "Salva entradas, escolhas, magnético e bibliotecas do projeto (.flyback.json)", onclick: () => { baixar(nomeArq(S.proj.nome) + ".flyback.json", JSON.stringify(S, null, 1)); status("Projeto salvo."); } }, "Salvar"),
      h("div", { class: "sp" }), ...extra);
  }
  // aviso flutuante (popup curto no canto; não muda aba nem rolagem)
  let _toast = null;
  function status(t, ms = 3500) {
    const e = $("#toast"); if (!e) return;
    e.textContent = t; e.classList.add("on");
    clearTimeout(_toast); _toast = setTimeout(() => e.classList.remove("on"), ms);
  }
  function abrirAba(t) {
    if (!document.getElementById("p-" + t)) t = "proj";
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    document.querySelectorAll(".pane").forEach((p) => (p.hidden = p.id !== "p-" + t));
    if (t === "res") renderResumo();
    if (t === "graf") renderGraficos();
    if (t === "ident") previa();
    try { sessionStorage.setItem("aba", t); } catch {}
  }

  // ---------- MagAPI ----------
  function conectar() {
    MAG.onEstado = (st, msg) => { const e = $("#apiSt"); e.className = "api " + st; e.lastChild.textContent = msg; };
    MAG.iniciar(S.mag.url).then(async () => {
      try { const c = await MAG.catalogo(); if (c && c.ok) { catalogo = c; renderEsq(); } } catch {}
    }).catch(() => {});
  }

  // ---------- coluna da esquerda: seções colapsáveis ----------
  const card = (titulo, ...ch) => h("div", { class: "card" }, h("div", { class: "ch" }, typeof titulo === "string" ? h("b", {}, titulo) : titulo), ...ch);
  let ABERTOS = new Set(["ident", "ent", "sai"]);
  try { const t = sessionStorage.getItem("secs"); if (t) ABERTOS = new Set(JSON.parse(t)); } catch {}
  function sec(id, titulo, nota, ...ch) {
    const d = h("details", { class: "sec", open: ABERTOS.has(id) },
      h("summary", {}, titulo, nota ? h("span", { class: "snota", "data-sug": nota.k || null }, nota.t || "") : null),
      h("div", { class: "secb" }, ...ch));
    d.addEventListener("toggle", () => { if (d.open) ABERTOS.add(id); else ABERTOS.delete(id); try { sessionStorage.setItem("secs", JSON.stringify([...ABERTOS])); } catch {} });
    return d;
  }
  // lista de opções marcáveis, com "todos" e "nenhum"
  const chipsDe = (lista, sel, aoMudar, filtrar) => {
    const box = h("div", { class: "chips" }, lista.map((n) => h("label", { class: "chip" + (sel.includes(n) ? " on" : "") },
      h("input", { type: "checkbox", value: n, checked: sel.includes(n), onchange: (e) => { const i = sel.indexOf(n); if (e.target.checked && i < 0) sel.push(n); if (!e.target.checked && i >= 0) sel.splice(i, 1); e.target.parentNode.classList.toggle("on", e.target.checked); aoMudar(); } }), n)));
    const todos = (on) => () => {
      sel.splice(0, sel.length);
      box.querySelectorAll("label").forEach((l) => { const cb = l.querySelector("input"); const vis = l.style.display !== "none"; const v = on ? (vis ? true : cb.checked) : false; cb.checked = v; l.classList.toggle("on", v); if (v) sel.push(cb.value); });
      aoMudar();
    };
    const filtro = filtrar ? h("input", { type: "search", placeholder: "filtrar (ex.: EFD, RM, PQ)", style: "width:100%;margin-bottom:4px", oninput: (e) => { const q = e.target.value.toLowerCase(); box.querySelectorAll("label").forEach((l) => (l.style.display = l.textContent.toLowerCase().includes(q) ? "" : "none")); } }) : null;
    return h("div", { class: "chw" }, h("div", { class: "chsel" }, h("button", { class: "lk", onclick: todos(true) }, "todos"), h("button", { class: "lk", onclick: todos(false) }, "nenhum")), filtro, box);
  };
  const subt = (t) => h("h3", {}, t);
  function linhaSug(rot, k, usar) {
    return h("div", { class: "sug" }, rot, h("b", { "data-sug": k }), usar ? h("button", { class: "mini", onclick: usar }, "usar") : null);
  }
  const n1Max = () => { const V1 = S.saidas[0].V + S.saidas[0].Vf; return Math.max(...S.tvsLib.map((k) => k.Vrwm)) / S.par.kvrwm / V1; };
  // textos que dependem do cálculo, atualizados sem refazer a coluna (o foco nos campos não se perde)
  function atualizarSug() {
    const o = S.otim;
    const nCi = S.ciLib.filter((c) => o.cis.includes(c.nome)).length, nTv = S.tvsLib.filter((t) => o.tvs.includes(t.nome)).length;
    const t = {
      otN: `${faixa(o.N1).length * faixa(o.Lp).length * nCi} pontos × ${nTv} TVS`,
      entN: `${fx(S.entrada.Vmin, 0)}–${fx(S.entrada.Vmax, 0)} V`,
      saiN: S.saidas.map((s) => `${fx(s.V, 0)} V/${fx(s.I, 2)} A`).join(" · "),
      n1max: fx(n1Max(), 2),
    };
    if (R) {
      Object.assign(t, {
        vor: `Vor = ${fx(R.Vor, 1)} V` + (Array.isArray(S.manual.espiras) ? ` · espiras do magnético: ${R.esp.join(":")} (N1 = ${fx(R.N1, 3)})` : ""),
        Lp: fx(R.LpSug, 0) + " µH", Rcs: fx(R.RcsSug, 3) + " Ω", Rhi: fx(R.RhiSug, 1) + " kΩ", Rst: fx(R.RstSug, 0) + " kΩ",
        manN: `${S.ci} · N1 ${fx(R.N1, 2)} · ${fx(R.x.Lp, 0)} µH`,
      });
      R.out.forEach((o, i) => { t["C" + i] = isFinite(o.Cmin) ? fx(o.Cmin, 1) + " µF" : "ESR alta demais"; t["E" + i] = o.ESRmax > 0 ? fx(o.ESRmax, 0) + " mΩ" : "C pequeno demais"; const C = rnd(serie(E6, o.CminTec, "acima")); t["T" + i] = `${fx(C, 0)} µF / ${fx((S.par.tauC / C) * 1e3, 0)} mΩ`; });
      document.querySelectorAll("option[data-tvs]").forEach((op) => { const tv = S.tvsLib.find((x) => x.nome === op.value); op.textContent = op.value + (tv && tv.Vrwm >= S.par.kvrwm * R.Vor ? "" : " (V_RWM baixo)"); });
    }
    document.querySelectorAll("[data-sug]").forEach((e) => { if (e.dataset.sug in t) e.textContent = t[e.dataset.sug]; });
  }

  function secIdent() {
    const ao = (v) => { const e = document.querySelector('[data-sug="identN"]'); if (e) e.textContent = v; };
    return sec("ident", "Identificação do projeto", { k: "identN", t: S.proj.nome || "" },
      h("div", { class: "g2 gid" },
        campoTopo("Nome do projeto", "proj.nome", { largo: true, ao }),
        campoTopo("Projetista", "proj.projetista"), campoTopo("E-mail / contato", "proj.email"),
        campoTopo("Cliente / aplicação", "proj.cliente"), campoTopo("Código do item", "proj.codigo"),
        campoTopo("Revisão", "proj.rev"),
        h("label", { class: "fld ff s2" }, h("span", { class: "fl" }, "Observações"), h("textarea", { rows: 2, onchange: (e) => { S.proj.obs = e.target.value; salvarLocal(); } }, S.proj.obs || ""))));
  }
  function secEntrada() {
    return sec("ent", "Entrada", { k: "entN" },
      g2(campoG("Vin mín.", "entrada.Vmin", "V"), campoG("Vin máx.", "entrada.Vmax", "V"),
        campoG("η assumido", "entrada.eta", "", { dica: "Pin = Pout/η + P_CI" })));
  }
  function secSaidas() {
    const enr = [[S.prim, "Primário"], ...S.saidas.map((o) => [o, "Saída " + o.nome]), [S.aux, "Auxiliar"]];
    const pino = (o, k) => h("input", { type: "text", value: o[k] || "", onchange: (e) => { o[k] = e.target.value.trim(); salvarLocal(); } });
    return sec("sai", "Saídas", { k: "saiN" },
      tabelaEd(S.saidas, [{ k: "nome", t: "Nome", txt: 1, w: "56px" }, { k: "V", t: "V" }, { k: "I", t: "I (A)" }, { k: "Vf", t: "Vf (V)", dica: "Queda no diodo" }, { k: "dV", t: "Ripple (mV)", dica: "Ripple de tensão máximo (pico a pico) na saída: dimensiona C e ESR" }], { remover: true, min: 1, re: true }),
      S.saidas.length < 5 ? h("button", { class: "mini", style: "margin-top:6px", onclick: () => { S.saidas.push({ nome: "S" + (S.saidas.length + 1), V: 12, I: 0.1, Vf: 0.7, dV: 120, C: 100, ESR: 50, pIni: "", pFim: "" }); mudou(true); } }, "+ saída") : null,
      subt("Auxiliar"),
      tabelaEd([S.aux], [{ k: "nome", t: "Nome", txt: 1, w: "56px" }, { k: "VDD", t: "VDD (V)", dica: "Tensão no VDD com as espiras ideais" }, { k: "Iext", t: "I ext. (A)", dica: "Carga além do CI" }, { k: "Vf", t: "Vf (V)" }], { re: true }),
      subt("Enrolamentos"),
      h("table", { class: "ed pinos" }, h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "Nome"), h("th", { class: "n" }, "Início (ponto)"), h("th", { class: "n" }, "Fim"))),
        h("tbody", {}, enr.map(([o, rot]) => h("tr", {}, h("td", { class: "mut" }, rot), h("td", {}, o === S.prim ? h("input", { type: "text", value: o.nome, onchange: (e) => { o.nome = e.target.value.trim() || "P"; mudou(true); } }) : h("b", {}, o.nome)), h("td", {}, pino(o, "pIni")), h("td", {}, pino(o, "pFim")))))));
  }
  function secPar() {
    return sec("par", "Parâmetros do projeto", null,
      g2(campoG("Cd (nó da chave)", "par.Cd", "pF", { dica: "Tv = π·√(Lp·Cd); perda capacitiva ½·Cd·(Vin−Vor)²·fs" }),
        campoG("Derating Vchave", "par.kder", "", { dica: "Tensão na chave ≤ k·V_BR" }),
        campoG("Uso do CS", "par.kcs", "", { dica: "Vcs_alvo = k·Vcs" }), campoG("Margem do CC", "par.kccm", "", { dica: "Icc ≥ k·Io (carga plena)" }),
        campoG("OCP margem mín.", "par.ocpMin"), campoG("OCP margem máx.", "par.ocpMax"),
        campoG("V_RWM ≥ k·Vor", "par.kvrwm", "", { re: true }), campoG("P_TVS ≤ k·Pd", "par.kPd"),
        campoG("Vrrm ≥ k·Vrev", "par.kdio"), campoG("ESR·C Cout", "par.tauC", "µs", { re: true, dica: "Constante da tecnologia: ≈ 10–30 µs eletrolítico low-ESR, ≈ 2–5 µs polímero" }),
        campoG("R_FB inferior", "par.Rlo", "kΩ"), campoG("C_VDD", "par.Cvdd", "µF"),
        campoG("Partida alvo", "par.tst", "s"), campoG("Dispersão s/ mag.", "par.klk", "% Lp", { dica: "Com o magnético da MagAPI, usa a dispersão calculada por ela" }),
        campoG("fs alvo (Lp sug.)", "par.fsAlvo", "kHz", { re: true })));
  }
  // card de entradas dentro da subaba (recolhível, aberto por padrão), campos em colunas
  function cardEntradas(id, titulo, nota, ...grupos) {
    let fech = false; try { fech = !!sessionStorage.getItem("fech_" + id); } catch {}
    const d = h("details", { class: "sec inc", open: !fech },
      h("summary", {}, titulo, nota ? h("span", { class: "snota", "data-sug": nota.k }) : null),
      h("div", { class: "secb ingrid" }, grupos.filter(Boolean).map((g) => h("div", { class: "ing" }, g))));
    d.addEventListener("toggle", () => { try { sessionStorage.setItem("fech_" + id, d.open ? "" : "1"); } catch {} });
    return d;
  }
  function secManual() {
    const M = S.manual, so = S.saidas;
        const usar = (f) => () => { f(); mudou(true); };
    const tipico = (i) => { const C = rnd(serie(E6, R.out[i].CminTec, "acima")); return { C, ESR: Math.floor((S.par.tauC / C) * 1e3) }; };
    return cardEntradas("manIn", "Escolhas do projeto manual", { k: "manN" },
      [subt("Conversor"),
        seletor("CI", S.ci, S.ciLib.map((c) => c.nome), (v) => { S.ci = v; mudou(true); }),
        seletor("TVS do grampo", M.tvs, S.tvsLib.map((t) => [t.nome, t.nome, { "data-tvs": 1 }]), (v) => { M.tvs = v; mudou(); }),
        campo("Np/Ns1 (N1)", "manual.N1", "", { edit: true, re: true }),
        linhaSug("Máx. (maior V_RWM dos TVS):", "n1max", usar(() => (M.N1 = Math.floor(n1Max() * 100) / 100))),
        h("div", { class: "sug", "data-sug": "vor" }),
        campo("Indutância do primário Lp", "manual.Lp", "µH", { edit: true }),
        linhaSug(`Sugerida p/ ${S.par.fsAlvo} kHz:`, "Lp", usar(() => (M.Lp = Math.round(R.LpSug / 10) * 10)))],
      [subt("Resistores"),
        campo("Rcs", "manual.Rcs", "Ω", { edit: true }),
        linhaSug("Sugerido:", "Rcs", usar(() => (M.Rcs = rnd(serie(E24, R.RcsSug, "abaixo"))))),
        campo("R_FB superior", "manual.Rhi", "kΩ", { edit: true }),
        linhaSug("Sugerido:", "Rhi", usar(() => (M.Rhi = rnd(serie(E96, R.RhiSug))))),
        campo("R_start (total)", "manual.Rst", "kΩ", { edit: true }),
        linhaSug("Sugerido:", "Rst", usar(() => (M.Rst = rnd(serie(E24, R.RstSug))))),
        h("div", { class: "row", style: "justify-content:flex-end;margin-top:10px" },
          h("button", { class: "b2", title: "Rcs, R_FB, R_start e capacitores típicos (ESR·C = τ) nos valores sugeridos", onclick: () => { M.Rcs = rnd(serie(E24, R.RcsSug, "abaixo")); M.Rhi = rnd(serie(E96, R.RhiSug)); M.Rst = rnd(serie(E24, R.RstSug)); so.forEach((o, i) => Object.assign(o, tipico(i))); mudou(true); status("Valores sugeridos aplicados."); } }, "Usar todos os sugeridos"))],
      [subt("Capacitores de saída"),
        ...so.map((o, i) => [
          campo(`Cout ${o.nome}`, `saidas.${i}.C`, "µF", { edit: true }),
          linhaSug("Mín. p/ esta ESR:", "C" + i, usar(() => { if (isFinite(R.out[i].Cmin)) o.C = rnd(serie(E6, R.out[i].Cmin, "acima")); })),
          campo(`ESR ${o.nome}`, `saidas.${i}.ESR`, "mΩ", { edit: true }),
          linhaSug("Máx. p/ este C:", "E" + i, usar(() => (o.ESR = Math.floor(R.out[i].ESRmax)))),
          linhaSug(`Típico (ESR·C = ${fx(S.par.tauC, 0)} µs):`, "T" + i, usar(() => Object.assign(o, tipico(i)))),
        ])]);
  }
  function secOtim() {
    const o = S.otim;
    if (!Array.isArray(o.cis)) o.cis = [S.ci];
    if (o.auto === undefined) o.auto = true;
    const fx3 = (rot, k, un) => h("div", { class: "f f3" }, h("label", {}, rot),
      ...["min", "max", "passo"].map((q) => { const ro = o.auto && q !== "passo"; return h("input", { class: "num" + (ro ? " auto" : ""), "data-fx": k + "." + q, readonly: ro, type: "text", value: String(o[k][q]).replace(".", ","), title: ro ? "automático" : q,
        onchange: (e) => { const v = num(e.target.value); if (isFinite(v) && v > 0) { o[k][q] = v; if (o.auto) limitesAuto(); salvarLocal(); atualizarSug(); } else e.target.value = String(o[k][q]).replace(".", ","); } }); }), h("span", { class: "u" }, un));
    const mud = () => { salvarLocal(); if (o.auto) limitesAutoDep(); atualizarSug(); };
    return cardEntradas("otIn", "Varredura do projeto ótimo", { k: "otN" },
      [h("div", { class: "f f3 cab" }, h("span"), h("span", {}, "mín."), h("span", {}, "máx."), h("span", {}, "passo"), h("span")),
        fx3("Np/Ns1 (N1)", "N1", ""), fx3("Lp", "Lp", "µH"),
        h("label", { class: "row", style: "margin:2px 0 4px;justify-content:flex-end", title: "Mín. e máx. pela região onde o flyback passa nas verificações com os CIs e TVS marcados; você escolhe só o passo" },
          h("input", { type: "checkbox", checked: o.auto, onchange: (e) => { o.auto = e.target.checked; if (o.auto) limitesAuto(); salvarLocal(); renderDir(true); } }), "limites automáticos"),
        o.auto ? campo("fs mín. (Vin mín.)", "otim.fsMin", "kHz", { re: false, dica: "Limita a Lp máxima" }) : null,
        campo("Magnéticos por ponto", "otim.magPorPonto", "", { re: false }),
        campo("Máx. de pontos à MagAPI", "otim.maxPontos", "", { re: false, dica: "Com mais pontos viáveis, vão os melhores pela nota analítica (energia ½·Lp·Ipk² no lugar do volume)" })],
      [subt("CIs"), chipsDe(S.ciLib.map((c) => c.nome), o.cis, mud),
        subt("TVS"), chipsDe(S.tvsLib.map((t) => t.nome), o.tvs, mud)],
      [subt("Critérios (pesos)"),
        h("div", { class: "crit" }, CRIT.map(([k, t, d]) => h("div", { class: "rng", title: d || t }, h("span", {}, t),
          h("input", { type: "range", min: 0, max: 1, step: 0.05, value: o.pesos[k] ?? 0, oninput: (e) => { o.pesos[k] = +e.target.value; e.target.nextSibling.textContent = fx(+e.target.value, 2); }, onchange: () => { salvarLocal(); if (OT.cand.length) { pontuar(); renderOtRes(); } } }),
          h("b", { class: "mono small" }, fx(o.pesos[k] ?? 0, 2)))))]);
  }
  function secMag() {
    const nucs = catalogo ? catalogo.nucleos.map((c) => c.nome) : S.mag.cores;
    const mats = catalogo ? catalogo.materiais.map((m) => m.nome) : S.mag.mats;
    return sec("mag", "Magnético (MagAPI)", { t: catalogo ? `${catalogo.nucleos.length} núcleos` : "sem catálogo" },
      h("label", { class: "fld ff" }, h("span", { class: "fl" }, "Endereço da MagAPI"), h("div", { class: "row", style: "margin:0;gap:4px;flex-wrap:nowrap" }, h("input", { type: "text", style: "flex:1;min-width:0", value: S.mag.url, onchange: (e) => { S.mag.url = e.target.value.trim(); salvarLocal(); conectar(); } }), h("button", { class: "mini", title: "reconectar", onclick: conectar }, "↻"))),
      subt("Núcleos"), chipsDe(nucs, S.mag.cores, salvarLocal, true),
      subt("Materiais"), chipsDe(mats, S.mag.mats, salvarLocal),
      subt("Limites e busca"),
      g2(campoG("B máx.", "mag.Bmax", "T"), campoG("J máx.", "mag.J", "A/mm²"),
        campoG("ΔT máx.", "mag.dT", "°C"), campoG("Tol. espiras", "mag.tol", "%", { dica: "Vale para todos os secundários e o auxiliar" }),
        campoG("Fios em paralelo", "mag.npMax"), campoG("Fios candidatos", "mag.K", "", { dica: "Candidatos de fio por enrolamento" }),
        campoG("AWG mín.", "mag.awgMin"), campoG("AWG máx.", "mag.awgMax"),
        h("label", { class: "fld ff", title: "Lista dos AWGs que há para enrolar, como 22-29, 34, 37. Vazio: todos de AWG mín. a AWG máx. Com lista, a faixa pedida à MagAPI vai do menor ao maior da lista e os fios fora dela são trocados pelos da lista (cada troca é reavaliada na MagAPI)." },
          h("span", { class: "fl" }, "AWGs disponíveis"), h("input", { type: "text", placeholder: "todos da faixa", value: S.mag.awgs || "", onchange: (e) => { S.mag.awgs = e.target.value.trim(); salvarLocal(); } })),
        campoG("T cobre", "mag.T", "°C"), campoG("T núcleo", "mag.Tcore", "°C"),
        campoG("Projetos (manual)", "mag.maxProj", "", { dica: "Magnéticos devolvidos no projeto manual" })),
      h("div", { class: "row", style: "margin-top:6px;gap:16px" }, caixa("Permitir litz", "mag.litz"), caixa("Permitir TIW nos secundários", "mag.tiw"),
        h("span", { title: "Também testa arranjos ligados nos pinos do carretel: partes cortadas (P/2* S P/2*, cada corte pede um pino livre a mais) e ramos em paralelo no mesmo par de pinos (P‖2 S P‖2). Desligado: só fio contínuo." }, caixa("Ligar partes nos pinos (P/2*, P‖2)", "mag.ligExt"))));
  }
  function renderEsq() {
    const col = $("#esq"); if (!col) return;
    const ant = $("#inputs"), sc = ant ? ant.scrollTop : 0;
    col.innerHTML = "";
    const inp = h("aside", { id: "inputs" }, secIdent(), secEntrada(), secSaidas(), secPar(), secMag());
    col.append(pjbar(), inp);
    inp.scrollTop = sc;
    atualizarSug();
  }
  // ---------- blocos de resultado de um projeto (usados no Projeto manual e no Resumo) ----------
  function blocos(Sx, Rx, o = {}) {
    const so = Sx.saidas, L = Rx.cargas, M = Sx.manual;
    const reprov = Rx.chk.filter((c) => c.ok === false);
    const kv = (pares) => h("div", { class: "kv" }, pares.flatMap(([a, b]) => [h("div", {}, a), h("div", {}, b)]));
    const th = (t, n) => h("th", { class: n ? "n" : "" }, t);
    return h("div", { class: "rgrid" },
      h("div", { class: "card larga" }, h("h2", {}, "Verificações", h("span", { class: "sp" }), reprov.length ? h("span", { class: "st no" }, reprov.length + " a revisar") : h("span", { class: "st ok" }, "todas OK")),
        h("table", { class: "chk" }, h("tbody", {}, Rx.chk.map((c) => h("tr", {}, h("td", {}, stx(c.ok)), h("td", {}, c.nome), h("td", { class: "n" }, c.valor), h("td", { class: "mut" }, c.lim)))))),
      h("div", { class: "card" }, h("h2", {}, "Magnético"),
        M.mag ? magResumo(M.mag) : h("div", { class: "mut small" }, `Sem magnético; dispersão de ${fx(Sx.par.klk, 1)} % de Lp.`),
        o.mag ? [M.mag ? h("div", { class: "row", style: "margin-top:6px" }, h("button", { class: "mini", onclick: () => { S.manual.mag = null; S.manual.espiras = null; mudou(true); } }, "limpar magnético")) : null,
          h("div", { id: "magMsg", class: "small mut", style: "margin-top:6px" }, magMsg), magTabela()] : null),
      h("div", { class: "card" }, h("h2", {}, "Ponto de operação (carga plena)"),
        h("table", {}, h("thead", {}, h("tr", {}, th(""), th(`Vin ${fx(Sx.entrada.Vmin, 0)} V`, 1), th(`Vin ${fx(Sx.entrada.Vmax, 0)} V`, 1))),
          h("tbody", {}, [["fs (kHz)", (p) => fx(p.fs / 1e3, 1)], ["Vale", (p) => p.n], ["Ipk primário (A)", (p) => fx(p.Ipk, 3)], ["Ton (µs)", (p) => fx(p.Ton * 1e6, 2)], ["Tdem (µs)", (p) => fx(p.Td * 1e6, 2)], ["D", (p) => fx(p.D, 3)], ["D2", (p) => fx(p.D2, 3)]]
            .map(([t, f]) => h("tr", {}, h("td", {}, t), h("td", { class: "n" }, f(Rx.lo)), h("td", { class: "n" }, f(Rx.hi)))))),
        h("div", { style: "margin-top:8px" }, kv([["CI", Rx.ci.nome], ["Pout / Pin", `${fx(L.Pout, 2)} / ${fx(Rx.Pin, 2)} W`], ["Vor", fx(Rx.Vor, 1) + " V"], ["Ipk máx. na faixa de Vin", `${fx(Rx.pior.Ipk, 3)} A (${fx(Rx.pior.VinIpk, 0)} V)`], ["Valley delay Tv", fx(Rx.lo.Tv * 1e6, 2) + " µs"], ["VDD (espiras)", fx(Rx.VDD, 2) + " V"]]))),
      h("div", { class: "card" }, h("h2", {}, "Enrolamentos"),
        h("table", {}, h("thead", {}, h("tr", {}, th("Enrol."), th("Np/Nx", 1), th("Nx/Np", 1), th("Espiras", 1), th("Ipk (A)", 1), th("Irms (A)", 1))),
          h("tbody", {}, h("tr", {}, h("td", {}, Sx.prim.nome), h("td", { class: "n" }, "1"), h("td", { class: "n" }, "1"), h("td", { class: "n" }, Rx.esp ? Rx.esp[0] : "—"), h("td", { class: "n" }, fx(Rx.pior.Ipk, 3)), h("td", { class: "n" }, fx(Rx.Irms, 3))),
            so.map((q, i) => h("tr", {}, h("td", {}, q.nome), h("td", { class: "n" }, fx(Rx.Nk[i], 3)), h("td", { class: "n" }, fx(1 / Rx.Nk[i], 4)), h("td", { class: "n" }, Rx.esp ? Rx.esp[1 + i] : "—"), h("td", { class: "n" }, fx(Rx.sec[i].ipk, 3)), h("td", { class: "n" }, fx(Rx.sec[i].irms, 3)))),
            h("tr", {}, h("td", {}, Sx.aux.nome), h("td", { class: "n" }, fx(Rx.Na, 3)), h("td", { class: "n" }, fx(1 / Rx.Na, 4)), h("td", { class: "n" }, Rx.esp ? Rx.esp[Rx.esp.length - 1] : "—"), h("td", { class: "n" }, fx(Rx.auxI.ipk, 4)), h("td", { class: "n" }, fx(Rx.auxI.irms, 4)))))),
      h("div", { class: "card" }, h("h2", {}, "Componentes"),
        kv([["Rcs (sugerido)", `${fx(Rx.Rcs, 3)} Ω (${fx(Rx.RcsSug, 3)})`], ["Corrente no OCP", fx(Rx.Iocp, 3) + " A"], ["Corrente do CC (ref. saída 1)", Rx.Icc ? fx(Rx.Icc, 2) + " A" : "pino CC"], ["Dissipação no Rcs", fx(Rx.Prcs, 3) + " W"],
          ["R_FB sup./inf.", `${fx(Rx.Rhi, 1)} / ${fx(Sx.par.Rlo, 1)} kΩ`], ["Vo1 resultante", fx(Rx.Vo1fb, 2) + " V"], ["FB na condução", `${fx(Rx.Vfbn, 1)} V, ${fx(Rx.Ifbn, 2)} mA`],
          ["R_start / partida / dissipação", `${fx(Rx.Rst, 0)} kΩ / ${isFinite(Rx.tst) ? fx(Rx.tst, 2) + " s" : "não parte"} / ${fx(Rx.Pst, 3)} W`], ["TVS / V_C estimado", `${Rx.tvs ? Rx.tvs.nome : "—"} / ${fx(Rx.Vc, 0)} V`],
          ["Tensão máx. na chave", fx(Rx.Vsw, 0) + " V"], ["Diodo de bloqueio (Vrrm mín.)", fx(1.2 * (Sx.entrada.Vmax + Rx.Vor), 0) + " V"]]),
        h("h3", {}, "Diodos"),
        h("table", {}, h("thead", {}, h("tr", {}, th("Saída"), th("Vo (espiras)", 1), th("Vrev", 1), th("Vrrm mín.", 1), th("I média", 1), th("I pico", 1), th("I rms", 1), th("P ≈ Vf·I", 1))),
          h("tbody", {}, Rx.out.map((q) => h("tr", {}, h("td", {}, q.nome), h("td", { class: "n" }, fx(q.Vo, 2) + " V"), h("td", { class: "n" }, fx(q.Vrev, 0) + " V"), h("td", { class: "n" }, fx(q.VrrmMin, 0) + " V"),
            h("td", { class: "n" }, fx(q.dio.med, 3) + " A"), h("td", { class: "n" }, fx(q.dio.pk, 2) + " A"), h("td", { class: "n" }, fx(q.dio.rms, 2) + " A"), h("td", { class: "n" }, fx(q.dio.P, 3) + " W"))),
            h("tr", {}, h("td", {}, Sx.aux.nome), h("td", { class: "n" }, fx(Rx.VDD, 2) + " V"), h("td", { class: "n" }, fx(Rx.VrevAux, 0) + " V"), h("td", { class: "n" }, fx(Sx.par.kdio * Rx.VrevAux, 0) + " V"),
              h("td", { class: "n" }, fx(Rx.dioAux.med, 3) + " A"), h("td", { class: "n" }, fx(Rx.dioAux.pk, 2) + " A"), h("td", { class: "n" }, fx(Rx.dioAux.rms, 2) + " A"), h("td", { class: "n" }, fx(Rx.dioAux.P, 3) + " W")))),
        h("p", { class: "muted", style: "margin-top:6px" }, "Corrente de pico e rms dos diodos no pior caso da faixa de Vin, com carga plena; média = corrente da saída. Diodo de bloqueio do grampo: pico = Ipk do primário (" + fx(Rx.pior.Ipk, 2) + " A).")),
      h("div", { class: "card" }, h("h2", {}, "Capacitores de saída"),
        h("table", {}, h("thead", {}, h("tr", {}, th("Saída"), th("C / ESR", 1), th("Ripple C + ESR", 1), th("Máx.", 1), th("I rms", 1))),
          h("tbody", {}, Rx.out.map((q) => h("tr", {}, h("td", {}, q.nome), h("td", { class: "n" }, `${fx(q.C, 0)} µF / ${fx(q.ESR, 0)} mΩ`),
            h("td", { class: "n" + (q.ripple > q.dVspec * 1.0001 ? " ruim" : "") }, `${fx(q.rippleC, 0)} + ${fx(q.rippleESR, 0)} = ${fx(q.ripple, 0)} mV`), h("td", { class: "n" }, fx(q.dVspec, 0) + " mV"), h("td", { class: "n" }, fx(q.iac, 2) + " A"))))),
        h("div", { style: "margin-top:8px" }, kv(Rx.out.flatMap((q) => [[`${q.nome}: C mín. com a ESR escolhida`, isFinite(q.Cmin) ? fx(q.Cmin, 1) + " µF" : "ESR alta demais"], [`${q.nome}: ESR máx. com o C escolhido`, fx(q.ESRmax, 0) + " mΩ"]])))),
      h("div", { class: "card" }, h("h2", {}, "Perdas (pior caso)"),
        kv([["Magnético", isFinite(Rx.Pmag) ? fx(Rx.Pmag, 3) + " W" : "—"], [`Grampo TVS (Llk ${fx(Rx.Llk, 2)} µH)`, fx(Rx.Ptvs, 3) + " W"], ["Chave: condução", fx(Rx.Pcond, 3) + " W"], ["Chave: capacitiva no vale", fx(Rx.Pcap, 3) + " W"], ["Rcs", fx(Rx.Prcs, 3) + " W"],
          [h("b", {}, "Soma (critério de perdas)"), h("b", {}, fx(Rx.Pperdas, 3) + " W")], ["Diodos de saída e aux", fx(Rx.Pdio, 3) + " W"], ["CI e R_start", fx(Rx.cargas.Pic + Rx.Pst, 3) + " W"], [h("b", {}, "η estimado"), h("b", {}, fx(Rx.etaEst * 100, 1) + " %")]])));
  }
  // aviso de pinos livres a mais no carretel (arranjo com partes cortadas, P/2*)
  function pinosTxt(arr) { const n = FLY.pinosExtra(arr); return n ? ` (+${n} pino${n > 1 ? "s" : ""} livre${n > 1 ? "s" : ""} no carretel)` : ""; }
  function magResumo(m) {
    const mg = m.magnetico || {};
    const kv = (pares) => h("div", { class: "kv" }, pares.flatMap(([a, b]) => [h("div", {}, a), h("div", {}, b)]));
    return h("div", {},
      kv([["Núcleo / material", `${mg.nucleo} / ${mg.material}`], ["Espiras", (mg.N || []).join(" : ")], ["Arranjo", (mg.arranjo || "—") + pinosTxt(mg.arranjo)], ["Fios", (m.enrolamentos || []).map((e) => e.fio).join(" | ")],
        ["B pico / entreferro", `${fx(m.Bpk_T, 3)} T / ${fx(m.entreferro_mm, 2)} mm`], ["Perdas cobre + núcleo", `${fx(m.Pcu_W, 3)} + ${fx(m.Pnucleo_W, 3)} W`], ["ΔT / ocupação", `${fx(m.dT_C, 0)} °C / ${fx(m.ocupacao * 100, 0)} %`],
        ["Dispersão", `${fx(m.Llk_uH, 2)} µH (${fx(m.Llk_pct, 2)} %)`], ["Volume / área na placa", `${fx(m.volume_cm3, 2)} cm³ / ${fx(m.area_placa_cm2, 2)} cm²`], ["J máx.", fx(Math.max(...(m.enrolamentos || []).map((e) => e.J_A_mm2 || 0)), 1) + " A/mm²"]]),
      (m.alertas || []).length ? h("div", { class: "aviso" }, m.alertas.join(" · ")) : null);
  }
  // projeto completo com um magnético da MagAPI: espiras reais, dispersão dele e resistores refeitos
  function comMag(m) {
    const xb = { ...S.manual, espiras: m.magnetico.N.slice(), mag: m };
    const Rb = FLY.projetar(S, { ...xb, Rcs: 0, Rhi: 0, Rst: 0 });
    const x = { ...xb, Rcs: rnd(serie(E24, Rb.RcsSug, "abaixo")), Rhi: rnd(serie(E96, Rb.RhiSug)) };
    return { x, R: FLY.projetar(S, x) };
  }
  function escolherMag(m) { const c = comMag(m); S.manual = { ...S.manual, espiras: c.x.espiras, mag: m, Rcs: c.x.Rcs, Rhi: c.x.Rhi }; mudou(true); }
  function magTabela() {
    if (!magLista.length) return null;
    const sel = S.manual.mag && JSON.stringify(S.manual.mag.magnetico);
    return h("div", { class: "tw", style: "margin-top:8px" }, h("table", {},
      h("thead", {}, h("tr", {}, ["", "Núcleo", "Espiras", "P mag", "Perdas", "ΔT", "Llk %"].map((t, i) => h("th", { class: i === 1 || i === 2 ? "" : "n" }, t)))),
      h("tbody", { class: "click" }, magLista.map((m) => { const c = comMag(m); return h("tr", { class: JSON.stringify(m.magnetico) === sel ? "sel" : "", title: `${m.magnetico.material} · ${m.magnetico.arranjo} · ${m.enrolamentos.map((e) => e.fio).join(" | ")}` + (c.R.ok ? "" : " · falha: " + c.R.chk.filter((k) => !k.ok).map((k) => k.nome).join(", ")), onclick: () => escolherMag(m) },
        h("td", {}, stx(c.R.ok)), h("td", {}, m.magnetico.nucleo), h("td", { class: "mono" }, m.magnetico.N.join(":")),
        h("td", { class: "n" }, fx(m.Ptot_W, 3)), h("td", { class: "n" }, fx(c.R.Pperdas, 3)), h("td", { class: "n" }, fx(m.dT_C, 0)), h("td", { class: "n" }, fx(m.Llk_pct, 2))); }))));
  }
  let magMsg = "";
  async function otimizarMagManual() {
    const b = $("#bMag");
    if (b) b.disabled = true; magMsg = "Consultando a MagAPI…"; const e0 = $("#magMsg"); if (e0) e0.textContent = magMsg;
    try {
      const Rb = FLY.projetar(S, { ...S.manual, espiras: null, mag: null });
      const disp = FLY.awgsDisp(S.mag.awgs);
      const r = await MAG.otimizarDisp(FLY.entradasMag(S, Rb), { max: S.mag.maxProj }, disp, S.mag.J, S.mag.npMax);
      if (!r.ok) throw new Error(r.erro || "erro na MagAPI");
      magLista = r.projetos || [];
      magMsg = !r.viaveis ? (magLista.length ? `Nenhum viável; ${magLista.length} mais próximos (violam ΔT ou dispersão).` : disp.length ? `Nenhum magnético viável só com os AWGs disponíveis (${r.viaveisFaixa || 0} viáveis com a faixa toda).` : "Nenhum magnético viável.") : `${r.viaveis} viáveis em ${fx(r.tempo_s, 1)} s${r.trocados ? ` (${r.trocados} com os fios trocados pelos disponíveis)` : ""}; clique para trocar.`;
      if (!r.viaveis) magMsg += " Descartes: " + Object.entries(r.descartes || {}).map(([k, v]) => `${k} ${v}`).join(", ");
      if (r.viaveis && magLista.length && !r.proximos) { S.manual.magFalha = null; escolherMag(magLista.find((m) => comMag(m).R.ok) || magLista[0]); }
      else { S.manual.magFalha = magLista.length ? "nenhum viável (há próximos)" : "nenhum viável"; mudou(); }
    } catch (e) { magMsg = "Erro: " + e.message; S.manual.magFalha = "erro na MagAPI"; mudou(); }
  }

  // ---------- abrir no otimizador de magnéticos (relatório de produção) ----------
  // Baixa as entradas do otimizador com as espiras do projeto e, havendo magnético escolhido,
  // restritas ao núcleo, material, arranjo e fios dele; abre o otimizador numa aba nova.
  function abrirNoOtimizador(Sx, Rx, nome) {
    if (!Rx) return;
    const mg = Sx.manual.mag;
    const ent = FLY.entradasMag(Sx, Rx, { espiras: true, mag: mg || null });
    ent.info = { ...ent.info, nome: nome || ent.info.nome };
    const magnetico = mg ? mg.magnetico : undefined;
    // arquivo de reserva (Abrir do otimizador aceita entradas + magnetico)
    const reserva = () => { baixar(nomeArq(nome || S.proj.nome) + "_magnetico.json", JSON.stringify({ ...ent, ...(magnetico ? { magnetico } : {}) }, null, 1)); };
    // a página do otimizador avisa que está pronta (magapi_pronto) e recebe o projeto (carregar)
    const url = S.mag.url.replace(/#.*$/, "") + "#carregar";
    const w = window.open(url, "_blank");
    if (!w) { reserva(); status("O navegador bloqueou a janela nova. Baixei o arquivo: no otimizador, Abrir → este arquivo.", 10000); return; }
    const id = "c" + Date.now();
    let enviado = false;
    const fim = (t, ms = 8000) => { removeEventListener("message", ouvir); clearTimeout(tempo); status(t, ms); };
    const ouvir = (e) => {
      if (e.source !== w || !e.data || typeof e.data !== "object") return;
      if (e.data.magapi_pronto && !enviado) { enviado = true; w.postMessage({ magapi: "carregar", id, entradas: ent, magnetico }, "*"); return; }
      if (e.data.magapi_resposta === id) {
        const r = e.data;
        if (!r.ok) fim("O otimizador não abriu o projeto: " + (r.erro || "erro desconhecido"), 12000);
        else if (magnetico && r.projeto && r.projeto.viavel === false) fim("Projeto aberto no otimizador, mas ele aponta limites não atendidos: " + (r.projeto.motivos || []).join("; "), 12000);
        else fim(magnetico ? "Magnético aberto no otimizador: o relatório de produção está pronto lá." : "Entradas abertas no otimizador (sem magnético escolhido: rode Otimizar lá).");
      }
    };
    addEventListener("message", ouvir);
    const tempo = setTimeout(() => { removeEventListener("message", ouvir); if (!enviado) { reserva(); status("O otimizador não respondeu. Baixei o arquivo: no otimizador, Abrir → este arquivo.", 10000); } }, 40000);
    status("Abrindo o otimizador de magnéticos…", 4000);
  }

  // ---------- lado direito: abas Projeto manual / Projeto ótimo ----------
  let SUB = "man";
  try { SUB = sessionStorage.getItem("sub") || "man"; } catch {}
  function renderDir(forcar) {
    const d = $("#dir"); if (!d) return;
    if (!$("#dirBody")) {
      d.innerHTML = "";
      d.append(h("div", { class: "stabs", id: "stabs" }), h("div", { id: "dirBody" }));
      forcar = true;
    }
    const bar = $("#stabs");
    bar.innerHTML = "";
    const aba = (k, t, extra) => h("button", { class: SUB === k ? "on" : "", onclick: () => { if (SUB === k) return; SUB = k; try { sessionStorage.setItem("sub", k); } catch {} renderDir(true); } }, t, extra);
    const nos = [
      aba("man", "Projeto manual", R ? h("span", { class: "st " + (R.ok ? "ok" : "no") }, R.ok ? "OK" : "revisar") : null),
      aba("ot", "Projeto ótimo", OT.cand.length ? h("span", { class: "cnt" }, OT.cand.length) : OT.rodando ? h("span", { class: "cnt" }, "…") : OT.diag && OT.diag.pontos ? h("span", { class: "st no" }, "nenhum viável") : null),
      h("span", { class: "sp" }),
      ...(SUB === "man"
        ? [h("button", { class: "b2", title: "Baixa as entradas do otimizador de magnéticos (restritas ao magnético escolhido) e abre o otimizador, para o relatório de produção", onclick: () => abrirNoOtimizador(S, R, S.proj.nome) }, "Abrir no otimizador de magnéticos"),
          h("button", { class: "bp", id: "bMag", onclick: otimizarMagManual }, "Otimizar magnético")]
        : [OT.cand.length && !OT.rodando ? h("button", { class: "b2", onclick: csvOt }, "CSV") : null,
          OT.rodando ? null : h("button", { class: "b2", title: "Varre só o flyback, sem a MagAPI (volume pela energia ½·Lp·Ipk²)", onclick: () => otimizarTudo(false) }, "Só flyback"),
          h("button", { class: "bp" + (OT.rodando ? " cancel" : ""), onclick: () => otimizarTudo(true) }, OT.rodando ? "Parar" : "Otimizar")])];
    bar.append(...nos.filter(Boolean));
    const body = $("#dirBody");
    // entradas da subaba: refeitas só quando forçado (o foco nos campos não se perde a cada recálculo)
    if (forcar || body.dataset.sub !== SUB) {
      body.innerHTML = ""; body.dataset.sub = SUB;
      if (SUB === "man") body.append(secManual(), h("div", { id: "manOut" }));
      else if (S.otim.auto !== false) limitesAuto();
      if (SUB === "ot") body.append(secOtim(), h("div", { class: "statusbar" }, h("span", { id: "otMsg" }, OT.msg || "Defina a varredura e clique em Otimizar."), h("div", { id: "otProg", class: "progb" }, h("div", { style: OT.rodando ? "" : "width:0" }))),
        h("div", { id: "otRes", class: "card" }));
      atualizarSug();
      if (SUB === "ot") renderOtRes();
    }
    if (SUB === "man") {
      const out = $("#manOut"); out.innerHTML = "";
      out.appendChild(R ? blocos(S, R, { mag: true }) : h("div", { class: "empty" }, "Não foi possível calcular com as entradas atuais."));
    }
  }
  // ---------- Projeto ótimo ----------
  const CRIT = [["perdas", "Perdas", "Magnético + grampo + chave + Rcs"], ["volume", "Volume do magnético"], ["area", "Área na placa", "Área do magnético na placa"], ["vsw", "Tensão na chave"], ["ipk", "Corrente de pico"], ["dT", "ΔT do magnético", "Elevação de temperatura do magnético"], ["fs", "Frequência menor"], ["vdio", "Vrev do diodo S1", "Tensão reversa no diodo da saída 1"], ["fab", "Fabricação", "Dificuldade de fabricação do magnético"], ["cap", "Capacitores Σ C·V", "Capacitores de saída (Σ C·V)"]];
  function metricas(c) {
    const R_ = c.R, m = c.mag;
    return {
      perdas: R_.Pperdas, volume: m ? m.volume_cm3 : c.energia, area: m ? m.area_placa_cm2 : c.energia, vsw: R_.Vsw, ipk: R_.pior.Ipk,
      dT: m ? Math.max(m.dT_C, 1) : 1, fs: R_.lo.fs / 1e3, vdio: R_.out[0].Vrev, fab: m ? 1 + (m.fabricacao || 0) : 1,
      cap: R_.out.reduce((s, o, i) => s + o.C * S.saidas[i].V, 0),
    };
  }
  function pontuar() {
    const w = S.otim.pesos, ks = CRIT.map((k) => k[0]);
    const s = ks.reduce((a, k) => a + Math.max(0, w[k] || 0), 0) || 1;
    const mins = {};
    ks.forEach((k) => (mins[k] = Math.min(...OT.cand.map((c) => c.m[k]).filter((v) => v > 0))));
    OT.cand.forEach((c) => { let cost = 0; ks.forEach((k) => { if (w[k] > 0 && c.m[k] > 0) cost += (w[k] / s) * (c.m[k] / mins[k]); }); c.nota = cost > 0 ? 1 / cost : 0; });
    OT.cand.sort((a, b) => b.nota - a.nota || a.m.perdas - b.m.perdas);
  }
  // limites automáticos da varredura: caixa que envolve os pontos (N1, Lp) viáveis no flyback
  // com algum dos CIs marcados (TVS = o menor marcado que atende V_RWM ≥ k·Vor) e fs ≥ fs mínima em Vin mín.
  function limitesAuto() {
    const o = S.otim, V1 = S.saidas[0].V + S.saidas[0].Vf;
    const cisC = S.ciLib.filter((c) => o.cis.includes(c.nome)), tvsC = S.tvsLib.filter((t) => o.tvs.includes(t.nome)).sort((a, b) => a.Vrwm - b.Vrwm);
    if (!cisC.length || !tvsC.length) return false;
    const fsMin = (o.fsMin || 0) * 1e3, n1Top = Math.min(tvsC[tvsC.length - 1].Vrwm / Math.max(S.par.kvrwm, 0.1) / Math.max(V1, 0.5), 30);
    if (!isFinite(n1Top)) return false;
    let a = { n1: Infinity, N1: -Infinity, lp: Infinity, Lp: -Infinity };
    for (let N1 = 1; N1 <= n1Top + 1e-9; N1 += 0.1) {
      const tv = tvsC.find((t) => t.Vrwm >= S.par.kvrwm * N1 * V1); if (!tv) continue;
      for (let i = 0; i < 48; i++) {
        const Lp = 20 * Math.pow(500, i / 47);
        for (const ic of cisC) {
          const x = { N1, Lp, ci: ic.nome, tvs: tv.nome, Rcs: 0, Rhi: 0, Rst: 0 };
          const Rb = FLY.projetar(S, x);
          if (Rb.lo.fs < fsMin) continue;
          const R1 = FLY.projetar(S, { ...x, Rcs: rnd(serie(E24, Rb.RcsSug, "abaixo")), Rhi: Rb.RhiSug, Rst: Rb.RstSug });
          if (R1.okFly) { a.n1 = Math.min(a.n1, N1); a.N1 = Math.max(a.N1, N1); a.lp = Math.min(a.lp, Lp); a.Lp = Math.max(a.Lp, Lp); break; }
        }
      }
    }
    if (!isFinite(a.n1)) return false;
    const pN = o.N1.passo > 0 ? o.N1.passo : 0.1, pL = o.Lp.passo > 0 ? o.Lp.passo : 50;
    o.N1.min = +(Math.max(pN, Math.floor(a.n1 / pN) * pN)).toFixed(4); o.N1.max = +(Math.floor(Math.min(a.N1 + 0.1, n1Top) / pN) * pN).toFixed(4);
    o.Lp.min = Math.max(pL, Math.floor(a.lp / pL) * pL); o.Lp.max = Math.ceil(a.Lp / pL) * pL;
    document.querySelectorAll("[data-fx]").forEach((e) => { e.value = String(get(o, e.dataset.fx)).replace(".", ","); });
    return true;
  }
  let _laT = null;
  const limitesAutoDep = () => { clearTimeout(_laT); _laT = setTimeout(() => { limitesAuto(); salvarLocal(); atualizarSug(); }, 250); };
  function faixa(f) { const v = []; if (!(f.passo > 0) || !isFinite(f.min) || !isFinite(f.max)) return [f.min]; const p = Math.max(f.passo, (f.max - f.min) / 400); for (let x = f.min; x <= f.max + 1e-9; x += p) v.push(+x.toFixed(6)); return v; }
  // valores comerciais: Rcs E24 abaixo, R_FB E96, R_start E24, Cout E6 acima do mínimo da tecnologia (ESR = τ/C)
  function arredondados(Rb) {
    return { Rcs: rnd(serie(E24, Rb.RcsSug, "abaixo")), Rhi: rnd(serie(E96, Rb.RhiSug)), Rst: rnd(serie(E24, Rb.RstSug)),
      cout: Rb.out.map((o) => { const C = rnd(serie(E6, o.CminTec, "acima")); return { C, ESR: Math.floor((S.par.tauC / C) * 1e3) }; }) };
  }
  async function otimizarTudo(usarMag) {
    if (OT.rodando) { OT.parar = true; return; }
    if (OT.cand.includes(SAI)) SAI = null;
    OT = { cand: [], rodando: true, parar: false, msg: "", falhas: 0, diag: { pontos: 0, semMag: 0, comMag: 0, descartes: {}, reprov: {}, nReprov: 0, foraAP: 0 } };
    const o = S.otim, prog = (f, t) => { const p = $("#otProg"); if (p) p.firstChild.style.width = (f * 100).toFixed(1) + "%"; const m = $("#otMsg"); if (m) m.textContent = t; };
    if (o.auto) limitesAuto();
    const cisC = S.ciLib.filter((c) => o.cis.includes(c.nome)), tvsC = S.tvsLib.filter((t) => o.tvs.includes(t.nome));
    const fim = (msg) => { OT.rodando = false; OT.msg = msg; renderDir(true); };
    SUB = "ot"; renderDir(true);
    if (!cisC.length || !tvsC.length) return fim("Marque ao menos um CI e um TVS na seção Projeto ótimo — varredura.");
    // etapa 1: varredura analítica, um grupo por (N1, Lp, CI); cada grupo pede um magnético
    const grupos = [];
    for (const ic of cisC) for (const N1 of faixa(o.N1)) for (const Lp of faixa(o.Lp)) {
      const vars = [];
      for (const t of tvsC) {
        const Rb = FLY.projetar(S, { N1, Lp, ci: ic.nome, tvs: t.nome, Rcs: 0, Rhi: 0, Rst: 0 });
        if (!Rb.tvs || Rb.tvs.Vrwm < S.par.kvrwm * Rb.Vor) continue;
        const x = { N1, Lp, ci: ic.nome, tvs: t.nome, ...arredondados(Rb) };
        const R1 = FLY.projetar(S, x);
        if (R1.okFly) vars.push({ x, R: R1 });
      }
      if (vars.length) grupos.push({ N1, Lp, ci: ic.nome, vars, energia: 0.5 * Lp * 1e-6 * vars[0].R.pior.Ipk ** 2 * 1e6 });
    }
    const total = cisC.length * faixa(o.N1).length * faixa(o.Lp).length;
    if (!grupos.length) return fim(`Nenhum dos ${total} pontos (N1, Lp, CI) passa nas verificações do flyback.`);
    if (!usarMag) {
      grupos.forEach((g) => g.vars.forEach((v) => OT.cand.push({ x: v.x, R: v.R, mag: null, energia: g.energia })));
      OT.cand.forEach((c) => (c.m = metricas(c)));
      pontuar();
      return fim(`${grupos.length} de ${total} pontos (N1, Lp, CI) viáveis; ${OT.cand.length} combinações com TVS, sem magnético.`);
    }
    // área-produto exigida em cada ponto (Ae·Aw ≥ Lp·Ipk·ΣIrms_ref/(B·J·ku)), comparada à dos núcleos marcados:
    // pontos que não cabem em nenhum núcleo não vão à MagAPI
    const ku = 0.2, Bm = S.mag.Bmax, Jm = S.mag.J * 1e6;
    grupos.forEach((g) => { const r = g.vars[0].R; const Iref = r.Irms + r.sec.reduce((a, q, i) => a + q.irms / r.Nk[i], 0) + r.auxI.irms / r.Na; g.ap = ((g.Lp * 1e-6 * r.pior.Ipk * Iref) / (Bm * Jm * ku)) * 1e12; });
    const nucs = catalogo ? catalogo.nucleos.filter((c) => S.mag.cores.includes(c.nome) && c.Ae_mm2 && c.b_mm && c.h_mm) : [];
    const apMax = nucs.length ? Math.max(...nucs.map((c) => c.Ae_mm2 * c.b_mm * c.h_mm)) : Infinity;
    let cabem = grupos.filter((g) => g.ap <= 1.3 * apMax);
    OT.diag.foraAP = grupos.length - cabem.length;
    if (!cabem.length) cabem = grupos.slice().sort((a, b) => a.ap - b.ap);
    // pré-seleção quando há pontos demais: nota analítica (área-produto no lugar do volume)
    let lista = cabem;
    if (cabem.length > o.maxPontos) {
      const tmp = []; cabem.forEach((g) => g.vars.forEach((v) => tmp.push({ g, x: v.x, R: v.R, mag: null, energia: g.ap })));
      const w0 = o.pesos.volume; if (!(w0 > 0)) o.pesos.volume = 0.5;
      OT.cand = tmp; OT.cand.forEach((c) => (c.m = metricas(c))); pontuar();
      o.pesos.volume = w0;
      const vistos = new Set(); lista = [];
      for (const c of OT.cand) { if (!vistos.has(c.g)) { vistos.add(c.g); lista.push(c.g); } if (lista.length >= o.maxPontos) break; }
      OT.cand = [];
    }
    try { await MAG.iniciar(S.mag.url); } catch (e) { return fim("MagAPI indisponível: " + e.message); }
    const t0 = Date.now();
    for (let i = 0; i < lista.length; i++) {
      if (OT.parar) break;
      const g = lista[i];
      const eta = i ? ((Date.now() - t0) / i) * (lista.length - i) / 1000 : 0;
      prog(i / lista.length, `Magnético ${i + 1}/${lista.length}: ${g.ci}, N1 ${fx(g.N1, 2)}, Lp ${g.Lp} µH${i ? ` · faltam ~${Math.ceil(eta)} s` : ""} · ${OT.cand.length} candidatos`);
      try {
        const r = await MAG.otimizarDisp(FLY.entradasMag({ ...S, ci: g.ci }, g.vars[0].R), { max: o.magPorPonto }, FLY.awgsDisp(S.mag.awgs), S.mag.J, S.mag.npMax);
        const D = OT.diag; D.pontos++;
        if (!r.ok) { OT.falhas++; continue; }
        if (r.proximos || !(r.projetos || []).some((m) => m.viavel)) { D.semMag++; Object.entries(r.descartes || {}).forEach(([k, v]) => (D.descartes[k] = (D.descartes[k] || 0) + v)); continue; }
        D.comMag++;
        for (const m of r.projetos || []) {
          if (!m.viavel) continue;
          for (const v of g.vars) {
            // espiras reais: refaz R_FB, Rcs e Cout e reavalia com a dispersão do magnético
            const xb = { ...v.x, espiras: m.magnetico.N.slice(), Llk: m.Llk_uH, mag: m };
            const Rb = FLY.projetar(S, { ...xb, Rcs: 0, Rhi: 0, Rst: 0 });
            const x = { ...xb, ...arredondados(Rb) };
            const R2 = FLY.projetar(S, x);
            if (R2.ok) OT.cand.push({ x, R: R2, mag: m, energia: g.energia });
            else { D.nReprov++; R2.chk.filter((k) => k.ok === false).forEach((k) => (D.reprov[k.nome] = (D.reprov[k.nome] || 0) + 1)); }
          }
        }
      } catch (e) { OT.falhas++; }
      if (i % 3 === 2) { OT.cand.forEach((c) => (c.m = c.m || metricas(c))); pontuar(); renderOtRes(); }
    }
    OT.cand.forEach((c) => (c.m = metricas(c)));
    pontuar();
    fim(`${grupos.length} de ${total} pontos (N1, Lp, CI) viáveis${OT.diag.foraAP ? `, ${grupos.length - OT.diag.foraAP} cabem nos núcleos` : ""}${lista.length < grupos.length - OT.diag.foraAP ? `, ${lista.length} pré-selecionados` : ""}; ${OT.cand.length} projetos completos em ${fx((Date.now() - t0) / 1000, 0)} s${OT.parar ? " (interrompido)" : ""}${OT.falhas ? `; ${OT.falhas} consultas com erro` : ""}.`);
  }
  // clicar num resultado: vira o projeto de saída (Resumo, Gráficos, Relatório). O projeto manual não muda.
  function selecionar(c) {
    SAI = c;
    marcarSel();
    status(`Projeto ótimo #${OT.cand.indexOf(c) + 1} selecionado como saída (Resumo, Gráficos e Relatório).`);
  }
  function copiarParaManual(c) {
    if (!confirm("Substituir as escolhas do projeto manual (CI, N1, Lp, TVS, resistores, capacitores, espiras e magnético) pelas deste projeto?")) return;
    S.ci = c.x.ci || S.ci;
    S.manual = { ...S.manual, N1: +c.R.N1.toFixed(4), Lp: c.x.Lp, tvs: c.x.tvs, Rcs: c.x.Rcs, Rhi: c.x.Rhi, Rst: c.x.Rst, espiras: c.x.espiras || null, mag: c.mag || null };
    (c.x.cout || []).forEach((q, i) => { if (S.saidas[i]) { S.saidas[i].C = q.C; S.saidas[i].ESR = q.ESR; } });
    magLista = c.mag ? [c.mag] : [];
    mudou(true);
    status("Projeto copiado para o projeto manual.");
  }
  function marcarSel() {
    const tb = $("#otTb"); if (!tb) return;
    tb.querySelectorAll("tr.det").forEach((r) => r.remove());
    tb.querySelectorAll("tr").forEach((r) => r.classList.toggle("sel", r._c === SAI));
    const tr = [...tb.querySelectorAll("tr")].find((r) => r._c === SAI);
    if (!tr) return;
    const c = SAI, R_ = c.R, m = c.mag;
    const kv = (pares) => h("div", { class: "kv" }, pares.flatMap(([a, b]) => [h("div", {}, a), h("div", {}, b)]));
    const tw = tb.closest(".tw");
    tr.after(h("tr", { class: "det" }, h("td", { colspan: tr.children.length },
      h("div", { class: "detg", style: `width:${Math.max(300, (tw ? tw.clientWidth : 800) - 24)}px` },
        kv([["CI / TVS", `${R_.ci.nome} / ${R_.tvs ? R_.tvs.nome : "—"}`], ["N1 / Vor", `${fx(R_.N1, 3)} / ${fx(R_.Vor, 1)} V`], ["fs Vin mín. / máx.", `${fx(R_.lo.fs / 1e3, 1)} / ${fx(R_.hi.fs / 1e3, 1)} kHz`], ["Vsw / V_C", `${fx(R_.Vsw, 0)} / ${fx(R_.Vc, 0)} V`]]),
        kv([["Rcs / R_FB / R_start", `${fx(c.x.Rcs, 3)} Ω / ${fx(c.x.Rhi, 1)} kΩ / ${fx(c.x.Rst, 0)} kΩ`], ["Cout", R_.out.map((o) => `${o.nome} ${fx(o.C, 0)} µF ≤${fx(o.ESR, 0)} mΩ`).join(" · ")], ["Vo (espiras)", R_.out.map((o) => fx(o.Vo, 2)).join(" / ") + " V"], ["VDD", fx(R_.VDD, 2) + " V"]]),
        m ? kv([["Magnético", `${m.magnetico.nucleo} ${m.magnetico.material} · ${m.magnetico.N.join(":")}`], ["Arranjo", (m.magnetico.arranjo || "—") + pinosTxt(m.magnetico.arranjo)], ["Fios", m.enrolamentos.map((e) => e.fio).join(" | ")], ["B / gap / ΔT", `${fx(m.Bpk_T, 3)} T / ${fx(m.entreferro_mm, 2)} mm / ${fx(m.dT_C, 0)} °C`]]) : null,
        h("div", { class: "row", style: "justify-content:flex-end;align-self:end" },
          h("button", { class: "b2", onclick: () => abrirAba("res") }, "Abrir resumo"),
          h("button", { class: "b2", title: "Relatório de produção do magnético", onclick: () => { const sx = saida(); abrirNoOtimizador(sx.S, sx.R, `${S.proj.nome} – ótimo #${OT.cand.indexOf(c) + 1}`); } }, "Abrir no otimizador de magnéticos"),
          h("button", { class: "b2", onclick: () => copiarParaManual(c) }, "Copiar para o projeto manual"))))));
  }
  let otOrd = null;
  const OTCOLS = [
    ["#", null], ["Nota", (c) => c.nota, 3], ["CI", (c) => c.x.ci], ["N1", (c) => c.R.N1, 3], ["Lp µH", (c) => c.x.Lp, 0], ["TVS", (c) => c.x.tvs], ["Núcleo", (c) => (c.mag ? c.mag.magnetico.nucleo : "—")], ["Mat.", (c) => (c.mag ? c.mag.magnetico.material : "—")],
    ["Espiras", (c) => (c.x.espiras ? c.x.espiras.join(":") : "ideais")], ["fs kHz", (c) => c.R.lo.fs / 1e3, 1], ["Ipk A", (c) => c.R.pior.Ipk, 3], ["Vsw V", (c) => c.R.Vsw, 0],
    ["P mag W", (c) => c.R.Pmag, 3], ["P TVS W", (c) => c.R.Ptvs, 3], ["P chave W", (c) => c.R.Pcond + c.R.Pcap, 3], ["Perdas W", (c) => c.R.Pperdas, 3], ["η %", (c) => c.R.etaEst * 100, 1],
    ["Vol cm³", (c) => (c.mag ? c.mag.volume_cm3 : NaN), 2], ["ΔT °C", (c) => (c.mag ? c.mag.dT_C : NaN), 0], ["Llk %", (c) => (c.mag ? c.mag.Llk_pct : NaN), 2],
    ["Cout µF", (c) => c.R.out.map((o) => fx(o.C, 0)).join(" / ")], ["Rcs Ω", (c) => c.x.Rcs, 3], ["R_FB kΩ", (c) => c.x.Rhi, 1],
  ];
  function csvOt() {
    const cols = OTCOLS.slice(1);
    const linhas = OT.cand.map((c) => cols.map((k) => { const v = k[1](c); return typeof v === "number" ? (isFinite(v) ? String(+v.toPrecision(6)).replace(".", ",") : "") : v; }).join(";"));
    baixar(nomeArq(S.proj.nome) + "_otimizacao.csv", [cols.map((c) => c[0]).join(";"), ...linhas].join("\n"), "text/csv");
  }
  // por que a otimização não deu nenhum projeto completo
  function avisoSemResultado() {
    const D = OT.diag, top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(", ");
    const it = [];
    if (D.foraAP) it.push(`${D.foraAP} pontos (N1, Lp, CI) descartados antes da MagAPI por não caberem nos núcleos marcados (área-produto estimada).`);
    if (D.semMag) it.push(`${D.semMag} de ${D.pontos} pontos sem magnético viável na MagAPI` + (Object.keys(D.descartes).length ? ` — descartes: ${top(D.descartes)}` : "") + ". Amplie núcleos e materiais ou relaxe B, J, ΔT e dispersão na seção Magnético.");
    if (OT.falhas) it.push(`${OT.falhas} consultas à MagAPI com erro.`);
    if (D.nReprov) it.push(`${D.nReprov} combinações com magnético reprovadas no projeto completo — ${top(D.reprov)}.`);
    return h("div", { class: "aviso grande" }, h("b", {}, "Nenhum projeto completo viável."), h("ul", {}, it.map((t) => h("li", {}, t))));
  }
  function renderOtRes() {
    const box = $("#otRes"); if (!box) return;
    const tw0 = box.querySelector(".tw"), sc = tw0 ? tw0.scrollTop : 0;
    box.innerHTML = "";
    if (!OT.cand.length) { box.appendChild(OT.rodando ? h("div", { class: "empty" }, "Buscando…") : OT.diag && OT.diag.pontos ? avisoSemResultado() : h("div", { class: "empty" }, "Nenhum resultado ainda.")); return; }
    let L = OT.cand.slice();
    if (otOrd) { const [i, d] = otOrd; const f = OTCOLS[i][1]; L.sort((a, b) => { const va = f(a), vb = f(b); return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * d; }); }
    L = L.slice(0, 200);
    const tb = h("tbody", { class: "click", id: "otTb" }, L.map((c) => {
      const tr = h("tr", { onclick: () => selecionar(c) },
        OTCOLS.map((col, i) => i === 0 ? h("td", { class: "n mut" }, OT.cand.indexOf(c) + 1) : h("td", { class: col[2] !== undefined ? "n" : "" }, col[2] !== undefined ? fx(col[1](c), col[2]) : col[1](c))));
      tr._c = c; return tr;
    }));
    const tw = h("div", { class: "tw otw", tabindex: 0, title: "↑ ↓ trocam a seleção",
      onkeydown: (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const k = L.indexOf(SAI), n = Math.max(0, Math.min(L.length - 1, k < 0 ? 0 : k + (e.key === "ArrowDown" ? 1 : -1)));
        selecionar(L[n]);
        const tr = [...tb.querySelectorAll("tr")].find((r) => r._c === L[n]); if (tr) tr.scrollIntoView({ block: "nearest" });
      } },
      h("table", {}, h("thead", {}, h("tr", {}, OTCOLS.map((c, i) => h("th", { class: i > 0 && c[2] !== undefined ? "n" : "", style: "cursor:pointer", onclick: () => { otOrd = i === 0 ? null : otOrd && otOrd[0] === i ? [i, -otOrd[1]] : [i, i === 1 ? -1 : 1]; renderOtRes(); } }, c[0] + (otOrd && otOrd[0] === i ? (otOrd[1] > 0 ? " ▴" : " ▾") : ""))))), tb));
    box.append(tw);
    tw.scrollTop = sc;
    marcarSel();
  }

  // ---------- aba Resumo: tudo sobre o projeto de saída ----------
  function renderResumo() {
    const pg = $("#p-res"); if (!pg || pg.hidden) return;
    pg.innerHTML = "";
    const sx = saida();
    if (!sx.R) { pg.appendChild(h("div", { class: "empty" }, "Sem projeto calculado.")); return; }
    const Sx = sx.S, Rx = sx.R, M = Sx.manual;
    const opts = [["man", "Projeto manual"], ...(SAI && OT.cand.includes(SAI) ? [["ot", sx.nome]] : [])];
    const bar = h("div", { class: "pvbar" },
      h("span", { class: "muted" }, "Projeto de saída"),
      h("div", { class: "seg" }, opts.map(([k, t]) => h("button", { class: (k === "man") === sx.man ? "on" : "", onclick: () => { if (k === "man") SAI = null; renderResumo(); } }, t))),
      h("span", { class: "hl" }, `${Rx.ci.nome} · N1 ${fx(Rx.N1, 3)} · Lp ${fx(Rx.x.Lp, 0)} µH · ${Rx.tvs ? Rx.tvs.nome : "—"} · ${M.mag ? M.mag.magnetico.nucleo + " " + M.mag.magnetico.material : "sem magnético"}`),
      h("span", { class: "sp" }),
      sx.man ? null : h("button", { class: "b2", onclick: () => copiarParaManual(SAI) }, "Copiar para o projeto manual"),
      h("button", { class: "b2", title: "Relatório de produção do magnético", onclick: () => abrirNoOtimizador(Sx, Rx, sx.man ? S.proj.nome : `${S.proj.nome} – ${sx.nome.replace("Projeto ótimo", "ótimo")}`) }, "Abrir no otimizador de magnéticos"),
      h("button", { class: "bp", onclick: () => abrirAba("ident") }, "Relatório"));
    const valores = h("div", { class: "card larga" }, h("h2", {}, "Valores do projeto"),
      h("div", { class: "kv4" }, [["CI", Rx.ci.nome], ["N1 (Np/Ns1)", fx(Rx.N1, 4)], ["Lp", fx(Rx.x.Lp, 0) + " µH"], ["Espiras", Rx.esp ? Rx.esp.join(" : ") : "ideais"], ["TVS", Rx.tvs ? Rx.tvs.nome : "—"], ["Rcs", fx(Rx.Rcs, 3) + " Ω"], ["R_FB sup./inf.", `${fx(Rx.Rhi, 1)} / ${fx(Sx.par.Rlo, 1)} kΩ`], ["R_start", fx(Rx.Rst, 0) + " kΩ"],
        ...Rx.out.map((o) => [`Cout ${o.nome}`, `${fx(o.C, 0)} µF, ESR ≤ ${fx(o.ESR, 0)} mΩ`]), ["Pout / η", `${fx(Rx.cargas.Pout, 1)} W / ${fx(Rx.etaEst * 100, 1)} %`]].map(([a, b]) => h("div", {}, h("span", {}, a), h("b", {}, b)))));
    const g = blocos(Sx, Rx);
    const esq = h("div", { class: "card larga esq" }, h("h2", {}, "Esquema"));
    try { esq.insertAdjacentHTML("beforeend", ESQ.svg(Sx, Rx)); } catch (e) { console.error(e); }
    g.prepend(valores, esq);
    pg.append(bar, g);
  }
  // ---------- aba Tabelas (bibliotecas do projeto) ----------
  // parâmetros dos CIs (uma linha por parâmetro, uma coluna por CI)
  const CI_PAR = [
    ["tipo", "Chave", "", "MOSFET ou BJT"], ["VBR", "V_BR", "V", "Ruptura da chave (BJT: VCBO)"], ["Rds", "Rdson máx.", "Ω", "MOSFET"], ["Vce", "Vce(sat)", "V", "BJT"],
    ["Vcs", "Limiar do CS", "V", "Típico"], ["Vocp", "Limiar do OCP", "V", "Mínimo"], ["Vfb", "Referência do FB", "V"],
    ["Tonmax", "Ton máx.", "µs"], ["fsmax", "fs máx.", "kHz"], ["Tdmin", "Tdem mín.", "µs", "Mínimo para amostrar o FB"],
    ["VDDmin", "VDD mín.", "V"], ["VDDmax", "VDD máx.", "V"], ["VDDon", "VDD de partida", "V", "Máximo"],
    ["Ist", "I de partida", "µA", "Máximo"], ["Iop", "I de operação", "mA"],
    ["Kcc", "K_CC", "", "Tdem/Tsw no modo CC (0 = não especificado)"], ["Pmax", "P máx.", "W"], ["Ipk", "Ipk máx. da chave", "A", "0 = não especificado"],
    ["obs", "Observações", "", ""],
  ];
  function renderTabelas() {
    const pg = $("#p-db"); pg.innerHTML = "";
    const L = S.ciLib;
    const inpCI = (c, k) => k === "tipo"
      ? h("select", { onchange: (e) => { c.tipo = e.target.value; mudou(true); } }, ["MOSFET", "BJT"].map((t) => h("option", { selected: c.tipo === t }, t)))
      : k === "obs"
        ? h("input", { type: "text", value: c.obs || "", onchange: (e) => { c.obs = e.target.value; salvarLocal(); } })
        : h("input", { class: "num", type: "text", value: String(c[k] ?? "").replace(".", ","), onchange: (e) => { const x = num(e.target.value); if (isFinite(x)) { c[k] = x; mudou(true); } else e.target.value = String(c[k] ?? "").replace(".", ","); } });
    const cCI = card(h("span", { class: "row", style: "margin:0;width:100%" }, h("b", {}, "Controladores (CI)"), h("span", { class: "sp1" }),
        h("button", { class: "mini", onclick: () => { const n = clone(FLY.ci(S)); let k = 1; while (L.some((x) => x.nome === `Novo CI ${k}`)) k++; n.nome = `Novo CI ${k}`; n.obs = ""; L.push(n); mudou(true); } }, "+ CI"),
        h("button", { class: "mini", title: "Volta os CIs aos valores de js/dados/cis.js (mantém os acrescentados no projeto)", onclick: () => { CIS.forEach((b) => { const i = L.findIndex((x) => x.nome === b.nome); if (i >= 0) L[i] = clone(b); else L.push(clone(b)); }); mudou(true); } }, "recarregar do arquivo")),
      h("div", { class: "tw" }, h("table", { class: "ed citab" },
        h("thead", {}, h("tr", {}, h("th", {}, "Parâmetro"), h("th"), L.map((c, i) => h("th", {},
          h("div", { class: "row", style: "margin:0;gap:4px;flex-wrap:nowrap" }, h("input", { type: "text", class: "cin", value: c.nome, onchange: (e) => { const v = e.target.value.trim(); if (!v) return; if (S.ci === c.nome) S.ci = v; S.otim.cis = S.otim.cis.map((n) => (n === c.nome ? v : n)); c.nome = v; mudou(true); } }),
            L.length > 1 ? h("button", { class: "mini", title: "remover " + c.nome, onclick: () => { if (!confirm("Remover " + c.nome + " da biblioteca do projeto?")) return; L.splice(i, 1); mudou(true); } }, "×") : null))))),
        h("tbody", {}, CI_PAR.map(([k, t, u, d]) => h("tr", { title: d || "" }, h("td", {}, t), h("td", { class: "mut" }, u), L.map((c) => h("td", {}, inpCI(c, k)))))))));
    const cTV = card(h("span", { class: "row", style: "margin:0;width:100%" }, h("b", {}, "TVS do grampo"), h("span", { class: "sp1" }),
        h("button", { class: "mini", onclick: () => { S.tvsLib.push({ nome: "TVS", Vrwm: 150, Vbr: 185, Vc: 243, Ipp: 1.65, Pd: 1 }); mudou(true); } }, "+ TVS"),
        h("button", { class: "mini", title: "Volta a lista aos valores de js/dados/tvs.js (mantém os acrescentados no projeto)", onclick: () => { TVS.forEach((b) => { const i = S.tvsLib.findIndex((x) => x.nome === b.nome); if (i >= 0) S.tvsLib[i] = clone(b); else S.tvsLib.push(clone(b)); }); completar(S); mudou(true); } }, "recarregar do arquivo")),
      tabelaEd(S.tvsLib, [{ k: "nome", t: "Nome", txt: 1, w: "96px" }, { k: "Vrwm", t: "V_RWM (V)" }, { k: "Vbr", t: "V_BR máx (V)" }, { k: "Vc", t: "V_C (V)" }, { k: "Ipp", t: "Ipp (A)" }, { k: "Pd", t: "Pd (W)" }], { remover: true, min: 1, re: true }));
    pg.appendChild(h("div", { class: "dbgrid" }, cCI, cTV));
  }
  // ---------- aba Gráficos ----------
  function renderGraficos() {
    const pg = $("#p-graf"); if (pg.hidden) return; pg.innerHTML = "";
    const sx = saida(); if (!sx.R) return;
    const Sx = sx.S, R = sx.R;
    const G = GRAF.curvas(Sx, R);
    const box = (svg) => { const d = h("div", { class: "card gbox" }); d.innerHTML = svg; return d; };
    pg.appendChild(h("div", { class: "pvbar" }, h("b", {}, sx.nome), h("span", { class: "hl" }, `${R.ci.nome} · N1 ${fx(R.N1, 3)} · Lp ${fx(R.x.Lp, 0)} µH`)));
    pg.appendChild(h("div", { class: "ggrid" }, box(G.fsV), box(G.valeV), box(G.ipkV), box(G.fsC), box(G.perdV), box(G.ondas)));
    const mp = FLY.mapa(Sx, R);
    const tab = (titulo, f) => h("div", { class: "card" }, h("div", { class: "ch" }, h("b", {}, titulo)), h("div", { class: "tw" }, h("table", { class: "heat" },
      h("thead", {}, h("tr", {}, h("th", {}, "Vin \\ carga"), mp.cargas.map((c) => h("th", {}, fx(c * 100, 0) + " %")))),
      h("tbody", {}, mp.linhas.map((l) => h("tr", {}, h("td", { class: "hd" }, fx(l.Vin, 0) + " V"), l.pts.map((p) => h("td", { class: p.n > 1 ? "v" : "" }, f(p)))))))));
    pg.append(
      tab("Frequência de comutação (kHz)", (p) => fx(p.fs / 1e3, 1)), tab("Vale de entrada em condução", (p) => p.n), tab("Ipk do primário (A)", (p) => fx(p.Ipk, 3)));
  }

  // ---------- aba Relatório (identificação + prévia do PDF) ----------
  let _pvUrl = null;
  function renderRelatorio() {
    const pg = $("#p-ident"); pg.innerHTML = "";
    pg.append(
      h("div", { class: "pvbar" }, h("span", { id: "pvInfo", class: "muted" }), h("button", { class: "sm", onclick: previa }, "Atualizar prévia"),
        h("button", { class: "bp", id: "bExp", onclick: exportarPDF }, "Exportar PDF")),
      h("iframe", { class: "pvframe", id: "pvFrame", title: "Prévia do relatório", style: "height:calc(100vh - 190px);min-height:520px" }));
  }
  function previa() {
    const fr = $("#pvFrame"); const sx = saida(); if (!fr || $("#p-ident").hidden || !sx.R) return;
    try {
      const { bytes, pages } = montaRelatorio(sx.S, sx.R);
      if (_pvUrl) URL.revokeObjectURL(_pvUrl);
      _pvUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      fr.src = _pvUrl + "#view=FitH";
      $("#pvInfo").textContent = `${sx.nome} · ${pages} página(s) · ${sx.R.ok ? "todas as verificações OK" : "há verificações a revisar"}`;
    } catch (e) { console.error(e); $("#pvInfo").textContent = "Erro ao montar o relatório: " + e.message; }
  }
  function exportarPDF() {
    const sx = saida(); if (!sx.R) return;
    if (!sx.R.ok && !confirm("O projeto tem verificações a revisar. Exportar assim mesmo?")) return;
    const { bytes, fname } = montaRelatorio(sx.S, sx.R);
    baixar(fname, bytes, "application/pdf");
    status("Relatório exportado: " + fname);
  }

  // ---------- abas Ajuda e Sobre ----------
  function renderAjuda() {
    const secs = [
      ["Como usar", `<ol>
<li><b>Aba Projeto, à esquerda</b>: seções recolhíveis, iguais para o projeto manual e o ótimo: identificação (vai para o relatório), entrada, saídas (a primeira é a regulada pelo auxiliar; o ripple máximo de cada uma dimensiona C e ESR) com os pinos dos enrolamentos, parâmetros e limites do magnético.</li>
<li><b>Projeto manual</b> (aba da direita): escolhas (CI, N1 com o N1 máx., Lp, TVS, resistores, Cout e ESR, cada um com o valor sugerido e <b>usar</b>) e o resultado, atualizado a cada mudança. <b>Otimizar magnético</b> pede à MagAPI os melhores magnéticos para as correntes do projeto; ao escolher um, as espiras inteiras e a dispersão dele entram no cálculo.</li>
<li><b>Projeto ótimo</b> (aba da direita): faixas (mín. e máx. automáticos pela região viável, com fs ≥ fs mínima em Vin mín.; você escolhe o passo), CIs, TVS e pesos da varredura; varre N1, Lp e os CIs marcados com os TVS marcados, dimensiona Rcs, R_FB, R_start e os capacitores de saída, descarta o que falha nas verificações e pede o magnético de cada ponto (N1, Lp, CI) à MagAPI. Clicar num resultado (ou ↑ ↓ com a tabela em foco) o seleciona como <b>projeto de saída</b>, sem mexer no projeto manual; <b>Copiar para o projeto manual</b> traz os valores dele para as escolhas.</li>
<li><b>Resumo</b>: tudo sobre o projeto de saída (o manual ou o ótimo selecionado), com o esquema elétrico desenhado com os valores do projeto; o esquema vai também para o relatório. <b>Gráficos</b> e <b>Relatório</b> também usam o projeto de saída.</li>
<li><b>Tabelas</b>: bibliotecas de CIs (uma linha por CI) e TVS do projeto, com base em <code>js/dados/cis.js</code> e <code>js/dados/tvs.js</code>.</li>
<li><b>Salvar</b> grava o projeto (.flyback.json). <b>Abrir no otimizador de magnéticos</b> (Projeto manual, detalhe de um resultado ótimo e Resumo) abre o otimizador numa janela nova e envia as entradas e o magnético escolhido; ele aparece lá já calculado, com o relatório de produção pronto. Se a janela for bloqueada ou o otimizador não responder, baixa um arquivo para o Abrir do otimizador.</li>
</ol>`],
      ["Modelo", `<ul>
<li>Ponto de operação QR: Ipk = Pin·k + √((Pin·k)² + 2·Pin·Tm/Lp), com k = 1/Vin + 1/Vor e tempo morto Tm = (2n−1)·Tv, Tv = π·√(Lp·Cd). O vale n é o primeiro com período ≥ 1/fs_max (pulo de vales).</li>
<li>Correntes no pior caso (Vin mín., carga plena): primário Ipk·√(D/3); cada secundário Ipk_s = 2·Io/D2 e Irms = Ipk_s·√(D2/3). O Ipk usado no fluxo é o maior na faixa de Vin.</li>
<li>Rcs sugerido = menor entre k_cs·Vcs/Ipk e (CIs com K_CC) K_CC·N1·Vcs/(2·k_ccm·Io_eq). Na otimização, Rcs vai para o E24 abaixo, R_FB para o E96 mais próximo e R_start para o E24 mais próximo.</li>
<li>FB: Vaux = (Naux/Ns1)·(Vo1+Vf1); R_FB_sup = R_FB_inf·(Vaux/V_FB − 1).</li>
<li>Grampo: V_C = V_BR máx + R_d·Ipk; P_TVS = ½·Llk·Ipk²·fs·V_C/(V_C − Vor), máximo na faixa de Vin. Tensão na chave = Vin máx + V_C.</li>
<li>Chave: condução Irms²·Rdson (MOSFET) ou Vce·D·Ipk/2 (BJT); entrada em condução no vale ½·Cd·(Vin − Vor)²·fs.</li>
<li>Capacitores de saída: carga por ciclo Q = (ipk − Io)²·Td/(2·ipk), com a corrente do diodo em rampa; ripple = Q/C + ipk·ESR, pior caso na faixa de Vin. No projeto manual, o C mínimo é calculado para a ESR escolhida e a ESR máxima para o C escolhido. O capacitor típico usa ESR = τ/C (τ = ESR·C da tecnologia, em Parâmetros), o que dá C mín. = (Q + ipk·τ)/ΔV; é ele que a otimização usa, no E6 acima.</li>
<li>Critério de perdas = magnético (cobre + núcleo, da MagAPI) + TVS + chave + Rcs. O η estimado soma ainda diodos, CI e R_start.</li>
</ul>`],
      ["Critérios do Projeto Ótimo", `<p>Nota = 1/Σ ŵ·(x/x_mín), como no otimizador de magnéticos: 1 é o projeto melhor em tudo. Os pesos vão de 0 a 1 e só a proporção entre eles conta. Mudar os pesos reordena a lista sem refazer a busca. O magnético é pedido para cada (N1, Lp, CI), porque fs e as correntes mudam com o CI. Os pesos de perdas, volume, área e fabricação também vão para a MagAPI na escolha do magnético de cada ponto.</p>`],
      ["MagAPI", `<p>O magnético vem do otimizador de magnéticos GEDRE, carregado num quadro oculto (endereço na seção Magnético da aba Projeto). As entradas enviadas usam N relativo ao primário (frações), forma de corrente dente de serra, fluxo pela corrente e f do pior caso. A tolerância das relações vale para todos os enrolamentos, porque saídas de pouca corrente são tratadas como auxiliares pela MagAPI; a verificação de tensão das saídas descarta as combinações que ficam fora de ±3 %.</p><p>Cada consulta leva de frações de segundo a alguns segundos; restrinja núcleos, materiais e as faixas para a otimização ficar rápida.</p>`],
      ["Arquivos", `<pre>index.html                página
css/estilo.css            estilo do otimizador de magnéticos
css/flyback.css           complementos desta página
js/dados/cis.js           biblioteca de CIs
js/dados/tvs.js           biblioteca de TVS
js/dados/padrao.js        projeto padrão
js/calculo/flyback.js     modelo do flyback (sem tela)
js/api/magapi.js          cliente da MagAPI
js/ui/                    tela, gráficos, esquema (esquema.js), identidade e logo
js/relatorio/             gerador de PDF e relatório
ferramentas/empacotar.py  gera dist/ com um HTML único</pre>`],
      ["Limites do modelo", `<ul><li>Carga leve: abaixo de ~20–30 % o CI reduz fs e Ipk no modo CV, o que o modelo não inclui.</li><li>Dispersão sem magnético: % de Lp em Parâmetros.</li></ul>`],
    ];
    const pg = $("#p-help");
    pg.innerHTML = "";
    pg.appendChild(h("nav", { class: "aj-indice" }, h("b", {}, "Índice"), secs.map(([t], i) => h("a", { href: "#aj" + i, onclick: (e) => { e.preventDefault(); document.getElementById("aj" + i).scrollIntoView({ behavior: "smooth" }); } }, t))));
    const d = h("div"); d.innerHTML = secs.map(([t, c], i) => `<h2 id="aj${i}">${t}</h2>${c}`).join("");
    pg.appendChild(d);
  }
  const dtBR = (d) => String(d || "").split("-").reverse().join("/");
  function renderSobre() {
    $("#p-about").innerHTML = `<h2>Projeto de flyback PSR</h2>
<p>Página do GEDRE (UFSM) para projetar flybacks quase-ressonantes com regulação pelo primário: projeto manual ou otimização da relação de espiras, da indutância, do grampo e do magnético, com o otimizador de magnéticos GEDRE (MagAPI).</p>
<div class="aviso"><p>Os resultados vêm de modelos analíticos e de dados de catálogo que podem conter erros. Confira os dados dos componentes nos datasheets e valide o projeto em bancada antes de usá-lo.</p></div>
<p>${IDENT.org}<br>${IDENT.unit}<br>${IDENT.contact}</p>
<p class="versao">Versão ${typeof FLY_VERSAO !== "undefined" ? FLY_VERSAO.versao + " · " + dtBR(FLY_VERSAO.data) : ""}</p>`;
    // histórico de versões (js/changelog.js)
    if (typeof CHANGELOG !== "undefined" && CHANGELOG.length)
      $("#p-about").append(h("h2", {}, "Histórico de versões"), h("ul", { class: "changelog" }, CHANGELOG.map((e) => h("li", {}, h("b", {}, e.v), h("span", { class: "muted" }, " · " + dtBR(e.data) + " — "), e.t))));
  }

  function renderTudo() { renderEsq(); renderDir(true); renderTabelas(); renderVisivel(); }

  // ---------- início ----------
  // erro visível na tela (em vez de página em branco), com saída para o projeto padrão
  function mostrarErro(onde, e) {
    console.error(onde, e);
    let b = $("#erroBar");
    if (!b) { b = h("div", { id: "erroBar", class: "aviso grande", style: "margin:10px 18px" }); document.body.insertBefore(b, document.querySelector(".pane")); }
    b.innerHTML = "";
    b.append(h("b", {}, "Erro ao montar a página (" + onde + "): "), String((e && e.message) || e), h("br"),
      h("span", { class: "small" }, "O projeto salvo no navegador pode estar incompatível com esta versão. "),
      h("button", { class: "mini", onclick: () => baixar("projeto_salvo.flyback.json", JSON.stringify(S, null, 1)) }, "baixar o projeto salvo"), " ",
      h("button", { class: "mini", onclick: () => { if (!confirm("Descartar o projeto salvo no navegador e abrir o padrão?")) return; try { localStorage.removeItem(CHAVE); sessionStorage.clear(); } catch {} location.reload(); } }, "abrir o projeto padrão"));
  }
  const passo = (onde, fn) => { try { fn(); } catch (e) { mostrarErro(onde, e); } };
  window.addEventListener("error", (ev) => { if (ev.error) mostrarErro("script", ev.error); });
  window.addEventListener("DOMContentLoaded", () => {
    window.FLYUI = { get S() { return S; }, get R() { return R; }, get OT() { return OT; }, otimizarTudo, mudou, selecionar, saida, get SAI() { return SAI; } };
    passo("tema", () => { applyTheme(); const topo = () => document.documentElement.style.setProperty("--topo", document.querySelector(".topbar").offsetHeight + "px"); topo(); window.addEventListener("resize", topo); });
    passo("MagAPI", conectar);
    passo("cabeçalho", renderCab);
    passo("cálculo", calcular);
    passo("coluna de entradas", renderEsq);
    passo("projeto", () => renderDir(true));
    passo("tabelas", renderTabelas);
    passo("relatório", renderRelatorio);
    passo("ajuda", renderAjuda);
    passo("sobre", renderSobre);
    let aba = "proj"; try { aba = sessionStorage.getItem("aba") || "proj"; } catch {}
    passo("aba " + aba, () => abrirAba(aba));
  });
})();

