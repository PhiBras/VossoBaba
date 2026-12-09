# Testes manuais — Fase 1

## Pré-requisitos

1. Node.js 20 ou superior.
2. Projeto no Supabase com os dois scripts SQL executados.
3. Variáveis reais configuradas em `backend/.env`.

## Subir a API

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

## Validar

```powershell
curl.exe http://localhost:3333/health
curl.exe http://localhost:3333/api/test/supabase
```

O health deve retornar `{"status":"ok"}`. O teste do Supabase deve retornar `status=ok` e a quantidade de locais cadastrados.

## Validar erro

```powershell
curl.exe -i -X POST http://localhost:3333/api/test/validation -H "Content-Type: application/json" -d "{}"
```

A resposta deve usar o formato padrão de erro com `VALIDATION_ERROR`.

## Testes da Fase 2

1. Cadastro tradicional: acesse `http://localhost:5173/cadastro`, complete as duas etapas e envie uma foto opcional.
2. Login: acesse `/entrar` e use o e-mail ou telefone com senha.
3. Visitante: use "Continuar como visitante" e confirme que a página entra em modo navegação.
4. Google: configure o Client ID e confirme novo login → `/completar-perfil` e login existente → `/reservar`.
5. Recuperação: solicite um link em `/recuperar-senha`; sem SMTP, o link aparece no console do backend.
6. CPF e duplicidades: teste CPF inválido, CPF/e-mail/telefone já usados e verifique os códigos de erro.

## Testes da Fase 3

1. Abrir `/entrar`, `/cadastro`, `/cadastro/identidade`, `/recuperar-senha` e confirmar card sólido em ambos os temas.
2. Alternar tema claro/escuro e confirmar fundos, textos auxiliares e overlays com contraste legível.
3. Navegar por `/reservar`, `/montar-time`, `/confianca`, `/meus-babas`, `/perfil` e `/anfitriao/cadastrar`.
4. Testar em largura de 375px o menu móvel e os cards em uma coluna.
5. Abrir detalhes de quadra, divisão Pix, posição, criar baba, caixa, sorteio e termos.
6. Fechar modais pelo botão X, fundo externo e tecla Escape.

## Testes da Fase 4 — Parte 1 (locais)

1. Com `backend/.env` apontando para o projeto Supabase configurado, execute `cd backend; npm.cmd run seed` duas vezes e confira que continuam existindo cinco locais de demonstração com horários e fotos, sem linhas duplicadas.
2. Inicie o backend e consulte `GET http://localhost:3333/api/venues`.
3. Teste filtros como `GET /api/venues?q=City&floor_type=sintético&category=pago&amenities=iluminacao`.
4. Consulte um ID retornado em `GET /api/venues/:id` e confirme `photos` e `slots`.
5. Na tela `/reservar`, teste busca, piso, categoria, comodidades, contador, limpar filtros e galeria do detalhe.
6. Visite `/anfitriao/cadastrar` sem login; publicar deve abrir a solicitação de autenticação. Com login, envie um local com horários e até seis imagens.
7. Com JWT de dois usuários, confirme que só o dono consegue atualizar, listar em `/api/venues/mine` ou excluir seu local.

Os testes de validação do schema podem ser executados sem gravar dados no Supabase: `cd backend; npm.cmd test`.

## Testes da Fase 5A — partidas e perfil

1. `cd backend; npm.cmd test` valida rateio, sobra do arredondamento e os limites de reembolso.
2. Com Supabase configurado, teste publicar partida, entrar/sair, fila de espera, cancelamento e notificações usando dois usuários.
3. Na interface, valide lista/criação/inscrição, partidas pessoais, divisão de custo, edição de perfil, avatar e solicitação de exclusão.

## Correções da Fase 5A

1. `cd backend; npm.cmd test` cobre sair de uma inscrição pendente e removê-la de `/matches/mine`.
2. Crie babas em cada modalidade e valide vagas, horários, rateio, privacidade, código de convite e aceite das regras.

## Fase 5B — Pix Sandbox, custódia e check-in

1. Configure credenciais e pagador de teste do Mercado Pago, `PAYMENTS_MODE=sandbox` e `SANDBOX_TOOLS=true` no backend; use `VITE_SANDBOX_TOOLS=true` no frontend apenas durante o teste. O pagamento Pix Sandbox pela API Orders exige pagador de teste e envia `first_name=APRO`. Não use credenciais ou contas de produção.
2. Crie compradores de teste no painel Mercado Pago Developers, entre em uma vaga, copie e valide o QR/código Pix. O polling consulta a Order a cada 5 segundos; sem webhook, habilite `SANDBOX_TOOLS` para usar **Ferramenta de teste: confirmar pagamento**.
3. Para receber webhooks localmente, rode `ngrok http 3333`, configure `API_PUBLIC_URL=https://<host-ngrok>` no backend e registre `https://<host-ngrok>/api/webhooks/mercadopago` como URL de notificações de Orders no painel Mercado Pago. Configure `MP_WEBHOOK_SECRET` com a chave de assinatura do painel.
4. No horário do jogo, valide o QR de 200px ou token do jogador em **Confiança** ou **Meus babas**; o organizador também pode abrir **Ler QR com a câmera** ou marcar presença manualmente. Após a partida, finalize e confira custódia, caixa e furos.
5. `cd backend; npm.cmd test` valida rateio, reembolso, mapeamento de status Orders, vagas, idempotência do webhook e bloqueio por furos.

## Fase 6 — sorteio e reputação

1. Com uma partida confirmada e jogadores presentes, abra **Sortear times**; valide posições, goleiro único/linha e re-sorteio reproduzível pela mesma seed via API.
2. Após o jogo, avalie jogadores presentes, local e destaques; confirme que não é possível autoavaliar nem enviar ratings duplicados.
3. Como organizador, registre um furo para um inscrito ausente; valide histórico, redução da assiduidade e bloqueio ao terceiro furo em 30 dias.
4. Confira badges e partidas recentes em **Perfil**/**Confiança**, e o top 10 de engajamento em **Montar time**.
5. `cd backend; npm.cmd test` valida o balanceamento do sorteio e o cálculo incremental da média Fair Play.

## Pré-deploy — demonstração completa

1. Confirme variáveis de backend/frontend conforme os exemplos, domínio Vercel em `FRONTEND_URL`, URLs públicas corretas e `PAYMENTS_MODE=sandbox`; nunca copie chaves reais para o frontend.
2. Execute o seed de quadras demonstrativas quando necessário e valide que fotos, slots e locais aparecem em `/reservar`; não use dados pessoais reais nas contas de teste.
3. Crie organizador e jogador de teste. Publique partida futura, entre com o jogador, valide rateio, pagamento de teste, status, fila, QR/check-in e notificações; confirme cancelamento/finalização conforme os prazos e regras.
4. Conclua avaliação e confira Perfil, Confiança e ranking. Teste refresh de sessão expirada, rotas inexistentes (404), erros de API e imagens indisponíveis.
5. Valide interface em 360, 768, 1024, 1280, 1440, 1920 e 3440 px; confirme sem rolagem horizontal e modais utilizáveis em celular.
6. Antes de publicar, rode uma vez `cd backend; npm.cmd test`, `cd backend; npm.cmd audit --omit=dev` e `cd frontend; npm.cmd run build`; revise `git status` para não incluir `.env`, artefatos ou credenciais.
