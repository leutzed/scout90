# Brasileirão Série A 2020

De 8 de agosto de 2020 a 25 de fevereiro de 2021, 20 clubes disputaram 38 rodadas em turno e returno. Os 736 jogadores geraram 753 registros por atleta e clube. Os 380 placares somam 944 gols. Cada clube disputou 19 partidas em casa e 19 fora.

## Fonte e licença

© Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Dados sob CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, inclua o link da licença e indique as alterações. O Scout90 agregou os intervalos das escalações por registro CBF, clube e temporada. Também abreviou nomes, adaptou IDs e separou gols contra.

## Critérios de contagem

- **Participações.** Conferimos as 8.360 titularidades e as 3.435 entradas. Cada atleta conta uma vez por partida em que esteve em campo. As passagens por clubes diferentes têm registros próprios. São 11.795 participações.
- **Minutos.** Somamos os trechos das escalações com os acréscimos dos dois tempos. A fonte conta pelo menos um minuto por trecho, inclusive nas trocas no fim do jogo. Foram 5.392 intervalos de escalação ao todo, somadas as duas equipes de cada partida. Considere essa diferença ao comparar indicadores por 90 minutos com outras fontes.
- **Gols.** Conferimos cada placar e os pontos, gols marcados e sofridos dos 20 clubes com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2020). Dos 944 gols, 922 foram atribuídos a jogadores da equipe que marcou e 22 foram contra. Cada gol contra aparece apenas na coluna própria do autor. Claudinho e Luciano marcaram 18 gols cada.
- **Identidade.** Reutilizamos 626 IDs pelo registro da CBF. Os demais 110 aguardam revisão de perfil. Um mesmo atleta pode aparecer em perfis separados entre provedores. Usamos o registro da CBF para identificar jogadores e os IDs do catálogo para os clubes. Nomes de exibição podem estar abreviados. Homônimos do mesmo clube podem ter o registro entre parênteses.
- **Cobertura.** A base inclui jogos, titularidades, minutos com acréscimos, gols e gols contra. Os minutos podem passar de 90 por partida. Assistências, notas, finalizações, passes e duelos estão indisponíveis. Também ficaram ausentes defesas, cartões e desarmes. Zero corresponde a uma contagem observada.
## Conferência das escalações

Os 380 jogos têm os 22 titulares identificados. Conferimos os registros de entrada e saída com os intervalos de cada equipe. Os 20 clubes disputaram 19 jogos em casa e 19 fora. A soma das participações inclui uma por atleta em cada jogo disputado.

### Ajustes e decisões de contagem

- **Jogo 097.** Bahia x Atlético-GO. Reatribuímos os 98 minutos do goleiro reserva Maurício Kozlinski ao titular Lucas Oliveira, camisa 8. A lista tinha só dez titulares e os intervalos incluíam dois goleiros para o Atlético. Oliveira e Jean jogaram todos os trechos. O gol de Jean foi preservado. [Ficha ou relato da partida](https://www.correio24horas.com.br/ec-bahia/com-lei-do-ex-de-goleiro-bahia-perde-para-atletico-go-em-casa-0920) · [Segunda referência](https://www.uol.com.br/esporte/futebol/ultimas-noticias/2020/09/13/bahia-x-atletico-go.amp.htm)
- **Jogo 206.** Grêmio x Ceará. Churín entrou e marcou no mesmo minuto indicado na súmula. A base registra o gol na fronteira entre dois intervalos. Mantivemos a autoria e o tempo jogado. [Ficha ou relato da partida](https://gauchazh.clicrbs.com.br/esportes/gremio/noticia/2020/11/prova-dos-9-os-numeros-de-diego-souza-e-churin-na-vitoria-sobre-o-ceara-ckhkjtqf100170170wba8ao38.html)
- **Jogo 251.** Flamengo x Bahia. Corrigimos o primeiro gol do Bahia, aos seis minutos do segundo tempo. Índio Ramírez, camisa 15, estava em campo. O autor indicado na tabela de eventos, Rodriguinho, entrou aos 34 minutos. Mantivemos o placar e os minutos de ambos. [Ficha ou relato da partida](https://www.uol.com.br/esporte/futebol/ultimas-noticias/2020/12/20/flamengo-x-bahia-veja-os-gols-da-partida-do-brasileirao.htm) · [Segunda referência](https://www.correio24horas.com.br/ec-bahia/em-jogo-de-duas-viradas-bahia-perde-para-o-flamengo-no-maracana-1220)
- **Jogo 302.** Botafogo x Atlético-GO. A entrada do camisa 38 no lugar de Kevin aos 36 minutos da segunda etapa aparecia só com o número da camisa nos intervalos. Confirmamos o único registro de Barrandeguy em 32 listas do Botafogo da mesma edição. Foram 17 minutos com acréscimos. [Ficha ou relato da partida](https://www.botafogo.com.br/noticias/botafogo-1-x-3-atl-tico-goianiense)

Preservamos os arquivos de origem. As correções valem para a agregação desta edição. O número da camisa só identifica o atleta dentro de sua equipe na partida.



[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2020_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_A_2020_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
