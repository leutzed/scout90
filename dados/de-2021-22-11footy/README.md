# Bundesliga 2021/22 · Temporada regular

© [11footy](https://github.com/fm-devlab/11footy-dataset/releases/tag/11footy-2026-11-10). Dados e adaptação sob [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) para uso não comercial. Mantenha os créditos e indique mudanças. [Licença desta versão](https://raw.githubusercontent.com/fm-devlab/11footy-dataset/11footy-2026-11-10/LICENSE).

Os 18 clubes jogaram 34 rodadas, de 13 de agosto de 2021 a 14 de maio de 2022. Cada um fez 17 partidas em casa e 17 fora. A repescagem do Hertha contra o Hamburgo ficou fora. Contabilizamos 511 jogadores em 523 registros por atleta e clube. Os 954 gols, incluídos os gols contra, conferem com os 306 placares. Conferimos os gols marcados e sofridos dos 18 clubes na [tabela da Bundesliga](https://www.bundesliga.com/en/bundesliga/table/2021-2022).

## Minutos e identidade

Agregação de 306 partidas por jogador e clube. IDs locais baseados no ID da 11footy e tipo de entidade. Mantidos os IDs 8961 e 31213, excluídas as linhas redundantes 42113 e 42083 sem eventos. Jogos, titularidades e minutos das escalações com três ajustes confirmados em match_events: Klostermann 88 para 84, Mittelstädt 69 para 65 e Thielmann 7 para 8. Métricas individuais dos eventos, sem imputação. Grafia de Julian Eitschberger mantida pelo mesmo ID 59639 e camisa 42 da edição seguinte. As adaptações são distribuídas para uso não comercial com atribuição. Os números 7 e 60 identificam a competição e a edição na 11footy. Os códigos originais permanecem em sourceId.

Em 184 entradas, a escalação marca zero minuto e os eventos marcam um. Contamos as participações com zero minuto. Sete registros somam zero minuto. As substituições documentadas alteram três totais sazonais em relação à fonte. As 9.391 participações incluem 127 registros por jogador e clube com mais aparições do que jogos com minutos positivos. Uma transferência mantém o vínculo de cada clube separado.

- [Leipzig × Leverkusen](https://sport.sky.de/fussball/rb-leipzig-vs-leverkusen/spielfilm/450011). A saída de Klostermann coincide com a entrada de Bonnah aos 84 minutos completos. O total de Klostermann passa de 1.642 para 1.638.
- [Leverkusen × Hertha](https://www.herthabsc.com/en/news/2022/04/match-report-b04bsc-2122). Winkler substituiu Mittelstädt aos 65. O total de Mittelstädt passa de 1.487 para 1.483.
- [Köln × Gladbach](https://sport.sky.de/fussball/koeln-vs-m-gladbach/spielfilm/450007). Duda saiu aos 82 minutos e Thielmann entrou na mesma troca. Mantivemos 82 para Duda, apesar dos 90 da ficha de eventos. Thielmann passa de 1.152 para 1.153 na temporada.
- [Leverkusen × Mainz](https://www.bundesliga.com/de/bundesliga/spieltag/2021-2022/6/bayer-04-leverkusen-vs-1-fsv-mainz-05/liveticker). A entrada de Lee Jae-Sung consta na escalação e nos eventos, apesar do indicador de presença desmarcado. Mantivemos os 14 minutos da escalação e contamos o jogo. A tabela de eventos marca a troca um minuto antes.

As duas entradas redundantes vinham sem camisa e sem estatísticas. A troca identifica o substituído e o jogador que entrou. Usamos a linha com camisa 35 e eventos em ambos os casos. Os dois clubes passam a somar 990 minutos em cada partida após conciliar entrada e saída.

## Cobertura

Jogos, titularidades, minutos, gols, assistências, gols contra, chutes, chutes no alvo, passes-chave e faltas cometidas e sofridas. Os passes-chave de Solomon Bonnah Owusu, Marten Winkler e Julian Eitschberger estão indisponíveis. Mantivemos os três valores nulos. A fonte não cobre notas, xG, duelos, cartões, defesas ou passes completos. Sem imputação de valores. [Dados por jogo](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/germany.bundesliga.csv.zip) · [Diretório de atletas](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/players.csv.zip)
