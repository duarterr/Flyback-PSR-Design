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
  async catalogo(entradas) { await this._ini; return this._req("catalogo", { entradas: entradas || {} }, 30000); },
};
