// Histórico de versões, mostrado no fim da aba Sobre (mais nova primeiro).
// Versão = MAIOR.MENOR.(nº do commit), a mesma de js/versao.js; uma entrada por commit, escrita a partir
// da mensagem do commit. Ao fazer um commit, acrescente a entrada dele no topo (o gancho
// ferramentas/hooks/pre-commit avisa quando falta a da versão que está sendo criada).
const CHANGELOG = [
  { v: "1.3.8", data: "2026-12-10",
    t: "Opção \"Ligar partes nos pinos\" (opt.ligExt da MagAPI 1.0.26): a busca do magnético também testa partes cortadas (P/2*) e ramos em paralelo (P‖2); a página e o relatório avisam quantos pinos livres a mais o arranjo pede. Histórico de versões na aba Sobre, com a versão atualizada a cada commit" },
  { v: "1.3.7", data: "2026-12-04",
    t: "Correntes nos diodos (média, pico, rms e perda) na página e no relatório; campo \"AWGs disponíveis\", enviado à MagAPI em opt.awgs, com troca dos fios fora da lista quando a MagAPI é antiga" },
  { v: "1.3.6", data: "2026-12-03", t: "Esquema: terra e rótulos GND das saídas" },
  { v: "1.3.5", data: "2026-12-03",
    t: "\"Abrir no otimizador de magnéticos\" (projeto manual, resultado ótimo e Resumo): abre o otimizador e envia as entradas e o magnético escolhido, restringindo a busca a ele" },
  { v: "1.3.4", data: "2026-12-03",
    t: "Otimização: pontos cuja área-produto não cabe em nenhum núcleo marcado não vão à MagAPI" },
  { v: "1.3.3", data: "2026-12-03",
    t: "Esquema: rede VCCA no pino VDD do CI e posição do R_START; erros mostrados na tela em vez de página em branco" },
  { v: "1.3.2", data: "2026-12-03",
    t: "Esquema elétrico com os valores do projeto no Resumo e no relatório; projeto sem magnético calculado não é dado como aprovado" },
  { v: "1.3.1", data: "2026-12-03",
    t: "Projeto de flyback PSR: página de projeto manual e otimizado com a MagAPI" },
];
