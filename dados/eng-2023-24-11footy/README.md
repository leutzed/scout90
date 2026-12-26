# Premier League 2023/24

© [11footy](https://github.com/fm-devlab/11footy-dataset/releases/tag/11footy-2026-11-10), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Adaptação do Scout90 para uso não comercial. Ao compartilhar, preserve a atribuição, o link da licença e a indicação de mudanças. [Licença da versão](https://raw.githubusercontent.com/fm-devlab/11footy-dataset/11footy-2026-11-10/LICENSE).

## Recorte

A temporada regular inglesa teve 20 equipes e 380 jogos, de 11 de agosto de 2023 a 19 de maio de 2024. Cada clube disputou 19 partidas em casa e 19 fora. Os 1.246 gols conferem com as fichas por equipe e jogo, incluindo gols contra. Os totais marcados e sofridos por clube conferem com a [classificação final](https://www.rsssf.org/tablese/eng2024.html). Copas e Championship ficam fora.

Bournemouth × Luton Town foi interrompido em 16 de dezembro de 2023. A liga [remarcou a partida](https://www.premierleague.com/en/news/3885238) para 13 de março de 2024. Somente o 4 a 3 da 17ª rodada entra na contagem. Foram 31 participantes distintos e 990 minutos em cada equipe.

## Adaptação e limites

Agregação por jogador e clube em 380 partidas. Minutos e titularidade de match_players, jogos de appeared em player_match_statistics, demais indicadores de player_match_statistics apenas para quem atuou. Sem totais cumulativos, sem imputação. IDs locais separados do Sofascore. As chaves locais derivam do tipo de entidade e do ID de origem, preservado em sourceId. A competição e a temporada na 11footy têm IDs 1 e 267. O clube é o da escalação daquele jogo. As 11.384 participações resultaram em 580 registros de 570 jogadores.

Em 569 entradas a escalação informa zero minuto e os eventos informam um. Usamos a escalação para minutos porque reproduz os totais sazonais dos 580 registros por jogador e clube. Em 282 registros a contagem de jogos supera a da tabela sazonal porque a ficha confirma entradas de zero minuto. Em 27 registros o atleta somou zero minuto pelo clube.

O painel inclui gols, assistências, gols contra, chutes, chutes no alvo, passes-chave, faltas cometidas e sofridas, jogos, minutos e titularidades. Valores ausentes permanecem nulos ou omitidos. Não há notas, xG, duelos, cartões, defesas ou estatísticas completas de passes.

[Arquivo da liga](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/england.premier-league.csv.zip) · [Diretório de jogadores](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/players.csv.zip)
