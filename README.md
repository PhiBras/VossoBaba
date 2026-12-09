# VossoBaba

Aplicação para reservar quadras, organizar partidas de futebol amador, dividir custos via Pix em custódia e acompanhar presença e reputação.
## Estrutura
- `backend/`: API Express, Supabase, autenticação e pagamentos.
- `frontend/`: aplicação React + Vite.
- `backend/sql/`: schema, RLS e configuração de storage.
## Rodar localmente
Backend, em um terminal:
```powershell
cd backend
npm.cmd install
npm.cmd run dev
```
Frontend, em outro terminal:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
## Variáveis de ambiente
- Backend: `backend/.env.example` — `NODE_ENV`, `PORT`, `FRONTEND_URL`, `APP_PUBLIC_URL`, `API_PUBLIC_URL`, Supabase, JWT, Google OAuth, Mercado Pago, limites de partidas/check-in, Sandbox tools e SMTP. Preencha somente as variáveis necessárias; mantenha chaves secretas no backend.
- Frontend: `frontend/.env.example` — `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_MP_PUBLIC_KEY`, `VITE_SANDBOX_TOOLS`.

## Deploy e demonstração
1. Supabase: execute os SQLs versionados em `backend/sql/`; configure URL, service-role key e buckets no Render (nunca no Vite).
2. Render: conecte `main`, use `backend/render.yaml`, preencha variáveis requeridas, mantenha `PAYMENTS_MODE=sandbox` e valide `/health`.
3. Vercel: raiz `frontend/`; defina `VITE_API_URL=https://<api>/api`, Google Client ID e chave pública do Mercado Pago; aplique a rewrite SPA existente.
4. Google OAuth: autorize as origens local e Vercel. Mercado Pago: use credenciais e comprador de teste; configure webhook Orders em `https://<api>/api/webhooks/mercadopago` e seu segredo.
5. Localmente, copie os `.env.example`, instale dependências em cada pasta e rode `npm run seed` no backend se precisar de quadras demonstrativas. Use contas e credenciais Sandbox separadas de produção.
6. Valide `cd backend; npm test`, `cd frontend; npm run build`, cadastro/login, reserva, pagamento de teste, check-in, encerramento e avaliação. Roteiro detalhado: [docs/TESTES_MANUAIS.md](docs/TESTES_MANUAIS.md).

## API principal
- `GET /health`; autenticação em `/api/auth`; quadras em `/api/venues`; partidas em `/api/matches`; perfil/notificações em `/api/users`.
- Pagamentos em `/api/payments`, webhook assinado em `/api/webhooks/mercadopago` e ranking em `/api/rankings`. As rotas privadas exigem JWT; consulte os routers para métodos e validações.
