# Brasileirão Série B (CBF) 2026

O site já tem a Série B 2026 de outra fonte com o nome "Brasileirão Série B". O banco aceita uma edição por competição e temporada, por isso esta usa "Brasileirão Série B (CBF)".

O Scout90 reuniu as 38 rodadas da fase regular, de 21/03 a 14/11/2026. Os 20 clubes disputaram 380 partidas em turno e returno. Foram 776 jogadores em 799 registros por atleta e clube, incluindo transferências. Os jogos 381 a 384, do mata-mata de acesso, ficaram fora.

## Fonte e licença

© 2023 Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Licença CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, mantenha o link da licença e indique as alterações. O Scout90 agregou os eventos, adaptou IDs, conciliou escalações, separou gols contra e classificou gols de pênalti e de falta.

## Critérios de contagem

- **Jogos e titularidades.** Contamos cada atleta uma vez por partida em que esteve em campo. São 8.360 titularidades e 12.106 participações.
- **Minutos.** Somamos os intervalos de escalação da fonte, incluindo acréscimos. Os minutos podem superar 90 por jogo.
- **Gols.** Os 873 gols a favor e os 19 contra explicam os 892 gols dos placares. Conferimos os gols marcados por clube com os placares de todos os 380 jogos.
- **Pênalti e falta.** O tipo de gol vem da súmula (PN para pênalti, FT para falta). Foram 80 gols de pênalti e 21 de falta. Pênaltis perdidos não constam, então não há pênaltis cobrados nem conversão.
- **Registro e camisa.** Em 14 jogos, a escalação por intervalos usou o número da camisa no lugar do registro (Vilar no Botafogo-SP e Ronald no Grêmio Novorizontino). Ligamos o número ao registro pela relação de atletas da partida.
- **Substituição.** No jogo 101 (Ponte Preta x Botafogo-SP), a troca de Vilar por Pedro Henrique aos 30 minutos do segundo tempo faltava nos intervalos. No jogo 322 (Grêmio Novorizontino x Ponte Preta), faltava a troca de Ronald por Luiz Otávio aos 22 minutos do segundo tempo. Reatribuímos os minutos finais a quem entrou. O tempo total de cada clube ficou igual.
- **Nomes.** Mantivemos o nome de exibição já usado pelo mesmo registro em edições CBF anteriores. Quando a súmula corta o apelido, usamos o nome completo da súmula se ele começa pelo apelido. Homônimos têm o registro entre parênteses.
- **Cobertura.** Incluímos jogos, titularidades, minutos, gols, gols contra, gols de pênalti e gols de falta. Assistências, notas, finalizações, passes, duelos, defesas e cartões individuais ficaram ausentes. Zero significa uma contagem observada.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2026_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2026_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
