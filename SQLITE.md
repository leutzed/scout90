# Operação do Scout90 com SQLite

A branch `main` serve a raiz do GitHub Pages. O banco fica no computador que prepara a publicação. O navegador recebe apenas arquivos estáticos. O SQLite local exige Node 24 com node:sqlite e dispensa npm, servidor e Docker.

## Carga e conferência

Execute na raiz da branch. O destino padrão é `~/Scout90-local/scout90.sqlite`. Para um ambiente de teste defina `SCOUT90_DB` com o caminho de outro arquivo fora do repositório.

```sh
node scripts/scout90-db.cjs seed 2026-12-21T11:01:05Z git:585de742a1850ae51819123d44552b12fdc116f5
node scripts/scout90-db.cjs verify
node scripts/scout90-db.cjs backup
```

Esse exemplo identifica a fotografia inicial pelo horário do commit. Não indica quando cada competição foi atualizada em campo. A inspeção inicial encontrou 33 edições, 20.094 recortes, 19.116 jogadores, 452 registros com minutos nulos e 8.472 fichas separadas. Os perfis embutidos permanecem nos recortes. A precedência dos perfis e das anotações locais no painel foi mantida.

Use `seed` para iniciar uma cópia a partir de uma fotografia completa e confiável. Uma carga substitui as linhas das edições presentes e os perfis. O catálogo inteiro é importado em uma transação. Evite reaplicar um catálogo antigo com uma data artificialmente nova.

## Atualização no Note

1. Confira a origem, a licença, o corte efetivo e as alterações remotas. Faça um backup antes de mudar o banco. Um único operador deve preparar a publicação por vez.
2. Importe um consolidado Scout90 v1 com recortes completos ou um array de perfis. Exemplo fictício para uma edição existente.

```sh
node scripts/scout90-db.cjs import ../lote.json 2026-12-23T18:00:00Z fornecedor-lote-123 incremental
```

Em `incremental`, cada linha substitui a mesma combinação de edição, jogador e clube. Ausentes ficam intactos. Não some totais cumulativos. Use `full` exclusivamente para substituir toda uma edição ou todos os perfis. O mesmo lote, modo, fonte e corte é idempotente. Cortes anteriores ou conflitantes são rejeitados por edição. Os horários devem incluir fuso. Datas sem hora correspondem à meia-noite UTC.

3. Para exportar, confirme que **todo o conteúdo** pode ser publicado, incluindo perfis, campos adicionais, nomes e originais. O comando abaixo atualiza a cópia de trabalho e não transmite arquivos.

```sh
node scripts/scout90-db.cjs build --authorized
node scripts/scout90-db.cjs verify
node --test tests/*.test.cjs
git status --short
```

4. Revise o diff. Inclua no mesmo commit catálogo, consolidados, perfis, índices alterados e o novo arquivo em `snapshots/`. Preserve os anteriores. Envie para a branch de publicação sem force push. O Pages publica a branch e o Actions verifica a paridade separadamente. Um erro da verificação remota não bloqueia o Pages. Execute os testes antes do envio.

O botão de publicação direta continua disponível. Ele grava na branch de publicação e remove a referência ao índice global para evitar leituras desatualizadas. Após uma alteração direta, sincronize o Git e incorpore as alterações ao banco antes de gerar novamente. Novos originais devem ser guardados separadamente com a identificação da fonte. O importador de consolidados não cria arquivos originais.

## Ranking principal sem liga selecionada

O build também gera `snapshots/<rankingBundle>.gz` com as linhas completas das edições. A compactação compartilha os nomes dos campos entre linhas de mesma estrutura. O Worker descompacta e valida o SHA-256 do conteúdo antes da leitura. A primeira escolha de **Todas as ligas** usa esse arquivo. Se indisponível, o painel usa os consolidados em grupos de até quatro requisições. As bases locais têm prioridade. Uma falha de edição impede apresentar um ranking parcial como completo. O índice menor da aba de busca continua independente.

## Integridade e recuperação

`edition` registra competição, temporada e metadados. `player_stat` preserva o JSON e expõe as métricas do índice como colunas numéricas virtuais. Há índices por jogador, clube, ordem e minutos por edição. `player_profile` guarda as fichas separadas. `revision` guarda fonte, corte, modo, hashes SHA-256 e fotografia integral de cada revisão. Monitore o espaço local, pois o histórico cresce a cada corte. WAL permite leituras simultâneas e serializa gravações. O backup usa VACUUM INTO. Para restaurar, feche os processos, use uma cópia do backup como SCOUT90_DB e valide contra a revisão Git correspondente.

O build confere integridade SQLite, chaves estrangeiras e hashes, escreve o índice imutável e atualiza o catálogo por último. Os arquivos de detalhe mantêm os caminhos antigos por compatibilidade. O histórico completo da publicação é o commit Git. Para reverter uma publicação, reverta o commit correspondente na branch e valide antes do push. Para restaurar temporariamente a publicação anterior à promoção, configure o Pages para `codex/sqlite-incremental`, pasta raiz. Essa cópia usa seu próprio catálogo e grava na própria branch. Retome as atualizações pela `main` após a recuperação.

O Worker verifica o SHA-256 do índice global e decodifica o JSON uma vez por sessão da página. A filtragem continua em JavaScript. Uma falha usa os índices individuais e depois os consolidados. Para reproduzir o teste local, sirva a raiz em localhost e abra **Todas as ligas**, escolha todas as temporadas, mínimo de zero minutos e ID 1843731. Verifique Grêmio e CRB. O filtro padrão de 900 minutos exclui a passagem de 373 minutos pelo CRB.

`node scripts/scout90-db.cjs check` reconstrói a publicação em memória e compara todos os documentos e índices sem depender do banco privado. Quando o catálogo não aponta para um snapshot, verifica os índices individuais.
