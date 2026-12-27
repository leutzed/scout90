# Brasileirão Série A 2017

De 13 de maio a 3 de dezembro de 2017, 20 clubes disputaram 38 rodadas em turno e returno. Os 720 jogadores geraram 736 registros por atleta e clube. Os 380 placares somam 923 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 2.244 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 10.604 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 4.920 intervalos de escalação ao todo, somadas as duas equipes de cada partida. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Dos 923 gols, 904 foram marcados a favor e 19 contra. Os gols contra entram no placar do adversário e no campo próprio do atleta.
- **Identidade.** Reutilizamos 619 IDs pelo registro da CBF. Os demais 101 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para os clubes. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

## Conferência dos placares e da classificação

Os 20 clubes coincidem em pontos, gols marcados e sofridos com a [classificação da RSSSF](https://rsssf.github.io/tables/braz2017.html). A [CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2017) identifica a competição. Organizamos o [jogo 261](https://ge.globo.com/mg/futebol/brasileirao-serie-a/jogo/07-10-2017/cruzeiro-ponte-preta/) na rodada 28 e o [271](https://www.cbf.com.br/futebol-brasileiro/jogos/undefined/palmeiras-x-esporte-clube-bahia/809784) na 27. Os números dos jogos seguem a ordem dos arquivos.

### Ajustes na agregação

- **042, Vasco x Corinthians.** A camisa 10 do Vasco corresponde a [Mateus Vital](https://www.netvasco.com.br/interativo/trofeunetvasco/res_jogo.php?jogo=913). Conferimos o registro em 21 outras escalações e atribuímos a ele os 95 minutos.
- **127, Sport x Chapecoense.** Faltavam duas entradas nos intervalos do arquivo. A [súmula](https://conteudo.cbf.com.br/sumulas/2017/142127se.pdf) registra a saída de Sander no intervalo e a de Magrão aos 21 do segundo tempo. O nome na troca e no gol diverge da lista de atletas. A escalação e a [ficha da partida](https://www.lance.com.br/brasileirao/andre-diego-souza-marcam-sport-vence-chapecoense.html) identificam Diego Souza, camisa 87, como substituto e autor do terceiro gol. Contamos 47 minutos para Sander, 50 para Diego Souza, 68 para Magrão e 29 para Agenor.
- **131, Botafogo x Sport.** O arquivo indica o gol de Guilherme aos 8 do segundo tempo, antes da entrada aos 18. O [Botafogo](https://botafogo.com.br/noticias/botafogo-2-x-1-sport-17-07-2017-3516) e o [UOL](https://www.uol.com.br/esporte/futebol/campeonatos/brasileiro/serie-a/ultimas-noticias/2017/07/17/botafogo-x-sport.htm) registram o gol aos 24. Contamos um gol para Guilherme e preservamos o tempo de jogo apurado pelas trocas.
- **221, Atlético-MG x Palmeiras.** A camisa 13 do Palmeiras era de [Luan Garcia](https://ge.globo.com/futebol/times/palmeiras/noticia/entenda-por-que-empate-do-palmeiras-com-o-atletico-mg-merece-comemoracao.ghtml). Outros 15 jogos confirmam a matrícula. O zagueiro recebeu os 40 minutos até a expulsão.
- **244, Fluminense x Palmeiras.** Dois reservas do Fluminense aparecem com a camisa 27. Nenhum entrou. A identificação de quem jogou usa o registro individual da CBF.
[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2017_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2017_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
