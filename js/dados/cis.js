// ===================================================================
//  Biblioteca de controladores PSR (flyback quase-ressonante com regulação pelo primário)
//  Um objeto por CI. Para acrescentar, copie um bloco e troque os valores.
//
//  nome       nome do CI (aparece na lista)
//  tipo       "MOSFET" ou "BJT" (chave integrada)
//  VBR        tensão de ruptura da chave, V (BJT: VCBO)
//  Rds        Rdson máximo a 25 °C, Ω (0 para BJT)
//  Vce        Vce(sat), V (0 para MOSFET)
//  Vcs        limiar típico do pino CS, V
//  Vocp       limiar mínimo de sobrecorrente (OCP), V
//  Vfb        referência do amplificador de erro do FB, V
//  Tonmax     on-time máximo, µs
//  fsmax      frequência máxima de comutação, kHz
//  VDDmin     VDD mínimo de operação (UVLO), V
//  VDDmax     VDD máximo de operação, V
//  VDDon      VDD de partida (máximo), V
//  Kcc        razão Tdem/Tsw no modo de corrente constante (0 = não especificado; CC por outro meio)
//  Pmax       potência máxima recomendada pelo fabricante, W
//  Ist        corrente de partida máxima, µA
//  Iop        corrente de operação, mA
//  Tdmin      tempo mínimo de desmagnetização para amostrar o FB, µs
//  Ipk        corrente de pico máxima da chave, A (0 = não informada)
//  conferido  true quando os valores foram conferidos no datasheet
//  obs        observações (fonte, ressalvas)
// ===================================================================
const CIS = [
  {
    nome: "GP8632SG", tipo: "BJT", VBR: 800, Rds: 0, Vce: 0.5, Vcs: 0.5, Vocp: 0.49, Vfb: 2.0, Tonmax: 25, fsmax: 100,
    VDDmin: 5, VDDmax: 21, VDDon: 15.5, Kcc: 0.7273, Pmax: 18, Ist: 20, Iop: 1.5, Tdmin: 2, Ipk: 0, conferido: true,
    obs: "BJT VCBO 800 V. Conferido no datasheet.",
  },
  {
    nome: "KP2143SGA", tipo: "MOSFET", VBR: 650, Rds: 3.0, Vce: 0, Vcs: 1.0, Vocp: 0.98, Vfb: 2.0, Tonmax: 36, fsmax: 120,
    VDDmin: 11, VDDmax: 27, VDDon: 17.5, Kcc: 0, Pmax: 12, Ist: 20, Iop: 1.5, Tdmin: 2.2, Ipk: 0, conferido: true,
    obs: "MOSFET 650 V, Rdson máx. 3 Ω a 25 °C. CC pelo pino CC. Datasheet Kiwi KP214X rev 1.31.",
  },
  {
    nome: "DP1800", tipo: "BJT", VBR: 800, Rds: 0, Vce: 0.5, Vcs: 0.5, Vocp: 0.49, Vfb: 1.3, Tonmax: 20, fsmax: 70,
    VDDmin: 4.5, VDDmax: 23, VDDon: 10, Kcc: 0.5714, Pmax: 12, Ist: 20, Iop: 1.5, Tdmin: 2, Ipk: 0, conferido: true,
    obs: "BJT VCBO 800 / VCEO 480 V. Conferido no datasheet.",
  },
];
