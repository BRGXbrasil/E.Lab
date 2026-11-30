# Correção de navegação no celular — 30/11/2026

Causa: a barra de atalhos inferior herdava `flex-direction: column` da regra global de `nav`. Ela empilhava os botões e ocupava uma grande parte da tela, embora o espaço reservado no conteúdo fosse o de uma barra horizontal.

Correções:
- Direção horizontal explícita, sem quebra de linha, com altura compacta e respeito à área segura do aparelho.
- Mesmo comportamento de celular até 899 px; menu lateral somente a partir de 900 px.
- Menu Mais flutuante com altura limitada e rolagem própria, sem aumentar a altura do cabeçalho.
- Fechamento por seleção, toque fora ou Escape. Os dois botões de menu compartilham o mesmo estado.

Validação: 315 testes; 313 aprovados, nenhuma falha e dois anteriores ignorados. A regressão verifica a cascata real do CSS em 320, 360, 390, 430, 760, 820 e 899 px e o fechamento do menu. A prévia local falhou na conexão do navegador; não foi feito teste visual em Safari.
