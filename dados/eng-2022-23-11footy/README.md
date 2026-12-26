# Premier League 2022/23

© [11footy](https://github.com/fm-devlab/11footy-dataset/releases/tag/11footy-2026-11-10), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Adaptação do Scout90 para uso não comercial. Ao compartilhar, preserve a atribuição, o link da licença e a indicação de mudanças. [Licença da versão](https://raw.githubusercontent.com/fm-devlab/11footy-dataset/11footy-2026-11-10/LICENSE).

## Recorte

A temporada regular inglesa teve 20 equipes e 380 jogos, de 5 de agosto de 2022 a 28 de maio de 2023. Cada clube disputou 19 partidas em casa e 19 fora. Os 1.084 gols conferem com as fichas por equipe e jogo, incluindo gols contra. Os totais marcados e sofridos por clube conferem com a [classificação final](https://www.rsssf.org/tablese/eng2023.html). Copas e Championship ficam fora.

São 554 atletas em 569 combinações de jogador e clube. Em transferências, os registros de cada equipe permanecem separados.

## Adaptação e limites

Agregação por jogador e clube em 380 partidas. Minutos e titularidade de match_players, jogos de appeared em player_match_statistics, demais indicadores de player_match_statistics apenas para quem atuou. Sem totais cumulativos, sem imputação. IDs locais separados do Sofascore. As chaves locais derivam do tipo de entidade e do ID de origem, preservado em sourceId. A competição e a temporada na 11footy têm IDs 1 e 266. O clube é o da escalação daquele jogo. As 11.345 participações resultaram em 569 registros de 554 jogadores.

Em 394 entradas a escalação informa zero minuto e os eventos informam um. Usamos a escalação para minutos porque reproduz os totais sazonais dos 569 registros por jogador e clube. Em 217 registros a contagem de jogos supera a da tabela sazonal porque a ficha confirma entradas de zero minuto. Em 12 registros o atleta somou zero minuto pelo clube.

O painel inclui gols, assistências, gols contra, chutes, chutes no alvo, passes-chave, faltas cometidas e sofridas, jogos, minutos e titularidades. Valores ausentes permanecem nulos ou omitidos. Não há notas, xG, duelos, cartões, defesas ou estatísticas completas de passes.

[Arquivo da liga](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/england.premier-league.csv.zip) · [Diretório de jogadores](https://github.com/fm-devlab/11footy-dataset/releases/download/11footy-2026-11-10/players.csv.zip)
