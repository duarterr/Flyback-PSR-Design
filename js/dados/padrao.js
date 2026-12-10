// ===================================================================
//  Projeto padrão: 24 V/0,625 A + 5 V/0,2 A, 100–300 Vdc, GP8632SG, SMAJ120A, EFD20
//  As bibliotecas (CIS, TVS) vêm de js/dados/cis.js e js/dados/tvs.js; o projeto guarda
//  uma cópia delas, que pode ser editada na aba Entradas sem mudar os arquivos.
// ===================================================================
const FLY_DEF = {
  versao: 1,
  proj: { nome: "Flyback 24 V + 5 V (100–300 Vdc)", projetista: "Equipe GEDRE", email: "gedre@gedre.ufsm.br", cliente: "GEDRE", codigo: "", rev: "A", obs: "" },
  entrada: { Vmin: 100, Vmax: 300, eta: 0.85 },
  prim: { nome: "P", pIni: "3", pFim: "4" },
  saidas: [
    { nome: "S1", V: 24, I: 0.625, Vf: 0.7, dV: 240, C: 220, ESR: 30, pIni: "6", pFim: "5" },
    { nome: "S2", V: 5, I: 0.2, Vf: 0.4, dV: 50, C: 220, ESR: 30, pIni: "8", pFim: "7" },
  ],
  aux: { nome: "Aux", VDD: 15, Iext: 0, Vf: 0.7, pIni: "1", pFim: "2" },
  ci: "GP8632SG",
  ciLib: JSON.parse(JSON.stringify(CIS)),
  tvsLib: JSON.parse(JSON.stringify(TVS)),
  par: { Cd: 100, kder: 0.9, kcs: 0.9, kccm: 1.15, ocpMin: 0.1, ocpMax: 0.35, Rlo: 10, Cvdd: 4.7, tst: 1, klk: 1, fsAlvo: 75, kvrwm: 1.3, kdio: 1.3, kPd: 0.5, tauC: 20 },
  manual: { N1: 3.1739, Lp: 600, Rcs: 0.47, Rhi: 69.8, Rst: 1000, tvs: "SMAJ120A", espiras: null, mag: null },
  mag: { url: "https://duarterr.github.io/Inductor_Design/", cores: ["EFD15/8/5", "EFD20/10/7"], mats: ["N87", "PC95"], Bmax: 0.3, J: 10, dT: 50, LlkMax: 2, gapMax: 2.5, tol: 2, npMax: 3, K: 4, awgMin: 24, awgMax: 42, awgs: "", ligExt: true, litz: false, tiw: false, T: 100, Tcore: 90, NH: 15, maxProj: 10 },
  otim: {
    N1: { min: 2.4, max: 4.0, passo: 0.2 }, Lp: { min: 200, max: 1000, passo: 50 }, tvs: TVS.map((t) => t.nome), cis: ["GP8632SG"], auto: true, fsMin: 40,
    magPorPonto: 3, maxPontos: 120,
    pesos: { perdas: 1, volume: 1, area: 0, vsw: 0.2, ipk: 0.2, dT: 0, fs: 0, vdio: 0, fab: 0.2, cap: 0.2 },
  },
};
