# Projeto de flyback PSR (GEDRE)

Página para projetar flybacks quase-ressonantes com regulação pelo primário (PSR): projeto manual ou otimização de tudo (relação de espiras, Lp, TVS e magnético) por critérios com pesos. O magnético vem do otimizador de magnéticos GEDRE pela MagAPI.

Abra `index.html` direto do disco; não precisa de servidor. A MagAPI roda na página do otimizador (https://duarterr.github.io/Inductor_Design/), carregada num quadro oculto, então a busca de magnéticos precisa de internet ou do endereço de uma cópia local (aba Projeto → seção Magnético → Endereço).

## Uso

1. **Aba Projeto, à esquerda** (igual para o manual e o ótimo): identificação, entrada, saídas (com o ripple máximo de cada uma e os pinos dos enrolamentos), parâmetros e magnético.
2. **Projeto manual** (aba à direita): escolhas (CI, N1 com o N1 máx., Lp, TVS, resistores, Cout e ESR, cada um com o valor sugerido) e o resultado. "Otimizar magnético" pede os melhores magnéticos à MagAPI e refaz o projeto com as espiras inteiras e a dispersão de cada um. Com "AWGs disponíveis" preenchido (por exemplo `22-29, 34, 37`), a lista vai à MagAPI em `opt.awgs` e a busca só usa esses fios. Com uma MagAPI antiga, que só aceita faixa, os fios fora da lista são trocados pelos da lista e cada troca é reavaliada; só ficam os viáveis. "Ligar partes nos pinos" (ligado por padrão) manda `opt.ligExt` e a busca também testa partes cortadas ligadas em pinos livres do carretel (`P/2* S P/2*`) e ramos em paralelo no mesmo par de pinos (`P‖2 S P‖2`). Quando o arranjo escolhido tem partes cortadas, a página e o relatório indicam quantos pinos livres a mais ele pede; desligue a opção se o carretel não tiver pinos sobrando.
3. **Projeto ótimo** (aba à direita): faixas (mín./máx. automáticos pela região viável; só o passo é escolhido), CIs, TVS e pesos da varredura; varre N1, Lp e os CIs marcados com os TVS marcados, dimensiona resistores e capacitores de saída e pede o magnético de cada ponto à MagAPI. Clicar num resultado o seleciona como projeto de saída, sem mudar o projeto manual; "Copiar para o projeto manual" traz os valores.
4. **Resumo**: tudo sobre o projeto de saída (manual ou ótimo selecionado), com o esquema elétrico e os valores do projeto (também no relatório).
5. **Gráficos** e **Relatório**: do projeto de saída.
6. **Tabelas**: bibliotecas de CIs (uma linha por CI) e TVS do projeto.
7. **Salvar** grava o projeto (`.flyback.json`). "Abrir no otimizador de magnéticos" (Projeto manual, resultado ótimo e Resumo) abre o otimizador com `#carregar` e envia as entradas e o magnético escolhido (mensagem "carregar" da MagAPI); o relatório de produção sai de lá.

## Bibliotecas

Os dados ficam em arquivos separados, um objeto por item, com os campos explicados no topo de cada arquivo:

- `js/dados/cis.js`: controladores PSR (`CIS`).
- `js/dados/tvs.js`: TVS do grampo (`TVS`), série SMAJ (Littelfuse) de 58 a 180 V.
- `js/dados/padrao.js`: projeto padrão (`FLY_DEF`).

Cada projeto guarda uma cópia das bibliotecas, que pode ser editada na aba Tabelas sem mudar os arquivos. Ao abrir um projeto, os itens dos arquivos que ele não tem são acrescentados; o botão "recarregar do arquivo" volta um item aos valores do arquivo.

## Estrutura

```
index.html                página
css/estilo.css            estilo do otimizador de magnéticos (o mesmo arquivo)
css/flyback.css           complementos desta página
js/dados/                 bibliotecas e projeto padrão
js/calculo/flyback.js     modelo do flyback (sem tela; roda também no Node)
js/api/magapi.js          cliente da MagAPI (iframe + postMessage)
js/ui/interface.js        tela (abas Projeto, Gráficos, Tabelas, Relatório, Ajuda, Sobre)
js/ui/graficos.js         gráficos em SVG (tela e relatório)
js/ui/identidade.js       cores, logo e instituição GEDRE
js/ui/logo_gedre.js       logo embutido
js/relatorio/pdf.js       gerador de PDF sem bibliotecas (o do otimizador de magnéticos)
js/relatorio/relatorio.js relatório de projeto do flyback
js/versao.js              versão (MAIOR.MENOR.nº do commit) e data, geradas pelo gancho de commit
js/changelog.js           histórico de versões, mostrado no fim da aba Sobre
ferramentas/empacotar.py  gera dist/Projeto_Flyback_PSR.html (um arquivo só)
ferramentas/hooks/        gancho pre-commit
```

## Versão e histórico

A cada commit, o gancho `ferramentas/hooks/pre-commit` reescreve `js/versao.js` com a versão `MAIOR.MENOR.N` (N = nº de commits, contando o novo) e a data, e refaz `dist/Projeto_Flyback_PSR.html`. Ative uma vez por clone com `git config core.hooksPath ferramentas/hooks`. Para mudar MAIOR.MENOR, troque `base` em `js/versao.js`. Antes de cada commit, acrescente no topo de `js/changelog.js` a entrada da versão nova (o gancho avisa quando falta); ela aparece no fim da aba Sobre.

## Modelo

- Ponto de operação QR: Ipk = Pin·k + √((Pin·k)² + 2·Pin·Tm/Lp), com k = 1/Vin + 1/Vor e tempo morto Tm = (2n−1)·Tv, Tv = π·√(Lp·Cd). O vale n é o primeiro com período ≥ 1/fs_max (pulo de vales).
- Correntes no pior caso (Vin mínima, carga plena): primário Ipk·√(D/3); secundários Ipk_s = 2·Io/D2, Irms = Ipk_s·√(D2/3). O Ipk do fluxo é o maior na faixa de Vin.
- Rcs sugerido = menor entre k_cs·Vcs/Ipk e K_CC·N1·Vcs/(2·k_ccm·Io_eq) (CIs com K_CC).
- FB: R_FB_sup = R_FB_inf·(Vaux/V_FB − 1), Vaux = (Naux/Ns1)·(Vo1 + Vf1).
- Grampo: V_C = V_BR máx + R_d·Ipk; P_TVS = ½·Llk·Ipk²·fs·V_C/(V_C − Vor).
- Chave: condução (Irms²·Rdson ou Vce·D·Ipk/2) e carga capacitiva no vale ½·Cd·(Vin − Vor)²·fs.
- Limite: em carga leve o CI ainda reduz fs e Ipk no modo CV, o que o modelo não inclui.
