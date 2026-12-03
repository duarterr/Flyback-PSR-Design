// Versão da página (mostrada no rodapé)
const FLY_VERSAO = { versao: "1.3", data: "2026-12-03" };
window.addEventListener("DOMContentLoaded", () => { const e = document.getElementById("ver_"); if (e) e.textContent = `versão ${FLY_VERSAO.versao} · ${FLY_VERSAO.data}`; });
