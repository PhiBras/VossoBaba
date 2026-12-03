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
