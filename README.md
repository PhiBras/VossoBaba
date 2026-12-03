# VossoBaba

Plataforma web para reservar quadras, organizar babas de futebol amador, dividir custos por Pix e reforçar a reputação dos jogadores.

## Estrutura atual

- `index(2).html`: protótipo visual estático, somente referência.
- `backend/`: API Express com configuração Supabase e base de segurança.
- `frontend/`: aplicação React + Vite.
- `backend/sql/`: schema PostgreSQL e políticas RLS/Storage.
- `docs/`: decisões e testes da implementação.

## Pré-requisitos

- Node.js 20+
- Projeto no Supabase
- Conta no Mercado Pago somente nas fases de pagamento

## Configuração inicial

1. No Supabase, abra SQL Editor.
2. Execute todo o conteúdo de `backend/sql/001_schema.sql`.
3. Execute todo o conteúdo de `backend/sql/002_storage_and_rls.sql`.
4. Em Project Settings → API, copie a Project URL e a chave `service_role`.
5. Copie `backend/.env.example` para `backend/.env` e preencha os valores reais.
6. Não faça commit de `.env` e nunca exponha a `service_role` no frontend.

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

API:

- `GET /health`
- `GET /api/test/supabase`
- `GET /api/test/auth-protected` com `Authorization: Bearer <JWT>`

## Fase 1 concluída

Nesta fase existem a estrutura do monorepo, o schema completo, RLS e buckets públicos, configuração do Express, utilidades, middlewares, validação e documentação inicial.

## Fase 2 — Autenticação

O backend oferece cadastro tradicional, login com e-mail/telefone, Google Identity Services, recuperação de senha e completar perfil.

### Configurar Google

1. Crie um OAuth 2.0 Client ID do tipo Web application no Google Cloud Console.
2. Adicione `http://localhost:5173` em Authorized JavaScript origins.
3. Em produção, adicione a URL HTTPS da Vercel.
4. Configure o mesmo Client ID em `GOOGLE_CLIENT_ID` no backend e `VITE_GOOGLE_CLIENT_ID` no frontend.

### Executar

```powershell
cd backend
npm.cmd run dev

cd ../frontend
npm.cmd install
npm.cmd run dev
```

## Fase 3 — Interface completa

A interface React utiliza mocks isolados atrás dos componentes da Fase 3. Todas as telas principais e modais estão disponíveis nas rotas `/reservar`, `/montar-time`, `/confianca`, `/meus-babas`, `/perfil`, `/anfitriao/cadastrar` e `/avaliar/:matchId`.

## Fase 4 — Parte 1: locais

Os endpoints públicos `GET /api/venues` e `GET /api/venues/:id` fornecem os locais ativos com fotos e horários; filtros aceitos: `q`, `floor_type`, `category` e `amenities`. Cadastro exige JWT e aceita `multipart/form-data` com `slots` em JSON e até seis fotos JPEG/PNG/WebP. `GET /api/venues/mine`, `PATCH` e `DELETE` são restritos ao dono.

Para inserir/sincronizar os cinco locais de demonstração de Salvador sem duplicá-los:

```powershell
cd backend
npm.cmd run seed
```
