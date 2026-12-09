# Decisões iniciais — VossoBaba

## Fonte visual

O arquivo `index(2).html` é a referência visual e funcional desta fase. Ele será migrado para React nas fases seguintes e não será implantado como aplicação final.

## Normalizações registradas

- Posições canônicas: `Meia-Atacante`, `Goleiro`, `Zagueiro / Fixo` e `Atacante / Pivô`. Os textos antigos "Meia", "Meio-Campo", "Zaga" e "Ataque" não serão persistidos.
- Horários reais usam `datetime-local`; valores monetários serão armazenados em centavos inteiros.
- As duas descrições duplicadas da aba Confiança serão renderizadas uma única vez na implementação React.
- Dados fictícios ficam restritos ao seed de demonstração.
- "VIP PRO" não será estático. A regra registrada é: pelo menos 20 jogos e assiduidade igual ou superior a 90%.
- Se houver um único goleiro no sorteio, ele ficará no Time Verde. O Time Preto receberá o melhor zagueiro disponível como goleiro de linha.
- A custódia acadêmica será um ledger interno sobre pagamentos do Mercado Pago Sandbox. Release real para terceiros exigiria modelo Marketplace/split e não está no escopo atual.
- Senhas tradicionais exigem mínimo de 8 caracteres, pelo menos uma letra e um número.
- A implementação usa `bcryptjs` no backend para manter compatibilidade com Windows/Render quando a execução nativa do `bcrypt` não está disponível.
- Google usa `google.accounts.id.initialize` e `renderButton`; o backend valida o credential com `OAuth2Client.verifyIdToken` e exige `email_verified`.
- As cores Tailwind usam RGB em variáveis CSS (`rgb(var(--c-*-rgb) / <alpha-value>)`) para permitir modificadores como `/95` e `/60` nos temas claro e escuro.
- Os cards de autenticação usam `bg-surface` sólido, conforme o protótipo, e não transparência.
- O seed usa UUIDs determinísticos próprios para as cinco quadras de demonstração e sincroniza horários/fotos; não sobrescreve locais de anfitriões com nomes iguais nem duplica linhas em execuções sequenciais.

## Mapeamento principal

| Área do protótipo | Rota React | Endpoints principais |
|---|---|---|
| Login e cadastro | `/entrar`, `/cadastro`, `/cadastro/identidade`, `/recuperar-senha` | `/api/auth/*` |
| Reservar | `/reservar` | `/api/venues`, `/api/matches/split-preview` |
| Montar time | `/montar-time` | `/api/matches`, `/api/matches/:id/join` |
| Confiança | `/confianca` | `/api/checkin/*`, `/api/matches/:id/my-qr` |
| Avaliar | `/avaliar/:matchId` | `/api/matches/:id/ratings`, `/api/matches/:id/strikes` |
| Meus babas | `/meus-babas` | `/api/matches/mine`, `/api/matches/:id/cash` |
| Perfil | `/perfil` | `/api/users/me`, `/api/users/me/*` |
| Anfitrião | `/anfitriao/cadastrar` | `/api/venues` |

## Segurança

- O backend é o único cliente do Supabase.
- RLS fica ativo em todas as tabelas; o backend usa a `service_role` sem armazenar essa chave no frontend.
- CPF deve ser armazenado apenas com 11 dígitos e mascarado em respostas públicas ou de perfil.
- Respostas de erro seguem `{ "error": { "code": "STRING", "message": "pt-BR" } }`.

## Fase 5A — convenções

- `attendance_score` permanece na escala de 0 a 5; 4,5 equivale a 90% para o selo VIP PRO.
- O organizador entra confirmado como `Meia-Atacante`, posição canônica padrão por não haver campo específico no cadastro da partida.
- `is_recurring` é persistido; a criação automática de partidas futuras não foi especificada nesta fase.
- Partidas novas aceitam início futuro de no máximo um ano, para evitar agendamentos inválidos ou acidentais.
- As modalidades compartilham uma lista nova de posições; posições antigas permanecem aceitas para compatibilidade dos perfis e partidas já existentes.

## Fase 5B — pagamentos e presença

- Pix é criado pela API Orders do Mercado Pago; `PAYMENTS_MODE=sandbox` usa o pagador de teste `APRO`, e produção usa o nome real.
- `SANDBOX_TOOLS` e `VITE_SANDBOX_TOOLS` habilitam confirmação manual apenas para testes Sandbox; não existe pagamento Pix local simulado.
- Webhooks são deduplicados pela chave única do provedor; hold, reembolso e liberação também evitam lançamentos repetidos.
- Três furos em 30 dias geram bloqueio de sete dias; cada furo reduz um ponto da assiduidade, sem ficar abaixo de zero.
- Quando o Sandbox não processar reembolsos, o ledger local registra o valor sem afirmar liquidação financeira externa.

## Fase 6 — sorteio e reputação

- O sorteio usa seed reproduzível, alterna jogadores por posição e mantém a diferença de tamanho dos times em no máximo um.
- Para um único goleiro, ele fica no Verde e o melhor zagueiro disponível ocupa a função de goleiro de linha no Preto.
- Fair Play usa a média incremental arredondada a duas casas; avaliações e destaques ficam limitados a participantes presentes.
- Como usuários não possuem cidade no schema atual, o ranking "local" representa o ranking da aplicação, sem expor dados sensíveis.

## Ajustes responsivos
- Cabeçalho compacto em 1024–1279 px; navegação ampliada em 1280 px ou mais e layout 2xl a partir de 1536 px.
- Modais limitados a 90dvh; controles e ações adaptados para telas móveis a partir de 360 px.
