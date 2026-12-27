# Brasileirão Série A 2019

De 27 de abril a 8 de dezembro de 2019, 20 clubes disputaram 38 rodadas em turno e returno. Os 694 jogadores geraram 716 registros por atleta e clube. Os 380 placares somam 876 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 2.251 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 10.611 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 4.988 intervalos de escalação ao todo, somadas as duas equipes de cada partida. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Dos 876 gols, 853 foram atribuídos a atletas da equipe que marcou e 23 foram contra. Cada gol contra aparece apenas na coluna própria do autor. Gabriel Barbosa marcou 25 gols pelo Flamengo.
- **Identidade.** Reutilizamos 567 IDs pelo registro da CBF. Os demais 127 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para os clubes. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

## Conferência dos placares e da classificação

Comparamos os 380 resultados com os eventos de gol. Os pontos dos 20 clubes coincidem com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2019). A soma dos placares dá 45 gols a favor do Atlético-MG e 39 contra o Internacional. A tabela da CBF exibe 44 e 38. Os outros 38 totais de gols dos clubes conferem. Usamos os valores por partida, que também constam da [RSSSF](https://rsssf.github.io/tables/braz2019.html). A [Federação Goiana](https://www.fgf.esp.br/pt/noticias/view.php?q=21759) registra 876 gols na competição. O [arquivo do Atlético-MG](https://www.galodigital.com.br/enciclopedia/Futebol_Profissional_-_Temporada_2019) confirma 45 gols marcados e 49 sofridos.

### Jogo 371, Internacional x Atlético-MG

Internacional 2 x 1 Atlético-MG, 8 de dezembro. As duas tabelas de origem registravam 0 a 0. A ficha técnica do Atlético confirma o placar e os gols de Otero, Guerrero e Víctor Cuesta. Verificamos as três identidades e a presença em campo. O relato do clube marca o empate aos 36 do segundo tempo e a Gazeta Esportiva aos 37. O atleta estava em campo nas duas marcações. Acrescentamos o placar e os três gols ao consolidado, sem alterar minutos ou publicar horários estimados.

Conferimos o [relato do Atlético-MG](https://atletico.com.br/atletico-sofre-gol-no-ultimo-lance-e-perde-no-beira-rio/) e o [segundo relato da partida](https://www.uol.com.br/esporte/futebol/ultimas-noticias/2019/12/08/internacional-x-atletico-mg.htm). No primeiro turno, o [Internacional venceu por 3 a 1](https://atletico.com.br/atletico-fecha-1o-turno-com-derrota-para-o-internacional/). O jogo 371 manteve os minutos por atleta da fonte.

### Jogo 062, Atlético-MG x CSA

Atlético-MG 4 x 0 CSA, 2 de junho. Faltavam três titulares na escalação inicial do Atlético e os intervalos usavam três reservas. A escalação do clube e os registros dos atletas em outras súmulas permitiram identificar Adilson, Luan e Alerrandro. Reatribuímos o gol que aparecia apenas com a camisa 21 a Adilson, já identificado pelo nome na tabela de eventos. Contamos 96 minutos para Adilson e Alerrandro, 64 para Luan e 32 para Vinícius. As três trocas e os minutos totais do time conferem. [Ficha do Atlético-MG](https://atletico.com.br/galo-goleia-no-horto-e-segue-vice-lider-do-brasileirao/).

### Camisa 1 nos jogos 061 e 142

O Internacional e o Santos listaram dois goleiros com a camisa 1. Conferimos que os titulares participaram de todos os intervalos e que os reservas não entraram. Identificamos cada jogador pelo registro da CBF.

Preservamos os arquivos de origem. As correções valem para a agregação desta edição. O número da camisa só identifica o atleta dentro de sua equipe na partida.



[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2019_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2019_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
