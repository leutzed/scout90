# Brasileirão Série B 2023

De 14 de abril a 25 de novembro de 2023, 20 clubes disputaram 38 rodadas em turno e returno. Os 772 jogadores geraram 785 registros por atleta e clube. Os 380 placares somam 796 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© 2023 Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 3.677 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 12.037 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.456 intervalos por equipe. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Conferimos cada placar e os pontos, gols marcados e sofridos dos 20 clubes com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-b/2023). Dos 796 gols, 772 foram creditados a jogadores da equipe que marcou e 24 foram contra. Gols contra aparecem somente na coluna própria do autor.
- **Identidade.** Reutilizamos 433 IDs pelo registro da CBF. Os demais 339 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para 17 clubes. Atribuímos IDs locais a ABC, Sampaio Corrêa e Tombense. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.

## Ajustes documentados
- [Jogo 038](https://guaranifc.com.br/futebol-profissional/guarani-e-superado-em-caxias-do-sul/). Juventude x Guarani. Substituímos o goleiro reserva Álvaro por Iván Alvariño, camisa 14, nos 97 minutos do Guarani. A ficha do clube diverge sobre o goleiro. Mantivemos Pegorari, titular na súmula e em duas fichas independentes. [Diário do Grande ABC](https://www.dgabc.com.br/Noticia/3961727/veterano-nene-marca-e-juventude-derruba-os-100-do-guarani-na-serie-b) e [Pioneiro](https://gauchazh.clicrbs.com.br/pioneiro/esportes/noticia/2023/05/com-gol-de-nene-juventude-vence-a-primeira-na-serie-b-clh8coed800ek016xhg88z15f.html).
- [Jogo 285](https://www.gremionovorizontino.com.br/2023/09/26/gremio-novorizontino-vence-o-abc-e-sobe-para-3o-no-brasileirao-b/). Novorizontino x ABC. As duas tabelas indicavam 0 a 0. A ficha do clube confirma 2 a 1, com gols de Aylon, Marlon e Wallyson. Conferimos os três registros em campo e preservamos os minutos. A correção recompõe a classificação dos dois clubes.
- **Jogo 176.** José Hugo entrou e marcou aos 20 minutos do segundo tempo. O gol consta na súmula no mesmo minuto da troca. Mantivemos os minutos da escalação.
- [Jogo 248](https://ge.globo.com/pr/futebol/times/coritiba/noticia/2023/10/02/slimani-cumpre-expectativa-no-coritiba-faz-dois-gols-em-quatro-jogos-e-ganha-elogios-e-um-matador.ghtml). Substituição de Slimani por Edu, camisa 99, aos 24 do segundo tempo. Registro único do Coritiba na temporada. Foram 28 minutos.

As correções se aplicam aos dados agregados desta edição. Os arquivos de origem estão disponíveis abaixo.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2023_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2023_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
