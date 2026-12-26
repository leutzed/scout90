# MLS 2022 · Temporada regular

© [American Soccer Analysis](https://www.americansocceranalysis.com/). Os dados da [API](https://app.americansocceranalysis.com/api/v1/openapi.json) e esta adaptação estão sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). O Scout90 adaptou campos, posições, identificadores e escalas percentuais. Mantenha a atribuição e a licença ao compartilhar adaptações.

O [calendário da MLS](https://www.mlssoccer.com/news/mls-announces-2022-regular-season-schedule) corresponde a 476 jogos entre 26 de fevereiro e 9 de outubro de 2022. São 28 clubes com 34 partidas cada. A consulta exclui os playoffs, a Leagues Cup e outras competições. A estreia do Charlotte FC elevou a liga a 28 equipes. O painel traz 769 jogadores em 784 registros por clube. Os 15 atletas que atuaram em dois clubes aparecem uma vez por vínculo.

### Como ler os números

Conforme o [glossário da ASA](https://www.americansocceranalysis.com/glossary), os minutos incluem os acréscimos. Em 168 registros o total ultrapassa 90 vezes o número de jogos. As 890 assistências são primárias. A coluna de minutos soma 1.038.154 em todas as equipes. Os jogos individuais seguem count_games de xpass. Em um vínculo não houve tentativa de passe. Preservamos o zero da ASA. Três registros não têm país informado. O Scout90 apresenta a taxa de acerto de passes da ASA em escala de 0 a 100. Os campos de origem ficam em sourceStats.

Os gols dos jogadores somam 1.379. Conferimos os dois lados das 476 partidas com os totais de jogadores da ASA. Os placares somam 1.409 gols. Em 30 partidas há um gol de diferença. O Scout90 não distribuiu essa diferença entre os jogadores. A base inclui xG, finalizações, chutes no alvo, passes-chave, passes tentados e taxa de acerto. As demais métricas, como nota, duelos e indicadores defensivos, ficam indisponíveis.

### Coleta e identidade

Consulta em 2026-12-26. As duas tabelas de totais usam temporada 2022, fase Regular Season, divisão por clube e limite mínimo de zero minutos. Os diretórios históricos de pessoas e clubes servem à identificação. A equipe vem do registro de 2022, nunca do clube atual no perfil. Cada ID local deriva do tipo de entidade e do código ASA em sourceId. Não há associação automática a outros fornecedores por nome.

As consultas detalhadas por partida atingiram o limite de 10.000 registros. A conferência usou quatro grupos de seis clubes e um de quatro, sem sobreposição. Cada tabela detalhada trouxe 14.425 participações únicas. Os totais de minutos, gols, assistências primárias, chutes, chutes no alvo, passes-chave, tentativas de passe e aparições conferem com os dados individuais por clube. As consultas detalhadas ficam na auditoria privada.

- [xgoals](https://app.americansocceranalysis.com/api/v1/mls/players/xgoals?split_by_teams=true&minimum_minutes=0&season_name=2022&stage_name=Regular%20Season)
- [xpass](https://app.americansocceranalysis.com/api/v1/mls/players/xpass?split_by_teams=true&minimum_minutes=0&season_name=2022&stage_name=Regular%20Season)
- [players](https://app.americansocceranalysis.com/api/v1/mls/players)
- [teams](https://app.americansocceranalysis.com/api/v1/mls/teams)
- [gx](https://app.americansocceranalysis.com/api/v1/mls/games/xgoals?season_name=2022&stage_name=Regular%20Season)
- [games](https://app.americansocceranalysis.com/api/v1/mls/games?status=FullTime&season_name=2022&stage_name=Regular%20Season)
