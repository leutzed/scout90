# Brasileirão Série B 2025

O Scout90 reuniu as 38 rodadas de 04/04 a 23/11/2025. Os 20 clubes disputaram 380 partidas em turno e returno. Foram 792 jogadores em 820 registros por atleta e clube, incluindo transferências.

## Fonte e licença

© 2023 Igor Patrício Michels · BrazilianFootball/Data · Súmulas da CBF. [Citação do conjunto de dados](https://doi.org/10.5281/zenodo.15207727) · [Licença CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Versão utilizada](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results)

Os dados derivados seguem a licença CC BY 4.0. Ao reutilizá-los, dê crédito ao autor, mantenha o link da licença e indique as alterações. O Scout90 agregou os eventos, abreviou nomes, adaptou IDs, conciliou escalações e separou gols contra.

## Critérios de contagem

- **Jogos e titularidades.** Contamos cada atleta uma vez por partida em que esteve em campo. Os 8.360 titulares e as 3.719 entradas foram conferidos com as escalações e as trocas. São 12.079 participações.
- **Minutos.** Somamos os intervalos de escalação da fonte, incluindo acréscimos. Cada trecho dura pelo menos um minuto, mesmo nas trocas no fim do jogo. Os minutos podem superar 90. Leve essa diferença em conta ao comparar taxas por 90 minutos com outras fontes.
- **Gols.** Os 826 gols a favor e os 17 contra explicam os 843 gols dos placares. Conferimos gols marcados e sofridos e pontos de cada clube com a [classificação da CBF](https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-b/2025). O autor de um gol contra recebe somente o registro de gol contra.
- **Identidade.** A chave incorpora competição, edição, fase, registro do atleta e clube. Os IDs locais dos atletas usam um espaço próprio para o registro da CBF. Os clubes foram ligados ao catálogo brasileiro de 2026. Mantivemos as passagens de um atleta por clubes diferentes. Os nomes de exibição vêm das súmulas e podem estar abreviados. Homônimos podem ter o registro entre parênteses.
- **Registro e camisa.** Em 11 jogos, a tabela por intervalos usou números de camisa no lugar dos registros de Léo Ceará, Maranhão e Vilar. Cruzamos a relação de atletas com os números, clubes, gols e substituições antes de adaptar os IDs. Jogos: 120, 123, 140, 141, 175, 190, 193, 249, 288, 305, 315. As tabelas originais ficaram intactas.
- **Substituição.** Em [Botafogo-SP x Volta Redonda](https://www.terra.com.br/esportes/futebol/brasileiro-serie-b/ao-vivo/botafogo-sp-x-volta-redonda/90442/), a relação de trocas registra a entrada de Vitinho pelo camisa 8 aos 15 minutos do segundo tempo. A tabela por intervalos manteve o titular em campo. Reatribuímos os 34 minutos finais a Vitinho a partir dessa troca. O tempo total do clube ficou igual.
- **Gol e entrada no mesmo minuto.** Em [Criciúma x Operário-PR](https://ge.globo.com/pr/futebol/times/operario-pr/noticia/2025/04/05/criciuma-1x2-operario-pr-gols-e-melhores-momentos-do-jogo-da-serie-b-do-brasileiro-2025.ghtml), Juan Zuluaga entrou e marcou aos 13 minutos do segundo tempo. A fonte colocou o gol no fim do trecho anterior. Contamos o gol uma única vez para o autor registrado e mantivemos o minuto da troca.
- **Conferência.** Validamos as entradas pelos números, clubes e minutos de substituição, inclusive nos dez casos de seis entradas para uma equipe. Os 5.404 intervalos de escalação foram conferidos com o tempo de jogo. A cobertura é parcial porque as súmulas não oferecem todas as métricas do site.
- **Cobertura.** Incluímos apenas jogos, titularidades, minutos, gols e gols contra. Assistências, notas, finalizações, passes, duelos, defesas e cartões individuais ficaram ausentes. Zero significa uma contagem observada.

[Jogos e eventos](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2025_games.json) · [Escalações por intervalo](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/processed/Serie_B_2025_squads.json) · [Descrição do método](https://github.com/BrazilianFootball/Data/tree/f843c814c550808ae50cdb01c39680f90a01513a/results/README.md) · [Licença dos dados](https://github.com/BrazilianFootball/Data/blob/f843c814c550808ae50cdb01c39680f90a01513a/LICENSE-DATA)
