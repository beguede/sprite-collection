# Sprite Collection — MVP

MVP inicial em Next.js com identidade visual dark.

## Já funciona
- Catálogo com as 35 variantes informadas.
- Busca por código/nome e filtros: todas, possuídas, faltantes e completas.
- Marcação por jogador de posse e três conquistas: 👑 Nv. 5, 1️⃣ capturado na partida e 🏆 vitória Battle Royale.
- Exibição de raridade e da característica “Direto do Cofre” por sprite.
- Indicadores de progresso e salvamento automático no navegador (localStorage).

## Rodar localmente
Requer Node.js 20.9+.

```bash
npm install
npm run dev
```
Acesse http://localhost:3000.

## Publicar na Vercel
1. Envie o conteúdo deste projeto para um repositório GitHub.
2. Importe o repositório em https://vercel.com/new.
3. Mantenha as configurações Next.js e clique em Deploy.

## Banco Supabase

O progresso também pode ser sincronizado por conta quando o Supabase estiver configurado. Para preparar o banco:

1. Em um banco novo, execute `supabase/schema.sql` no **SQL Editor**.
2. Para o projeto existente que já tem as três tabelas, execute `supabase/migrations/20261207_sprite_characteristics_and_player_progress.sql` e depois `supabase/migrations/20261208_sprite_storage_paths.sql`, nesta ordem.
3. `sprites.rarity_id` referencia `rarities`, o catálogo controlado de raridades (`Raro`, `Gelatinoso`, `Épico`, `Lendário` e `Infinito`). `sprites.direct_from_vault` guarda a característica fixa “Direto do Cofre”.
4. `player_progress` guarda, por usuário e sprite, `owned`, `match_capture`, `battle_royale_win` e `level_5`. A migração copia os valores antigos de `phase`, `battle` e `crown` para os novos campos.
5. RLS limita leitura e alterações de progresso ao usuário autenticado. As características dos sprites ficam públicas para leitura.
6. Para editar o catálogo pela aplicação, execute `supabase/migrations/20261210_sprite_admin_policy.sql` e depois `supabase/migrations/20261211_sprite_rarities_and_names.sql`.
7. No Supabase Auth, marque a conta que administrará o catálogo com `app_metadata.is_admin = true`. Depois, saia e entre de novo na aplicação para renovar a sessão; o link **Admin** aparecerá no cabeçalho e abrirá `/admin`.
8. A tela Admin permite corrigir o nome, escolher uma raridade cadastrada, atualizar `direct_from_vault` e caminho da imagem. O ID dos sprites permanece estável ao corrigir nomes, preservando o progresso já salvo.

## Imagens no Supabase Storage

1. No Supabase, abra **Storage → New bucket**, use o nome `sprite-images` e marque o bucket como **Public** para permitir a leitura das imagens do catálogo.
2. Se ainda não executou a migração anterior de características/progresso, execute-a primeiro. Depois, execute `supabase/migrations/20261208_sprite_storage_paths.sql` para adicionar `sprites.image_path` e preencher os 35 caminhos convencionados.
3. Converta as imagens para WebP com fundo transparente, se possível, e envie para os caminhos indicados em `image_path`.
4. O padrão é `sprites/<código>/<nome-em-kebab-case>.webp`, por exemplo `sprites/001/elemental-de-agua.webp`.

O app salva apenas o caminho no Postgres e monta a URL pública do bucket. O bucket é somente leitura pelo app; faça novos envios pelo Dashboard do Supabase. As 35 imagens iniciais já foram enviadas para o bucket `sprite-images`.

O script de migração é aditivo e pode ser reexecutado. Ele mantém as colunas antigas de progresso para facilitar a transição e não apaga os valores existentes.

## Conectar o app ao Supabase

1. Copie `.env.example` para `.env.local`.
2. No Supabase, abra **Connect** e copie o **Project URL** e a **Publishable key** para `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Reinicie `npm run dev` depois de salvar as variáveis.
4. Em **Authentication → URL Configuration**, inclua `http://localhost:3000` na lista de URLs de redirecionamento. Para produção, configure também a URL publicada na Vercel.
5. Abra **Authentication → Users** para verificar novos cadastros. Se a confirmação de e-mail estiver habilitada, confirme pelo link recebido antes de entrar.

O app oferece cadastro, login, logout e recuperação de senha. Ao entrar numa conta sem progresso na nuvem, ele pergunta antes de importar o progresso local; contas com dados existentes na nuvem mantêm esses dados como fonte principal. A Publishable key é própria para uso no cliente com RLS habilitado. Nunca coloque `service_role` ou chaves secretas no código do navegador.
