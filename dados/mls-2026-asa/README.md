# MLS 2026 — temporada regular (cobertura parcial de métricas)

Fonte e autoria dos dados: [American Soccer Analysis](https://www.americansocceranalysis.com/), API pública. Os dados originais e adaptados nesta pasta estão sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), conforme a [declaração oficial do provedor](https://github.com/American-Soccer-Analysis/itscalledsoccer-r#overview). O Scout90 adaptou os nomes de campos, posições e IDs para o seu formato; os IDs ASA permanecem em `sourceId`.

Temporada regular de 2026, encerrada em 07/11/2026, consulta em 20/12/2026. Foram confirmados 510 jogos (34 por clube), 30 clubes, 915 registros jogador/clube e 878 jogadores distintos. Nenhuma duplicata jogador/clube. Os minutos coincidem entre as duas tabelas de produção individual. Os playoffs foram excluídos.

Campos disponíveis: minutos, gols, assistências primárias, finalizações, finalizações no alvo, xG, passes-chave, tentativas de passe, percentual de acerto e jogos informados pelo endpoint de passes. Os dados originais de finalizações e passes permanecem em `sourceStats`. Duelos aéreos, nota e métricas defensivas não foram disponibilizados e ficam ausentes no consolidado.

As cinco respostas originais são os endpoints `players/xgoals`, `players/xpass`, `players`, `teams` e `games/xgoals` da API MLS. Nas respostas de identidade, a API abrange também perfis históricos; o consolidado limita-se aos registros 2026. As consultas estatísticas foram filtradas por temporada 2026 e fase Regular Season; as consultas individuais utilizaram `split_by_teams=true` e `minimum_minutes=0`. A API retorna vetores de dados, sem paginação.
