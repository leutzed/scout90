# Brasileirão Série A 2024

De 13 de abril a 8 de dezembro de 2024, 20 clubes disputaram 38 rodadas em turno e returno. Os 710 jogadores geraram 729 registros por atleta e clube. Os 380 placares somam 929 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© 2023 Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 3.638 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 11.998 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.368 intervalos por equipe. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Conferimos cada placar e os pontos, gols marcados e sofridos dos 20 clubes com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2024). Foram 912 gols a favor e 17 contra. Um gol contra conta apenas na coluna de gols contra do autor. Yuri Alberto e Alerrandro terminaram com 15 gols cada.
- **Identidade.** Reutilizamos 530 IDs pelo registro da CBF. Os demais 180 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para os clubes. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.

## Divergências conferidas

- [Fluminense x Red Bull Bragantino, jogo 004](https://www.uol.com.br/esporte/futebol/ultimas-noticias/2024/04/13/fluminense-x-red-bull-bragantino.htm). A relação marcava 12 titulares do Bragantino. Usamos Douglas Mendes, confirmado na escalação da partida, no lugar do goleiro reserva Fabrício. O tempo da equipe permaneceu igual.
- [Internacional x Vasco, jogo 141](https://as.com/resultados/futbol/brasil/2024/directo/regular_a_15_473770/). A tabela de trocas omitiu a entrada de Lyncon no lugar de Rojas por lesão no intervalo. O gol de Lyncon estava registrado. Com sete minutos de acréscimo no primeiro tempo e seis no segundo, creditamos 52 minutos a Rojas e 51 a Lyncon.
- [Vasco x Red Bull Bragantino, jogo 205](https://vasco.com.br/vasco/em-sao-januario-vasco-empata-com-o-rb-bragantino-pelo-campeonato-brasileiro/). A camisa 23 apareceu sem o registro do atleta na relação. Vinculamos a troca de Hugo Moura por Zé Gabriel ao registro do camisa 23 confirmado em outras súmulas do Vasco. A entrada aos 32 do segundo tempo rendeu 17 minutos.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2024_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2024_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
