# MLS 2024 · Temporada regular

© [American Soccer Analysis](https://www.americansocceranalysis.com/). Os dados da [API](https://app.americansocceranalysis.com/api/v1/openapi.json) e esta adaptação estão sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). O Scout90 adaptou campos, posições, identificadores e escalas percentuais. Mantenha a atribuição e a licença ao compartilhar adaptações.

O [calendário da MLS](https://www.mlssoccer.com/news/mls-unveils-2024-regular-season-schedule) corresponde a 493 jogos entre 21 de fevereiro e 19 de outubro de 2024. São 29 clubes com 34 partidas cada. A consulta exclui os playoffs, a Leagues Cup e outras competições. O painel traz 800 jogadores em 819 registros por clube. Os 19 atletas que atuaram em dois clubes aparecem uma vez por vínculo.

### Como ler os números

Conforme o [glossário da ASA](https://www.americansocceranalysis.com/glossary), os minutos incluem os acréscimos. Em 192 registros o total ultrapassa 90 vezes o número de jogos. As assistências são primárias. Os jogos individuais seguem count_games de xpass. O Scout90 mantém o percentual de passes da ASA em escala de 0 a 100, inclusive os zeros que a fonte informa quando o atleta não tentou passes. Os campos de origem ficam em sourceStats.

Os gols dos jogadores somam 1.511. Conferimos os dois lados das 493 partidas com os totais de jogadores da ASA. Os placares somam 1.552 gols. Em 39 jogos há um gol de diferença e em um jogo há dois. O Scout90 não distribuiu essa diferença entre os jogadores. A base inclui xG, finalizações, chutes no alvo, passes-chave, passes tentados e taxa de acerto. As demais métricas, como nota, duelos e indicadores defensivos, ficam indisponíveis.

### Coleta e identidade

Consulta em 2026-12-26. As duas tabelas de totais usam temporada 2024, fase Regular Season, divisão por clube e limite mínimo de zero minutos. Os diretórios históricos de pessoas e clubes servem à identificação. A equipe vem do registro de 2024, nunca do clube atual no perfil. Cada ID local deriva do tipo de entidade e do código ASA em sourceId. Não há associação automática a outros fornecedores por nome.

As consultas detalhadas por partida atingiram o limite de 10.000 registros. A conferência usou quatro grupos de seis clubes e um de cinco, sem sobreposição. Cada tabela detalhada trouxe 15.070 participações únicas. Os totais de minutos, gols, assistências primárias, chutes, chutes no alvo, passes-chave, tentativas de passe e aparições conferem com os dados individuais por clube. As consultas detalhadas ficam na auditoria privada.

- [xgoals](https://app.americansocceranalysis.com/api/v1/mls/players/xgoals?split_by_teams=true&minimum_minutes=0&season_name=2024&stage_name=Regular%20Season)
- [xpass](https://app.americansocceranalysis.com/api/v1/mls/players/xpass?split_by_teams=true&minimum_minutes=0&season_name=2024&stage_name=Regular%20Season)
- [players](https://app.americansocceranalysis.com/api/v1/mls/players)
- [teams](https://app.americansocceranalysis.com/api/v1/mls/teams)
- [gx](https://app.americansocceranalysis.com/api/v1/mls/games/xgoals?season_name=2024&stage_name=Regular%20Season)
- [games](https://app.americansocceranalysis.com/api/v1/mls/games?status=FullTime&season_name=2024&stage_name=Regular%20Season)
