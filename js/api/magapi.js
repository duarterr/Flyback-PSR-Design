// ===================================================================
//  Cliente da MagAPI (otimizador de magnéticos GEDRE) por iframe oculto + postMessage
//  MAG.iniciar(url) → Promise (resolve quando a página avisa { magapi_pronto })
//  MAG.otimizar(entradas, opcoes) / MAG.avaliar(entradas, magnetico) / MAG.catalogo(entradas)
// ===================================================================
const MAG = {
  url: "", ifr: null, pronto: false, versao: null, pend: new Map(), seq: 0, _ini: null, onEstado: null,
  _estado(st, msg) { this.estado = st; if (this.onEstado) this.onEstado(st, msg || ""); },
  iniciar(url) {
    if (this._ini && url === this.url) return this._ini;
    this.parar();
    this.url = url; this.pronto = false;
    if (!this._ouvinte) {
      this._ouvinte = (e) => {
        if (!this.ifr || e.source !== this.ifr.contentWindow) return;
        const m = e.data;
        if (!m || typeof m !== "object") return;
        if (m.magapi_pronto !== undefined) { this.pronto = true; this.versao = m.magapi_pronto; this._ok && this._ok(); this._estado("ok", "MagAPI v" + m.magapi_pronto); return; }
        if (m.magapi_resposta !== undefined && this.pend.has(m.magapi_resposta)) {
          const p = this.pend.get(m.magapi_resposta); this.pend.delete(m.magapi_resposta); clearTimeout(p.t);
          const { magapi_resposta, ...r } = m; p.res(r);
        }
      };
      window.addEventListener("message", this._ouvinte);
    }
    this._estado("carregando", "conectando…");
    this._ini = new Promise((ok, falha) => {
      this._ok = ok;
      const f = document.createElement("iframe");
      f.title = "MagAPI"; f.style.cssText = "position:absolute;width:1px;height:1px;left:-9999px;top:0;border:0;visibility:hidden";
      f.src = url;
      document.body.appendChild(f);
      this.ifr = f;
      // se o aviso de pronto não chegar (página já carregada, versão antiga), tenta um catálogo
      f.addEventListener("load", () => setTimeout(() => { if (!this.pronto) this._req("catalogo", {}, 8000).then((r) => { if (r && r.ok) { this.pronto = true; ok(); this._estado("ok", "MagAPI"); } }).catch(() => {}); }, 2500));
      setTimeout(() => { if (!this.pronto) { this._estado("erro", "sem resposta da MagAPI"); falha(new Error("A MagAPI não respondeu. Confira a conexão e o endereço.")); } }, 30000);
    });
    this._ini.catch(() => {});
    return this._ini;
  },
  parar() {
    this.pend.forEach((p) => { clearTimeout(p.t); p.rej(new Error("cancelado")); });
    this.pend.clear();
    if (this.ifr) { this.ifr.remove(); this.ifr = null; }
    this.pronto = false; this._ini = null;
  },
  _alvo() { try { const o = new URL(this.url, location.href).origin; return o && o !== "null" ? o : "*"; } catch { return "*"; } },
  _req(tipo, corpo, tempo = 180000) {
    return new Promise((res, rej) => {
      if (!this.ifr) return rej(new Error("MagAPI não iniciada"));
      const id = ++this.seq;
      const t = setTimeout(() => { this.pend.delete(id); rej(new Error("tempo esgotado na MagAPI")); }, tempo);
      this.pend.set(id, { res, rej, t });
      this.ifr.contentWindow.postMessage({ magapi: tipo, id, ...corpo }, this._alvo());
    });
  },
  async otimizar(entradas, opcoes = {}) { await this._ini; return this._req("otimizar", { entradas, opcoes }); },
  async avaliar(entradas, magnetico) { await this._ini; return this._req("avaliar", { entradas, magnetico }, 30000); },
  // otimizar só com os AWGs disponíveis. A MagAPI nova aceita a lista (opt.awgs, mandada por FLY.entradasMag)
  //  e já devolve só fios da lista; aqui fica a reserva para a MagAPI antiga, que só aceita faixa: pede mais projetos, mantém os
  //  que já usam fios da lista e, nos outros, troca cada fio redondo fora da lista pelos da lista com seção
  //  para J máx. e tamanho mais parecido (até 3 por enrolamento), reavaliando cada combinação na MagAPI;
  //  fica a combinação viável de menor perda. Sem lista (awgs vazio), é o otimizar comum.
  async otimizarDisp(entradas, opcoes, awgs, J, npMax) {
    if (!awgs || !awgs.length) return this.otimizar(entradas, opcoes);
    const max = opcoes.max > 0 ? opcoes.max : 10;
    const r = await this.otimizar(entradas, { ...opcoes, max: Math.max(4 * max, 30) });
    if (!r.ok || !(r.projetos || []).length) return r;
    const disp = new Set(awgs);
    const dcu = (a) => 0.127 * Math.pow(92, (36 - a) / 39);   // mm
    const dext = (a) => 1.07 * dcu(a) + 0.02;                   // mm, esmalte grau 1 (aprox.)
    const fora = (f) => f.tipo === "round" && !disp.has(+f.awg);
    const lista = [], vistos = new Set();
    let trocados = 0, avaliacoes = 0;
    const chaves = new Set();   // um por núcleo, material, espiras e arranjo (o primeiro é o mais bem classificado)
    const chave = (m) => [m.nucleo, m.material, m.N.join(":"), m.arranjo].join("|");
    for (const p of r.projetos) {
      if (lista.length >= max) break;
      const mg = p.magnetico;
      if (chaves.has(chave(mg))) continue;
      if (!mg.fios.some(fora)) { if (!r.proximos) { lista.push(p); chaves.add(chave(mg)); } continue; }
      const opcs = mg.fios.map((f, i) => {
        if (!fora(f)) return [f];
        const Areq = p.enrolamentos[i].Irms_A / J, w0 = f.npar * dext(f.awg), h0 = dext(f.awg), c = [];
        awgs.forEach((a) => {
          for (let n = 1; n <= npMax; n++) {
            if ((n * Math.PI * dcu(a) ** 2) / 4 < Areq) continue;
            c.push({ f: { tipo: "round", awg: a, npar: n }, s: Math.max((n * dext(a)) / w0, dext(a) / h0) + 0.02 * n });
            break;
          }
        });
        return c.sort((x, y) => x.s - y.s).slice(0, 3).map((x) => x.f);
      });
      if (opcs.some((o) => !o.length)) continue;
      let melhor = null;
      const combos = opcs.reduce((acc, o) => acc.flatMap((a) => o.map((f) => [...a, f])), [[]]);
      for (const fios of combos) {
        const m2 = { ...mg, fios };
        const k = JSON.stringify(m2);
        if (vistos.has(k)) continue;
        vistos.add(k);
        avaliacoes++;
        try {
          const a = await this.avaliar(entradas, m2);
          if (a && a.ok && a.projeto && a.projeto.viavel && (!melhor || a.projeto.Ptot_W < melhor.Ptot_W)) melhor = a.projeto;
        } catch {}
      }
      if (melhor) { lista.push(melhor); chaves.add(chave(melhor.magnetico)); trocados++; }
    }
    return { ...r, viaveis: lista.length, proximos: false, projetos: lista, trocados, avaliacoes, viaveisFaixa: r.proximos ? 0 : r.viaveis };
  },
  async catalogo(entradas) { await this._ini; return this._req("catalogo", { entradas: entradas || {} }, 30000); },
};
