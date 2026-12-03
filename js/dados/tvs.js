// ===================================================================
//  Biblioteca de TVS para o grampo do primário (TVS em série com diodo de bloqueio)
//  Série SMAJ (400 W, SMA/DO-214AC), versões unidirecionais "A" (V_BR ±5 %).
//  Valores da tabela de características elétricas do datasheet Littelfuse SMAJ
//  (10/1000 µs); Pd = dissipação média em regime (TL = 75 °C).
//
//  nome   código
//  Vrwm   tensão de trabalho reversa (stand-off), V
//  Vbr    tensão de ruptura máxima a IT, V
//  Vc     tensão de grampeamento máxima a Ipp, V
//  Ipp    corrente de pico de pulso (10/1000 µs), A
//  Pd     dissipação média máxima em regime, W
//
//  O grampeamento no conversor é estimado como V_BR máx + R_d·Ipk, com R_d = (V_C − V_BR máx)/Ipp.
// ===================================================================
const TVS = [
  { nome: "SMAJ58A", Vrwm: 58, Vbr: 71.2, Vc: 93.6, Ipp: 4.27, Pd: 1 },
  { nome: "SMAJ60A", Vrwm: 60, Vbr: 73.7, Vc: 96.8, Ipp: 4.13, Pd: 1 },
  { nome: "SMAJ64A", Vrwm: 64, Vbr: 78.6, Vc: 103, Ipp: 3.88, Pd: 1 },
  { nome: "SMAJ70A", Vrwm: 70, Vbr: 86.0, Vc: 113, Ipp: 3.54, Pd: 1 },
  { nome: "SMAJ75A", Vrwm: 75, Vbr: 92.1, Vc: 121, Ipp: 3.31, Pd: 1 },
  { nome: "SMAJ78A", Vrwm: 78, Vbr: 95.8, Vc: 126, Ipp: 3.17, Pd: 1 },
  { nome: "SMAJ85A", Vrwm: 85, Vbr: 104, Vc: 137, Ipp: 2.92, Pd: 1 },
  { nome: "SMAJ90A", Vrwm: 90, Vbr: 111, Vc: 146, Ipp: 2.74, Pd: 1 },
  { nome: "SMAJ100A", Vrwm: 100, Vbr: 123, Vc: 162, Ipp: 2.47, Pd: 1 },
  { nome: "SMAJ110A", Vrwm: 110, Vbr: 135, Vc: 177, Ipp: 2.26, Pd: 1 },
  { nome: "SMAJ120A", Vrwm: 120, Vbr: 147, Vc: 193, Ipp: 2.07, Pd: 1 },
  { nome: "SMAJ130A", Vrwm: 130, Vbr: 159, Vc: 209, Ipp: 1.91, Pd: 1 },
  { nome: "SMAJ140A", Vrwm: 140, Vbr: 171, Vc: 227, Ipp: 1.76, Pd: 1 },
  { nome: "SMAJ150A", Vrwm: 150, Vbr: 185, Vc: 243, Ipp: 1.65, Pd: 1 },
  { nome: "SMAJ160A", Vrwm: 160, Vbr: 197, Vc: 259, Ipp: 1.54, Pd: 1 },
  { nome: "SMAJ170A", Vrwm: 170, Vbr: 209, Vc: 275, Ipp: 1.45, Pd: 1 },
  { nome: "SMAJ180A", Vrwm: 180, Vbr: 220, Vc: 292, Ipp: 1.37, Pd: 1 },
];
