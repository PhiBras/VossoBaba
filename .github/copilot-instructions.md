# VossoBaba — instruções permanentes

Monorepo: /frontend (React 18 + Vite + Tailwind + React Router, JS/JSX, sem TypeScript) e /backend (Node 20 + Express ESM + Supabase via service_role + zod + JWT). Pagamentos: Mercado Pago Sandbox (Pix). Deploy: Vercel (front) e Render (back).

## Já pronto (NÃO reescrever, NÃO reler inteiro)
- backend/sql/001_schema.sql e 002_storage_and_rls.sql (tabelas: users, venues, venue_photos, venue_slots, matches, match_players, payments, escrow_ledger, webhook_events, player_ratings, venue_reviews, strikes, match_highlights, user_badges, notifications).
- Auth completa (authRoutes, authService, AuthContext, páginas em pages/auth).
- Locais (venueRoutes, venueService, Reservar.jsx, services/venues.js).
- Padrão backend: routes/*.js → services/*.js; schemas zod em schemas/*.js usados com middlewares/validate.js (lê req.validated.{body,params,query}); auth.js e optionalAuth.js; erros via utils/errors.js no formato { error: { code, message } } em pt-BR; valores em centavos inteiros (utils/money.js).
- Padrão frontend: services/api.js (função api(path, options)); contexts Auth/Toast/Theme; modais em components/modals usando components/ui/Modal.jsx; layout AppLayout. Tema por variáveis CSS e Tailwind. Mantenha classes e estilo existentes.
- Posições canônicas: 'Meia-Atacante', 'Goleiro', 'Zagueiro / Fixo', 'Atacante / Pivô'.
- Regras em docs/DECISOES.md (ledger de custódia sobre Mercado Pago Sandbox; VIP PRO = 20+ jogos e 90%+ assiduidade; sorteio com 1 goleiro → Time Verde).

## Regras de economia (obrigatórias)
1. Leia SOMENTE os arquivos que for editar ou que cite diretamente; nunca varra o repositório.
2. Não reformate nem reescreva arquivos existentes; faça edições mínimas. (Perfil.jsx e outras páginas têm código compacto: preserve.)
3. Não rode `npm install` mais de uma vez por fase nem comandos de verificação repetidos; no máximo 1 `node --check`/build ao final.
4. Não crie documentação extra; ao final acrescente no máximo 10 linhas em docs/DECISOES.md e uma seção curta em docs/TESTES_MANUAIS.md.
5. Não faça perguntas: assuma o mais simples e registre a suposição em DECISOES.md.
6. Responda ao final com no máximo 10 linhas: arquivos criados/alterados e como testar. Depois pare e aguarde meu "continuar".
7. Mensagens de erro e UI em pt-BR; sem TypeScript; sem novas dependências além das listadas na fase.