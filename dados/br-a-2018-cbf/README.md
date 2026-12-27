# Brasileirão Série A 2018

De 14 de abril a 2 de dezembro de 2018, 20 clubes disputaram 38 rodadas em turno e returno. Os 720 atletas geraram 741 registros por jogador e clube. Os 380 placares somam 827 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 2.265 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 10.625 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.018 intervalos de escalação ao todo, somadas as duas equipes de cada partida. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Dos 827 gols, 800 foram atribuídos a atletas da equipe que marcou e 27 foram contra. Cada gol contra aparece apenas na coluna própria do autor. Gabriel Barbosa marcou 18 gols pelo Santos.
- **Identidade.** Reutilizamos 572 IDs pelo registro da CBF. Os demais 148 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para 19 clubes. Atribuímos um ID local ao Paraná Clube, que ainda estava fora do catálogo. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

## Classificação e placares

Os pontos, os gols marcados e os sofridos dos 20 clubes conferem com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2018). O Sport somou 42 pontos em campo, com 11 vitórias e 9 empates. A [punição de três pontos pelo STJD](https://ge.globo.com/google/amp/pe/futebol/times/sport/noticia/sport-e-punido-pelo-stjd-com-perda-de-tres-pontos-na-serie-a-de-2018.ghtml) explica os 39 pontos oficiais. A dedução altera a classificação, sem efeito nos placares ou nas estatísticas dos atletas.

## Correção da escalação do Vitória

**Jogo 094.** Vitória 1 x 0 Chapecoense, 6 de junho de 2018. A lista do Vitória tinha dez titulares. Os intervalos davam 97 minutos ao goleiro reserva Caíque, ao lado do titular Ronaldo, e omitiam Lucas Marques e Yago. A ficha da partida e a substituição da camisa 8 pela 77 aos 30 minutos do segundo tempo identificam Lucas Marques como titular e Yago como substituto. Pelo registro único de Lucas em outras listas do Vitória, conferimos 76 minutos para Lucas, 21 para Yago e nenhum para Caíque. Ronaldo atuou os 97 minutos. O placar e a soma dos minutos da equipe foram preservados.

Conferimos a escalação e a troca em duas fichas da partida. [Folha Vitória](https://www.folhavitoria.com.br/esportes/neilton-decide-vitoria-faz-1-a-0-na-chapecoense-e-sai-da-zona-do-rebaixamento/) e [Correio](https://www.correio24horas.com.br/ec-vitoria/vitoria-bate-a-chapecoense-e-volta-a-vencer-no-brasileirao-0618).

No jogo 119, Palmeiras x Flamengo, normalizamos os espaços nos códigos dos goleiros e na identificação dos dois gols. Os nomes, registros, minutos e placar da partida coincidem nos arquivos de jogos e de escalações após a leitura desses campos.


Preservamos os arquivos de origem. As correções valem para a agregação desta edição. O número da camisa só identifica o atleta dentro de sua equipe na partida.



[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2018_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2018_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
