# Sprite Collection — MVP

MVP inicial em Next.js com identidade visual dark.

## Já funciona
- Catálogo com as 35 variantes informadas.
- Busca por código/nome e filtros: todas, possuídas, faltantes e completas.
- Marcação de posse e das três conquistas: 👑 Nv. 5, 1️⃣ Fase e 🏆 Battle Royale.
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

## Próxima etapa: Supabase
O MVP atual salva no navegador. Para contas, sincronização entre dispositivos e perfis públicos:
1. Crie um projeto em https://supabase.com.
2. Execute `supabase/schema.sql` no SQL Editor.
3. Integre Supabase Auth e substitua localStorage por `player_progress`.
4. Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` na Vercel.

Nunca coloque `service_role` ou chaves secretas no código do navegador.
