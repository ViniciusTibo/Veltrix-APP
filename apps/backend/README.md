# Backend Veltrix — Supabase

O backend usa o mesmo Supabase do mobile para contas, perfis, veículos e histórico. Não é necessário instalar MySQL ou definir JWT_SECRET.

## Ambiente

O arquivo `.env` fica na **raiz do monorepo**, pois o backend o carrega por caminho absoluto. Neste workspace ele já aponta para o projeto **Veltrix TCC**.

| Variável | Uso |
| --- | --- |
| NODE_ENV | development localmente; production para implantação |
| PORT | Porta HTTP, configurada como 3010 |
| SUPABASE_URL | URL do mesmo projeto do mobile |
| SUPABASE_PUBLISHABLE_KEY | Chave pública publishable do projeto |
| SUPABASE_AUTH_REDIRECT_URL | Opcional; retorno autorizado no Auth para cadastro via API |
| CORS_ORIGINS | Origens web permitidas, separadas por vírgula |

A URL de retorno vazia usa o padrão configurado no painel Supabase Auth. Confirme as URLs e o envio de e-mail no painel para validar cadastro e recuperação em seu ambiente.

## Comandos na raiz

```bash
npm run backend:check
npm run backend
```

A verificação testa a configuração e a conectividade com o Auth. O backend fica em `http://localhost:3010`. Verifique o processo em `GET /api/health`.

## Autenticação

As rotas protegidas recebem `Authorization: Bearer <access_token do Supabase>`. O token já obtido no app pode ser utilizado. O backend valida o usuário no Supabase Auth e cria um cliente exclusivo por requisição, com o token do usuário, para manter RLS. Não utiliza chave secret/service_role nem emite JWT próprio.

| Rota | Comportamento |
| --- | --- |
| POST /api/usuario/add | Cadastro Supabase com nome, email e senha; informa needsEmailConfirmation |
| POST /api/usuario/login | Login Supabase com email e senha; retorna user, token e refreshToken |
| GET /api/usuario | Perfil do usuário autenticado |
| GET /api/meucarro | Veículo ativo do usuário |
| POST /api/meucarro/add | Cria e ativa veículo pela RPC transacional existente |
| POST /rastreamento ou /api/rastreamento | Grava na tabela telemetry_readings |
| GET /historico ou /api/historico | Até 200 leituras do usuário, mais recentes primeiro |
| GET /api/monitoramento | Leitura do módulo OBD2 existente |
| GET ou DELETE /api/dtc | Consulta/limpeza do módulo OBD2 existente |

Telemetria usa o **UUID** do veículo Supabase no campo `veiculo_id` ou `vehicle_id`. Campos disponíveis: rpm, temperatura, combustivel, bateria, velocidade, latitude, longitude e ignicao. O proprietário é obtido da sessão validada; um user_id enviado no corpo não altera essa identidade. A leitura gravada aparece no histórico do mobile.

O mobile continua acessando o Supabase diretamente. Nenhuma mudança de URL é necessária em `apps/mobile/src/services/api.js`.

## Compatibilidade

As páginas EJS e seus formulários demonstrativos foram preservados em desenvolvimento, com os dados de exemplo em memória. Eles não cadastram contas reais; use o app ou as rotas autenticadas da API para persistência. Em produção essas páginas ficam desabilitadas.

Os módulos OBD2 continuam simulados, como antes. Não foi implementado transporte Bluetooth físico nesta configuração.

## Testes

```bash
npm run test --workspace apps/backend
npm run check --workspace apps/backend
npm test
```

Os testes HTTP usam um cliente Supabase simulado para verificar o comportamento das rotas sem criar usuários nem enviar e-mails. Os testes SQL existentes validam as migrations e RLS. A conexão real é verificada separadamente por `backend:check`.
