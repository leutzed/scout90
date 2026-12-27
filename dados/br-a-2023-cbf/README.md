# Brasileirão Série A 2023

De 15 de abril a 6 de dezembro de 2023, 20 clubes disputaram 38 rodadas em turno e returno. Os 740 jogadores geraram 753 registros por atleta e clube. Os 380 placares somam 946 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© 2023 Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 3.575 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 11.935 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.316 intervalos por equipe. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Conferimos cada placar e os pontos, gols marcados e sofridos dos 20 clubes com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2023). Dos 946 gols, 923 foram atribuídos a atletas do time que marcou e 23 foram gols contra. Cada gol contra entra apenas na coluna de gols contra do autor. Paulinho marcou 20 gols pelo Atlético-MG.
- **Identidade.** Reutilizamos 584 IDs pelo registro da CBF. Os demais 156 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para os clubes. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.

## Ajustes documentados

- [Jogo 056](https://atletico.com.br/partida/atletico-x-internacional-2/). Na escalação do Atlético-MG faltaram Nathan Silva e Rubens. Os intervalos incluíam dois reservas desde o início e duplicavam Bruno Fuchs após a saída de Mariano. Com a ficha do clube e registros únicos da mesma temporada, atribuímos 100 minutos a cada titular omitido, 94 a Mariano e seis a Bruno Fuchs. O goleiro reserva Matheus Mendes não atuou.
- [Jogo 167](https://ge.globo.com/rs/futebol/times/internacional/noticia/2023/07/31/bruno-henrique-estreia-pelo-inter-e-pede-jogo-maduro-na-argentina-pressao-gigantesca.ghtml). Entrada de Bruno Henrique no intervalo por Aránguiz, camisa 8. ID recuperado de outras súmulas do Inter na edição. Foram 53 minutos.
- [Jogo 217](https://ge.globo.com/mt/futebol/times/cuiaba/noticia/2023/09/03/atuacoes-do-cuiaba-walter-comete-falha-e-rikelme-marca-contra-de-suas-notas.ghtml). O registro bruto do gol contra aos 17 do segundo tempo apontava para um reserva sem entrada, camisa 3. Atribuímos o gol contra a Rikelme, camisa 20, titular até os 33 do segundo tempo. Nenhum minuto ou placar foi modificado. [Segunda referência](https://www.uol.com.br/esporte/futebol/ultimas-noticias/2023/09/03/gremio-x-cuiaba-brasileirao-2023.htm).
- [Jogo 248](https://ge.globo.com/pr/futebol/times/coritiba/noticia/2023/10/02/slimani-cumpre-expectativa-no-coritiba-faz-dois-gols-em-quatro-jogos-e-ganha-elogios-e-um-matador.ghtml). Substituição de Slimani por Edu, camisa 99, aos 24 do segundo tempo. Registro único do Coritiba na temporada. Foram 28 minutos.

As correções se aplicam aos dados agregados desta edição. Os arquivos de origem estão disponíveis abaixo.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2023_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2023_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
