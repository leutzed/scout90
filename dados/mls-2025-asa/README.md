# MLS 2025 · Temporada regular

Dados de [American Soccer Analysis](https://www.americansocceranalysis.com/), publicados e adaptados sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). A [API pública](https://app.americansocceranalysis.com/api/v1/openapi.json) declara a licença dos dados. O Scout90 traduziu campos e posições, gerou IDs numéricos mantendo os códigos de origem e associou as tabelas por jogador e clube. Compartilhe adaptações sob a mesma licença com o crédito da fonte.

O [calendário da MLS](https://www.mlssoccer.com/news/mls-announces-2025-regular-season-schedule) prevê 510 partidas. Conferimos 30 clubes com 34 jogos cada de 22 de fevereiro a 18 de outubro de 2025, sem playoffs. São 882 registros de 850 atletas. Coleta em 2026-12-25. O diretório da ASA abrange várias temporadas. As fichas históricas usam os dados de identidade disponíveis na consulta, sem substituir o clube de cada registro pelo atual.

## O que as métricas cobrem

Os minutos incluem acréscimos. Foram conferidas 15.699 participações por partida em cada tabela individual. As somas de minutos conferem com as duas tabelas da temporada. A ASA registra 180 recortes com mais minutos do que 90 vezes o número de jogos. O painel preserva esses valores.

Os gols e as assistências primárias vêm de xgoals. Os gols individuais somam 1.481 e conferem com os gols de jogadores por time e partida na ASA. Em 49 casos o placar da equipe é um gol superior ao total atribuído a jogadores. O Scout90 preserva a distinção. A assistência segue a definição da ASA, que pode diferir da contagem da liga.

O painel usa jogos e tentativas de passe de xpass, com a taxa de acerto convertida para percentual. Também inclui chutes, chutes no alvo, xG e passes-chave. A estatística original fica em sourceStats. Duelos, métricas defensivas e notas ficam ausentes. Valores nulos e zeros são preservados.

## Consultas

As cinco respostas originais são vetores JSON. As tabelas individuais usam divisão por clube e mínimo de zero minutos. As duas consultas adicionais por partida atingiram o limite de 10.000 linhas e foram verificadas separadamente em cinco grupos disjuntos de seis clubes.

- [xgoals](https://app.americansocceranalysis.com/api/v1/mls/players/xgoals?split_by_teams=true&minimum_minutes=0&season_name=2025&stage_name=Regular%20Season)
- [xpass](https://app.americansocceranalysis.com/api/v1/mls/players/xpass?split_by_teams=true&minimum_minutes=0&season_name=2025&stage_name=Regular%20Season)
- [players](https://app.americansocceranalysis.com/api/v1/mls/players)
- [teams](https://app.americansocceranalysis.com/api/v1/mls/teams)
- [gx](https://app.americansocceranalysis.com/api/v1/mls/games/xgoals?season_name=2025&stage_name=Regular%20Season)
- [games](https://app.americansocceranalysis.com/api/v1/mls/games?status=FullTime&season_name=2025&stage_name=Regular%20Season)
