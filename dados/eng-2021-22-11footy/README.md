# Premier League 2021/22 · Fase regular

© [11footy](https://github.com/fm-devlab/11footy-dataset/releases/tag/11footy-2026-11-10). Os dados e a adaptação estão sob [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Uso não comercial com atribuição e indicação das mudanças. [Licença da edição](https://raw.githubusercontent.com/fm-devlab/11footy-dataset/11footy-2026-11-10/LICENSE).

De 13 de agosto de 2021 a 22 de maio de 2022, 20 clubes disputaram 38 rodadas, com 19 jogos em casa e 19 fora para cada clube. Excluímos copas e divisões inferiores. Conferimos os 380 placares com os gols e gols contra por equipe e partida. Os 1.071 gols e os totais marcados e sofridos pelos 20 clubes conferem com a [classificação final](https://www.rsssf.org/tablese/eng2022.html).

## Identidade e minutos

Agregação por jogador e clube em 380 partidas. Minutos e titularidade de match_players, jogos de appeared em player_match_statistics, demais indicadores de player_match_statistics apenas para quem atuou. Sem totais cumulativos, sem imputação. IDs locais separados do Sofascore. Em 20/03/2022 corrigimos a identificação da substituição de Rico Henry por Tariqe Fosu-Henry. A ficha individual de Fosu veio dos totais sazonais de sua única participação. Não redistribuímos eventos. São 10.485 participações, 537 atletas e 546 registros por jogador e clube. Os nove atletas que defenderam dois clubes aparecem uma vez por vínculo. Cada ID local deriva do tipo de entidade e do ID da 11footy, mantido em sourceId. A competição tem ID 1 e a edição tem ID 265 na 11footy.

Contamos as participações mesmo quando o atleta entrou nos acréscimos e a escalação registrou zero minuto. Em 254 entradas, a ficha estatística informa um minuto e a escalação zero. Mantivemos os zeros, que reproduzem os minutos sazonais por jogador e clube. Sete registros somam zero minuto. Em 162 registros, o número de participações supera a contagem de partidas com minutos positivos do provedor.

Em Leicester 2 × 1 Brentford, em 20 de março de 2022, Tariqe Fosu-Henry entrou no lugar de Rico Henry. A fonte repete o ID de Henry nos dois lados da substituição. A escalação registra 75 minutos para Henry e 15 para Fosu. Faltou a ficha estatística individual de Fosu. Como foi sua única partida pelo clube na liga, usamos os totais sazonais disponíveis. Chutes no alvo e faltas cometidas e sofridas ficaram nulos. A troca consta no minuto 74 da descrição dos eventos e no minuto 75 da escalação. Mantivemos o chute de Fosu, os zeros informados de gols, assistências e passes-chave e os IDs separados, 48335 para Fosu e 48295 para Henry. [Relato do Brentford](https://www.brentfordfc.com/en/news/leicester-city-2-brentford-1-630997) · [Estreias da Premier League](https://www.premierleague.com/en/news/2224780).

## Cobertura

Há jogos, titularidades, minutos, gols, assistências, gols contra, chutes, chutes no alvo, passes-chave e faltas cometidas e sofridas. Nota, xG, duelos, cartões, defesas e métricas sem cobertura ficam indisponíveis. Nulos indicam ausência de informação. Os zeros indicam contagens informadas pela fonte. A edição tem 15.156 fichas de escalação e 15.155 de estatísticas por partida antes da conciliação.

[Arquivo da liga](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/england.premier-league.csv.zip) · [Cadastro de jogadores](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/players.csv.zip)
