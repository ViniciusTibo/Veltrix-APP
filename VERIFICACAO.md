# Verificação da atualização — 17/09/2026

## Backend migrado para Supabase — verificação mais recente

- `.env` da raiz preenchido com o mesmo projeto/chave pública de `apps/mobile/.env`.
- Sem variáveis MySQL ou JWT_SECRET local. Cliente Supabase por requisição, com token validado por Auth e acesso sujeito a RLS.
- Login, cadastro, perfil, veículos, gravação de leituras e histórico da API usam Supabase; rotas EJS e módulos OBD2 preservados.
- `npm test`: **19/19 testes aprovados** (incluindo oito testes HTTP novos).
- `npm run check --workspace apps/backend`: **30 arquivos JavaScript aprovados**.
- `npm run backend:check`: configuração e conectividade com Supabase Auth aprovadas.
- `npm run check:dependencies`: dependências Expo compatíveis.
- `npm ls --depth=0`: árvore de dependências válida.
- Instalação final: **zero vulnerabilidades** reportadas pelo npm.
- Backend iniciado na porta 3010: health e página inicial HTTP 200; histórico sem token e veículo com token inválido HTTP 401. O token inválido foi verificado pelo Supabase real.
- Os testes HTTP de cadastro/login e CRUD usam um cliente simulado. Não foi criada conta real, enviado e-mail ou escrito dado de usuário para esses testes.
- Backup das alterações: `.codex-backup/backend-supabase`. Guia: [apps/backend/README.md](./apps/backend/README.md).

## Resultado da atualização anterior do SDK

- Expo atualizado para **57.0.23**; React Native 0.86.3 e React 19.2.3 mantidos conforme a matriz do SDK.
- Dependências do mobile e backend atualizadas; package-lock.json sincronizado.
- `npm run check:dependencies`: aprovado.
- `npm run doctor`: **21/21 verificações aprovadas**.
- `npm test`: **11 testes aprovados**. Testes do backend repetidos após a correção final do uuid: 4/4 aprovados.
- `npm run check`: bundles Android, iOS e web exportados; **29 arquivos JavaScript** do backend verificados.
- `npm audit`: **0 vulnerabilidades**.
- `npm ls --depth=0`: árvore de dependências válida.
- Backend iniciado temporariamente em uma porta livre: 9 páginas/recursos HTTP responderam 200; login legado, proteção da API (401 sem token) e monitoramento OBD2 simulado aprovados; processo encerrado ao terminar.
- Os 21 arquivos originais alterados presentes no backup continuam no projeto; nenhuma função exportada desses arquivos foi removida. Não houve remoção de pastas do código.

## Correções

Sessão Supabase com armazenamento persistente, controle de renovação nativa, limpeza de listeners e proteção contra resultados de autenticação desatualizados; recuperação de senha e retorno por deep link; remoção de consultas repetidas na garagem; ativação transacional de veículo; backfill de perfis; validação de leituras; separação entre dados simulados e reais; histórico em ordem cronológica; compatibilidade dos templates EJS.

O override `xcode → uuid ^11.1.1` corrige um alerta transitivo mantendo CommonJS e a função v4 utilizada pelo Xcode. A geração de identificadores foi testada. `qs` foi atualizado para 6.16.0.

A primeira exportação excedeu a memória de um worker do Metro. O comando de verificação usa `--max-workers 2`; a exportação das três plataformas passou após esse ajuste.

## Supabase hospedado: conectado

Projeto: **Veltrix TCC**, referência `ancgxojpwphutefpipho`, região São Paulo (`sa-east-1`).
URL: https://ancgxojpwphutefpipho.supabase.co
Painel: https://supabase.com/dashboard/project/ancgxojpwphutefpipho

- `apps/mobile/.env` configurado com URL e chave **publishable**, protegido pelo .gitignore.
- Migrations aplicadas e nomes locais alinhados às versões remotas:
  - `20260917184108_initial_veltrix_schema.sql`
  - `20260917184128_atomic_vehicle_and_profiles.sql`
- As quatro tabelas têm RLS habilitado e 14 políticas no total; authenticated possui os acessos necessários e anon não possui SELECT.
- Teste no PostgreSQL remoto: trigger de perfil, cadastro transacional de veículo, rollback em falha, gravação de telemetria/DTC, preferências e isolamento entre contas aprovados.
- O teste usou uma transação com ROLLBACK; nenhum usuário/registro temporário permaneceu e nenhum e-mail foi enviado. SQL reproduzível em `supabase/tests/remote-verification.sql`.
- API Auth respondeu HTTP 200; provedor Email e cadastro habilitados; confirmação de e-mail obrigatória.
- As quatro tabelas retornaram HTTP 401/código 42501 nas consultas REST sem login, como esperado.
- Security Advisor: nenhum alerta.
- Performance Advisor: somente seis avisos informativos de índices ainda sem uso no banco recém-criado. Os índices foram preservados para as consultas do app. [Referência do aviso](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).
- `npm test` repetido após o alinhamento das migrations: 11/11 aprovados.

### Configuração de Auth a conferir no painel

As ferramentas disponibilizadas pelo plugin não permitem consultar/alterar Site URL, lista de redirects ou SMTP. Não há credencial de Management API configurada neste ambiente.

Em [Authentication → URL Configuration](https://supabase.com/dashboard/project/ancgxojpwphutefpipho/auth/url-configuration), configure Site URL para a origem web utilizada e autorize:
- `veltrix://auth/callback` (build nativo);
- `http://localhost:8081` (web local);
- a URL exata `exp://SEU_IP:8081/--/auth/callback` da sessão Expo Go, se utilizada.

Não foi realizado cadastro/login real nem entrega de e-mails: esses fluxos precisam ser validados com uma conta do usuário e as URLs autorizadas. `npm run supabase:check` confirma conectividade/Auth e retorna código 2 sem credenciais de uma conta de teste para o teste autenticado via REST.

As cópias das migrations com os nomes originais estão em `.codex-backup/before-supabase-link`.

## Limites

Não foi gerado APK/IPA nem executado teste em dispositivo físico. Os bundles exportados são verificações de compilação JavaScript/Hermes.
A conexão OBD2 original permanece simulada; adaptador físico não foi testado. MySQL foi removido da configuração do backend.

Backup: `.codex-backup/before-sdk57`.
