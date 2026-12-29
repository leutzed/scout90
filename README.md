# Scout90

[Abrir o painel](https://leutzed.github.io/scout90/)

Cada campeonato e temporada tem um JSON consolidado. O Brasileirão Série A 2026 tem 749 jogadores na coleta de 29/12/2026, com o campeonato encerrado. O arquivo `brasileirao-serie-a-2026-originais.zip` guarda a coleta anterior, de novembro. Os originais de dezembro ficam fora do repositório.

## Triagem, jogador e relatório

O painel abre na **Triagem**. Escolha um perfil pronto (centroavante de área, ponta de 1x1, meia criador, volante de cobertura, lateral construtor ou zagueiro de saída) ou monte o seu. Cada critério é um percentil mínimo dentro da posição, na mesma liga e temporada, entre jogadores com 450 minutos ou mais. Minutos mínimos e idade máxima completam o recorte. O funil mostra quantos passaram em cada etapa e quantos ficaram fora por falta de dado. Abaixo da tabela de quem passou, **Quase passaram** lista quem ficou a até 10 pontos de percentil de um único critério.

Quando a base não traz a métrica de um critério, a triagem usa uma próxima (gols no lugar de gols sem pênalti, xG no lugar de xG sem pênalti) e avisa na linha do critério. Sem alternativa, o critério fica de fora e o aviso diz isso. Em bases sem posição, como o histórico CBF, os percentis comparam todos os jogadores de linha.

A **página do jogador** tem link próprio, como `#/jogador/840219?liga=brasileirao-serie-a-2026&clube=5981`. Ela mostra idade, posição, minutos, jogos, gols, assistências e disponibilidade estimada (minutos sobre os jogos do clube na edição vezes 90), barras de percentil na posição, uma leitura rápida com ponto forte, alerta e o que validar em vídeo, alertas de amostra, as temporadas do mesmo registro em todas as bases e quatro semelhantes da mesma posição na mesma edição. A ficha privada (posição manual, salário, contrato e anotações) fica recolhida e continua só no navegador.

O **Relatório** monta a triagem de duas páginas a partir da shortlist da Triagem ou dos jogadores adicionados pela página de cada um, até seis. Dá para reordenar os nomes e editar o ponto forte e o alerta de cada um. O PDF para clubes usa só edições com fonte e licença declaradas no catálogo. As edições sem licença declarada geram apenas uma prévia interna, com a marca "Prévia interna · não enviar".

O ranking completo, Todas as ligas, Explorar, Comparador e Semelhantes ficam em **Ferramentas avançadas**. As notas de cada edição estão em **Fontes e cobertura**, e **Sobre e metodologia** explica percentis, ausência de ajuste entre ligas e dados ausentes. A URL guarda a tela, a liga e o perfil da triagem.

No ranking completo, cada aba abre com **Todas** as colunas do perfil, começando pelas essenciais e ordenada pela métrica principal. **Essenciais** reduz a tabela a 8 a 10 colunas. Métricas sem nenhum valor na base aberta saem da tabela e aparecem na nota do perfil. A escolha feita em **Colunas** vale por aba e fica salva no navegador. A coluna **Idade** usa a idade na temporada. Sem filtro de posição, as cores comparam cada jogador com a própria posição quando o grupo tem ao menos 12 registros.

As fontes Inter e Space Grotesk (SIL Open Font License) ficam em `fontes/`, sem dependência externa.

## Ranking com todas as ligas

Na tela principal, selecione **Competição → Todas as ligas**. A visão geral começa com todas as temporadas, goleiros e jogadores de linha, e zero minutos mínimos. Cada linha identifica clube, competição e temporada. Um atleta pode ter mais de um registro. Selecione uma temporada para restringir o conjunto ou uma liga para voltar ao ranking individual.

Filtros, ordenação, percentis, seleção em lote e CSV consideram o resultado inteiro, mesmo quando a página exibe só 100 linhas. A opção **Baixar JSON** neste modo gera um arquivo multiliga para análise externa. Para reimportar no Scout90, baixe uma competição por vez.

## Banco incremental

Consulte [operação, atualização e recuperação do SQLite](SQLITE.md). A publicação direta pelo painel invalida o índice global até o próximo build.

## Publicar um campeonato

No painel, abra **Importar base**, selecione todas as partes da mesma exportação e informe o campeonato e a temporada. Marque **Salvar também no GitHub** para publicar o lote. O painel valida a paginação e salva os originais, o consolidado e o catálogo em um único commit na branch `main`. Revisões anteriores dos originais continuam no repositório.

Use um [token fine-grained](https://github.com/settings/personal-access-tokens/new) com acesso apenas a `leutzed/scout90` e **Contents: Read and write**. O painel usa o token diretamente na API do GitHub e não o grava. Os arquivos enviados ao repositório são públicos e aparecem no seletor depois da implantação do GitHub Pages.

Para uso local, importe sem marcar a opção do GitHub. Use **Baixar JSON** para exportar as estatísticas da base ativa. Fichas e anotações ficam no navegador.

## Perfis de jogadores

O painel lê os dados em `results[].player.profile` de uma base de campeonato. Para complementar bases já carregadas, use **Importar perfis** com o `perfis.json` do agente ou com os JSONs individuais. O cruzamento usa o ID do jogador. Perfis importados por esse botão ficam no navegador.

Os filtros aceitam nacionalidade, intervalo de nascimento, pé preferido e altura em centímetros. As bandeiras são do [Flagpedia](https://flagpedia.net/download/icons).

## Métricas derivadas e estrutura

O ranking oferece Visão geral, Goleiros, Zagueiros, Laterais, Volantes, Box-to-Box, Armadores e Avançados. Cada aba exibe um conjunto de métricas. Os goleiros aparecem exclusivamente na aba Goleiros. As demais abas exibem os jogadores de linha e oferecem um filtro de posição separado. Valor de mercado, contrato, salários cadastrados e custos aparecem nas colunas quando disponíveis. O custo por ação usa o gasto salarial informado para o recorte da competição.

O ranking calcula participações em gols, minutos por ação, diferença entre gols e xG e métricas de goleiros e custos conforme a cobertura de cada base. O xG sem pênalti desconta 0,79 por cobrança e tem piso zero. As contagens estimadas de cruzamentos, dribles, bolas longas e duelos ficam disponíveis quando o percentual arredondado permite identificar um único total. Campos sem dados ou razões sem denominador aparecem como —.

### Métricas da planilha Moneyball

- **Índice de Volume Ofensivo (IVO):** (2,5 × chutes + 6 × no alvo + 12 × taxa no alvo + 3 × xG + 2 × gols sem pênalti + 8 × grandes chances criadas) por 90, vezes a raiz de minutos/900.
- **Índice de Dominância Aérea (IDA):** taxa de vitória vezes a raiz dos duelos aéreos ganhos por 90, com ao menos 10 duelos estimados. A planilha usa por 90 em Zagueiros e o total nas outras abas. O painel usa sempre por 90.
- **Erros defensivos:** 3 × erros que geraram gol + 1,25 × amarelos + 2 × vermelhos + faltas + passes errados.
- **Posse desperdiçada:** passes errados + chutes que não foram ao alvo, como na aba Box-To-Box.
- **Bolas interceptadas:** interceptações + bloqueios de linha + alívios. Desarmes decisivos não existem na fonte.
- **Minutos para criar uma chance perigosa:** minutos / (chutes no alvo + grandes chances criadas + passes-chave).
- **xA:** vem de `expectedAssists` ou, na MLS, da tabela original da American Soccer Analysis. Outras bases dependem de nova coleta.

- **GPI:** (gols sem pênalti / xG sem pênalti) × (xG + xA por 90) × (gols + assistências por 90 + xG + xA por 90) + 0,5 × (gols − xG) por 90.
- **Campos da coleta nova:** `tacklesWon`, `ballRecovery`, `possessionWonAttThird`, `goalsPrevented` (pode ser negativo e só existe para goleiros), `touches`, `shotsFromInsideTheBox`, `shotsFromOutsideTheBox`, `totalCross`, `totalLongBalls`, `totalContest`, `aerialLost` e `duelLost`. Com eles, as tentativas são exatas. Sem eles, continuam estimadas pela taxa. `savesCaught` e `savesParried` não somam as defesas e não são usados.

As 32 edições do Sofascore foram atualizadas em 29/12/2026. Séries menores vêm sem xA, desarmes ganhos e toques. Na LaLiga 2, o xG da fonte soma 11% dos gols, então xG e xA foram anulados na base. Na Série C, o mesmo vale para os campos presentes em um único jogador. Quando o xG soma menos de 85% dos gols, como em várias ligas sul-americanas, o painel avisa que a cobertura parece parcial. A EFL Championship 2025/26 cobre só a temporada regular, sem os playoffs. Valores ausentes ficam nulos, nunca zero.

`blockedShots` conta os chutes do próprio jogador que foram bloqueados. Os bloqueios defensivos estão em `outfielderBlocks`.

O HTML carrega o estilo em `scout90.css` e arquivos JavaScript por responsabilidade: estado, perfis, métricas, gráficos, interface, biblioteca de competições e publicação no GitHub. As bandeiras estão em um arquivo de dados separado.

## Jogadores semelhantes

Abra **Semelhantes** e busque a referência por nome, clube ou ID. O gráfico considera todas as ligas e temporadas do catálogo e lista até dez candidatos com clube, competição e temporada de cada recorte. A posição dos candidatos começa pela posição detalhada do jogador (zagueiro, lateral, volante, meia central, armador, ponta ou centroavante), e o perfil de comparação já vem sugerido por ela. Quem só tem o grupo amplo na base aparece marcado como **Posição ampla** e pode ser excluído. A pontuação usa a distância entre percentis nas métricas da comparação, todas com o mesmo peso, e reduz a nota se faltarem métricas do candidato.

Em **Métricas da comparação**, use um perfil pronto ou **Personalizada** para escolher de 3 a 12 métricas. A escolha fica salva no navegador, separada para goleiros e jogadores de linha, e carrega as estatísticas completas de todas as edições. Cada candidato mostra onde mais se parece e onde mais difere da referência, e a tela informa quantos registros ficaram de fora e por quê. Use **Comparar** para abrir os dois jogadores lado a lado, inclusive entre ligas diferentes.

Em **Comparação por métrica**, selecione um dos candidatos para ver os valores e percentis que entraram na nota.

## Explorar jogadores

A aba **Explorar** combina posição e minutos mínimos com dispersão por quadrantes e distribuição por métrica. As medianas da dispersão são calculadas com os registros que têm valores para os dois eixos. O histograma mostra a mediana e o intervalo P25–P75. Use o seletor ou os pontos da dispersão para destacar jogadores e adicioná-los ao Comparador.

Marque as caixas de seleção no ranking e clique em **Ver mapa de calor** para comparar os candidatos. Os percentis usam o recorte da aba Explorar. Os perfis de idade e valor de mercado dependem das fichas disponíveis. A idade usa 31 de dezembro em temporadas de ano único ou 30 de junho do último ano em temporadas divididas. O valor de mercado estimado mantém a moeda original.

## Todas as ligas

A busca global usa um índice compacto por competição e temporada. O padrão é a temporada mais recente disponível de cada liga. A tabela preserva os registros por clube e indica a competição e a temporada. Abra um jogador para navegar pelos recortes do mesmo ID ou marque de dois a quatro registros para comparar as estatísticas completas.

Na aba **Todas as ligas**, os filtros de continente e país restringem as competições disponíveis. Para classificar novas bases, escolha **País da competição** na importação ou informe `country` no catálogo ao publicar direto pelo Git. Selecione a **Nacionalidade** e, em **Onde joga**, escolha **Jogando no exterior** para excluir as ligas do mesmo país e as que não têm país identificado.

A importação pela interface publica índice, consolidado, partes originais e catálogo no mesmo commit. Se você alterar estatísticas ou fichas diretamente pelo Git, rode `node scripts/update-search-index.cjs` antes de publicar e inclua os índices alterados e `campeonatos.json` no commit. O navegador consulta o consolidado individual quando uma entrada ainda não tem índice.

## Exportar relatório de scouting

Marque os jogadores no ranking e clique em **Exportar relatório**, ou use o botão no **Comparador** (inclusive na comparação entre ligas). O relatório separa os jogadores por posição. Cada ficha traz idade, altura, pé, posição e até 10 métricas da função, com o valor bruto e o percentil lado a lado, mais ponto forte, alerta e o que ver em vídeo. A tabela completa vem no fim, como anexo, com todas as métricas do perfil aberto (ou as colunas personalizadas) e no modo escolhido (**Por 90**, **Totais** ou **Só %**). As fichas usam sempre valores por 90. Linhas sem dado saem da tabela e são listadas em **Como interpretar**.

O percentil compara o jogador com os da mesma posição, na mesma competição e temporada, com pelo menos 450 minutos. Em métricas em que menor é melhor, ele já aparece invertido. Se a base não informa posição, ou tem menos de cinco jogadores nela, a comparação é com todos os jogadores de linha, e a ficha avisa.

O arquivo HTML abre no navegador sem internet. Clique no campo do topo para escrever o que o clube busca e depois em **Imprimir / salvar em PDF**. O texto digitado sai no PDF, mas não fica salvo no HTML. O relatório é gerado no seu navegador e não faz upload da seleção.

O rodapé lista fonte e licença de cada edição. Se houver edição sem fonte licenciada declarada, o relatório sai marcado como **uso interno**. Nota média, salários, valores cadastrados e anotações privadas nunca entram.

## Relatório de triagem em duas páginas

Marque de 1 a 6 jogadores no ranking e clique em **Relatório de triagem**. Escreva a pergunta do clube no campo do topo. A página 1 traz a pergunta, os critérios do recorte (com a parcela do grupo de referência que atende a cada um), o funil e a shortlist com idade, clube, minutos, ponto forte e alerta. A página 2 traz barras de percentil, minutos por temporada e o que validar em vídeo.

Os percentis comparam o jogador só com a mesma posição, na mesma competição e temporada, com pelo menos 450 minutos (ou o mínimo do filtro, se maior). Em métricas em que menor é melhor, o percentil já aparece invertido: P90 é melhor que 90% do grupo. O relatório vai para clubes, então só aceita edições com fonte e licença declaradas no catálogo, como o histórico CBF, 11footy e American Soccer Analysis. Jogadores de outras edições ficam fora, e o botão avisa quando nenhum marcado tem fonte licenciada. Quando a base não informa posição, como no histórico CBF, o percentil compara com todos os jogadores da edição. O rodapé lista fonte, licença e data do corte declaradas no catálogo. O relatório não inclui a nota média, salários, valores cadastrados nem anotações privadas.

## Ficha para post

Na página do jogador, clique em **Ficha para post** para gerar uma imagem PNG com nome, clube, idade, posição, altura, pé, números da temporada e as mesmas barras de percentil da página. Em bases sem essas métricas, como o histórico CBF, as barras mostram os minutos por temporada. Há um modelo vertical (1080 × 1350) e um horizontal (1600 × 900). Use **Baixar PNG** ou **Copiar imagem**.

Em **Personalizada**, escolha até nove estatísticas com dado para o jogador, como amarelos, vermelhos e faltas, e a ordem delas. As que têm as duas leituras alternam entre **Total** e **Por 90**. Totais saem sem percentil, porque dependem dos minutos jogados. A seleção fica no navegador e vale para os próximos jogadores, com uma lista para goleiros e outra para jogadores de linha.

A foto do Wikimedia Commons entra sozinha, com autoria e licença no rodapé. Fotos sem licença declarada não entram: escolha um arquivo em **Usar minha foto** ou deixe as iniciais. A imagem é montada no navegador e a foto não é enviada a lugar nenhum. Nota média, salários, valor de mercado, contrato e anotações ficam de fora. Em edição sem fonte licenciada, a janela avisa para não usar a imagem em material para clubes.

## Recortes salvos

Na aba Jogadores, abra **Recortes salvos** e dê um nome ao recorte. Ele guarda competição, temporada, função, unidade, filtros, colunas, ordem e os registros marcados por jogador e clube. Em Filtros por coluna, use ≥/≤ para incluir a fronteira ou >/< para excluir.

**Reabrir recorte** recompõe os filtros e as marcações disponíveis com a base atual. **Aplicar só filtros** roda a busca novamente sem os marcados; não altera o recorte salvo. **Nova análise** limpa a triagem da tela, mantendo a mesma base e preservando tanto os recortes salvos quanto os jogadores ocultos. Os recortes ficam no navegador, sem sincronização e sem exportar anotações ou salários cadastrados.

## Gráficos da triagem

Em **Jogadores → Mapa do recorte**, compare duas métricas e veja a zona-alvo dos limites ativos. A cor dos pontos considera todas as regras do ranking, e cada ponto abre o registro do jogador e clube. Os eixos só usam métricas numéricas disponíveis.

**Passagem pelos filtros** mostra a perda na primeira etapa que elimina cada registro, distinguindo valor fora do critério de dado indisponível. A contagem final é a mesma da tabela. A ordem das etapas muda onde as perdas aparecem, não o resultado final.

Em **Ver histórico visual** na ficha, compare minutos e métricas por clube, liga e temporada. Cada métrica tem sua escala; não há ajuste de nível da liga. Dados ausentes não são zero, e recortes de amostra curta são sinalizados.

## Fontes de perfis e fotos

Os campos identificados como Wyscout foram selecionados e normalizados pelo Scout90 a partir de [Players, versão 3](https://doi.org/10.6084/m9.figshare.7765196.v3), de Luca Pappalardo e Emanuele Massucco, sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Consulte também [Pappalardo et al. (2019), Scientific Data 6, 236](https://doi.org/10.1038/s41597-019-0247-7). As fotos do Wikimedia Commons são exibidas por URL, com autoria e licença individuais no perfil e no arquivo de origem.
