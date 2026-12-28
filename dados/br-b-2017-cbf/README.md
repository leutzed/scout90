# Brasileirão Série B 2017

De 12 de maio a 25 de novembro de 2017, 20 clubes disputaram 38 rodadas em turno e returno. Os 732 jogadores geraram 747 registros por atleta e clube. Os 380 placares somam 820 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 2.259 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 10.619 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.012 intervalos de escalação no total, somando os dois lados de cada partida. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Os pontos, gols marcados e sofridos dos 20 clubes conferem com a [classificação final](https://www.uol.com.br/esporte/futebol/campeonatos/serie-b/2017/jogos/). Dos 820 gols, 804 foram da equipe que marcou e 16 foram contra. O gol contra consta apenas no campo próprio do jogador. [Mazinho e Bergson](https://ge.globo.com/google/amp/sp/tem-esporte/futebol/brasileirao-serie-b/noticia/com-16-gols-cada-mazinho-e-bergson-fecham-serie-b-empatados-na-artilharia.ghtml) fizeram 16 gols cada.
- **Identidade.** Reutilizamos 469 IDs pelo registro da CBF. Os demais 263 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Reaproveitamos 19 IDs de clubes. O Luverdense recebeu um ID local. O número da camisa vincula eventos dentro de uma partida. O registro CBF identifica cada atleta entre edições.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

Quinze jogadores atuaram por dois clubes. Cada um tem um ID e um registro por clube. As 11 titularidades de atletas identificados com a marca TA foram conferidas pelo registro na escalação inicial.

## Divergências de horário

- **023, Criciúma x América-MG.** A [súmula](https://conteudo.cbf.com.br/sumulas/2017/24223se.pdf) registra Erick Flores no intervalo e a saída aos 18 do primeiro tempo. A [ficha do jogo](https://www.dgabc.com.br/Noticia/2676338/em-casa-criciuma-leva-virada-do-america-mg-e-permanece-na-lanterna-da-serie-b) confirma que Alex Maranhão substituiu Erick. Usamos o minuto 18 do segundo tempo, compatível com a [cronologia](https://e-scorespot.com/match/criciuma-america-mg/144320) e com o intervalo já presente nas escalações. O Scout90 computa 18 minutos para Erick e 30 para Alex, incluindo acréscimos.
- **071, Ceará x Luverdense.** A [súmula](https://conteudo.cbf.com.br/sumulas/2017/24271se.pdf) coloca o gol de Léo Cereja antes da entrada dele. A [ficha do Ceará](https://cearasc.com/competicoes/partida/4082) confirma a entrada aos 28 e o gol aos 30 do segundo tempo. Usamos esse horário para conferir a presença em campo. Contamos o gol uma vez e preservamos os minutos das substituições.

Os arquivos originais foram preservados. O Scout90 aplicou os ajustes ao calcular as estatísticas por jogador e clube.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2017_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2017_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
