// ===================================================================
//  Identidade visual GEDRE (a mesma do otimizador de magnéticos): logo, cores e instituição
// ===================================================================
const IDENT = Object.freeze({
  org: "GEDRE – Inteligência em Iluminação",
  unit: "Universidade Federal de Santa Maria · Centro de Tecnologia · Prédio 10, sala 440",
  contact: "gedre@gedre.ufsm.br · (55) 3220-9492 · ufsm.br/gedre",
  c1: "#243e74", c2: "#5b8fd9",
  logo: GEDRE_LOGO.logo, logoJpg: GEDRE_LOGO.logoJpg, logoW: GEDRE_LOGO.logoW, logoH: GEDRE_LOGO.logoH, logoA: GEDRE_LOGO.logoA, logoAz: true, logoBox: false,
});
function identity() { return IDENT; }
function hex2rgb(c) { const v = pdfColor(c) || [0, 0, 0]; return v.map((t) => Math.round(t * 255)); }
function rgb2hex(a) { return "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
function mixHex(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); }
function lum(c) { const [r, g, b] = hex2rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
// cores da interface derivadas das cores GEDRE + logo e nome no cabeçalho
function applyTheme() {
  const I = IDENT, r = document.documentElement.style;
  const light = lum(I.c2) > 0.45;
  r.setProperty("--bg", mixHex(I.c1, "#ffffff", 0.94));
  r.setProperty("--line", mixHex(I.c1, "#ffffff", 0.84));
  r.setProperty("--brand", I.c1);
  r.setProperty("--brand2", mixHex(I.c1, "#ffffff", 0.1));
  r.setProperty("--brand3", mixHex(I.c1, "#ffffff", 0.22));
  r.setProperty("--accf", I.c2);
  r.setProperty("--acc", light ? mixHex(I.c2, "#000000", 0.38) : I.c2);
  r.setProperty("--acc2", light ? mixHex(I.c2, "#000000", 0.52) : mixHex(I.c2, "#000000", 0.25));
  r.setProperty("--acc-ink", light ? "#1c2127" : "#ffffff");
  r.setProperty("--sel", mixHex(I.c2, "#ffffff", 0.88));
  const lb = document.getElementById("logoBox"), li = document.getElementById("logoImg");
  if (lb) { lb.hidden = !I.logo; if (I.logo) li.src = I.logo; }
  const on = document.getElementById("orgName");
  if (on) on.textContent = I.org;
}
