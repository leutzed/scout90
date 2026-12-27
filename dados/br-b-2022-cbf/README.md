# Brasileirão Série B 2022

De 8 de abril a 6 de novembro de 2022, 20 clubes disputaram 38 rodadas em turno e returno. Os 796 jogadores geraram 808 registros por atleta e clube. Os 380 placares somam 766 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 3.671 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 12.031 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.366 intervalos por equipe. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Conferimos cada placar e os pontos, gols marcados e sofridos dos 20 clubes com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-b/2022). Dos 766 gols, 745 foram atribuídos a jogadores da equipe que marcou e 21 foram contra. Cada gol contra aparece apenas na coluna própria do autor. Gabriel Poveda marcou 19 gols pelo Sampaio Corrêa.
- **Identidade.** Reutilizamos 503 IDs pelo registro da CBF. Os demais 293 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para 19 clubes. O CSA recebeu um ID local por estar ausente do catálogo. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

### Jogo 343, Sport x Vasco, 16 de outubro de 2022

Sport x Vasco. A fonte indicava zero trocas, 94 minutos e o autor do empate entre os reservas sem atuação. Recompusemos cinco trocas de cada equipe com os números das camisas e os registros da própria escalação. Usamos os acréscimos declarados na súmula, dois e cinco minutos. A partida foi interrompida após o empate. Os 97 minutos são a duração de referência pelo critério da base. A súmula marca Erick aos 34 do segundo tempo e o clube aos 35. Adotamos os 34 da súmula.

O pênalti de Raniel aos 49 do segundo tempo consta desde a versão original. A entrada no intervalo dá ao atacante 50 minutos pelo método de contagem da base. A duração inclui os acréscimos previstos e exclui o tempo de espera após a interrupção.

Conferimos os dez pares de entrada e saída na [súmula da CBF, página 3](https://www.netvasco.com.br/news/noticias16/arquivos/20221017-050101-1-.pdf#page=3) e na [ficha técnica do Vasco](https://vasco.com.br/vasco/vasco-empata-com-o-sport-recife-pelo-campeonato-brasileiro/). As duas tabelas de origem foram preservadas. O ajuste afeta os dados agregados desta edição.


[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2022_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2022_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
