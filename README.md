# VossoBaba

Aplicação para reservar quadras, organizar partidas de futebol amador, dividir custos via Pix e acompanhar presença e reputação.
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
- Backend: `backend/.env.example` — `NODE_ENV`, `PORT`, `FRONTEND_URL`, `APP_PUBLIC_URL`, `API_PUBLIC_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_AVATARS_BUCKET`, `SUPABASE_VENUES_BUCKET`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `GOOGLE_CLIENT_ID`, `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`, `MP_WEBHOOK_SECRET`, `MP_TEST_PAYER_EMAIL`, `PAYMENTS_MODE`, `DEMO_MODE`, `SANDBOX_TOOLS`, `CONFIRM_THRESHOLD_PCT`, `CONFIRM_DEADLINE_HOURS`, `CHECKIN_OPENS_MINUTES_BEFORE`, `CHECKIN_CLOSES_MINUTES_BEFORE`, `PIX_EXPIRATION_MINUTES`, `WAITLIST_PAYMENT_MINUTES`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`.
- Frontend: `frontend/.env.example` — `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_MP_PUBLIC_KEY`, `VITE_SANDBOX_TOOLS`.

## Deploy em 5 passos
1. Supabase: execute os SQLs de `backend/sql/` e mantenha a chave service role apenas no backend.
2. Render: conecte o repositório, use `backend/render.yaml`, configure as variáveis do backend e confirme `/health`.
3. Vercel: defina `frontend/` como raiz, configure as variáveis do frontend e faça o deploy.
4. Google OAuth: cadastre a origem local e a origem Vercel no cliente Web; configure o mesmo Client ID nos dois serviços.
5. Mercado Pago: configure o webhook de Orders para `API_PUBLIC_URL/api/webhooks/mercadopago` e preencha `MP_WEBHOOK_SECRET`.

## Checklist de demonstração
1. Criar uma conta e entrar.
2. Completar perfil e enviar avatar.
3. Consultar quadras, fotos e horários.
4. Criar uma partida e conferir rateio e posições.
5. Entrar na partida e concluir o pagamento Sandbox.
6. Validar QR e check-in do jogador pelo organizador.
7. Finalizar a partida, avaliar jogadores/local e conferir reputação.
8. Conferir ranking local em desktop e celular.
