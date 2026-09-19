# Veltrix

Monorepo do aplicativo de monitoramento veicular Veltrix.

## Estrutura e versões

- `apps/mobile`: Expo SDK **57**, React Native **0.86.3**, React **19.2.3**, React Navigation 7.
- `apps/backend`: API Node.js / Express e painel EJS legado; módulos OBD2 preservados e persistência no Supabase.
- `supabase/migrations`: PostgreSQL, perfis, veículos, telemetria, diagnósticos e isolamento por usuário (RLS).
- `tests`: testes de regressão do backend, serviços mobile e banco em PostgreSQL em memória.
- `scripts`: verificações do backend e da conexão Supabase.

Use Node **22.19 ou superior na linha 22**, ou Node **24.3+**. A versão testada está em `.nvmrc`.
As versões de React e módulos nativos seguem a matriz do SDK 57; versões mais novas no npm podem exigir outro SDK.

## Instalação e execução

Na raiz:

```bash
npm ci
npm run mobile
```

Para web: `npm run web --workspace apps/mobile`. Para Android/iOS, use Expo Go compatível com SDK 57 ou um development build.

## Supabase

Este workspace está conectado ao projeto **Veltrix TCC** (`ancgxojpwphutefpipho`), com URL/chave pública em `apps/mobile/.env` e as duas migrations já aplicadas. Consulte [VERIFICACAO.md](./VERIFICACAO.md) para os testes remotos e a configuração de URLs de retorno no painel Auth. As instruções abaixo servem também para reinstalar ou conectar outra máquina.

O mobile acessa o Supabase diretamente. Instalar/conectar o plugin do Supabase não preenche as variáveis nem cria automaticamente o banco.

### 1. Configurar o aplicativo

Copie `apps/mobile/.env.example` para `apps/mobile/.env` e preencha os valores do diálogo **Connect** do seu projeto:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
EXPO_PUBLIC_AUTH_REDIRECT_URL=
```

Use somente a chave publishable ou anon; nunca uma chave secret/service_role. O arquivo `.env` é ignorado pelo Git. As variáveis `EXPO_PUBLIC_*` ficam visíveis no aplicativo compilado.

Sem essas variáveis o app abre a tela de login e informa a configuração ausente, sem tentar conectar a um projeto fictício.

### 2. Aplicar as migrations

Com a CLI oficial do Supabase instalada:

```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push
supabase migration list
```

A primeira migration cria as tabelas, índices, trigger de perfil e políticas RLS. A segunda preenche perfis de contas antigas e adiciona `add_active_vehicle`, que cadastra e ativa o veículo em uma única transação. Se o cadastro falhar, o veículo anterior continua ativo.

Para projeto existente, confira o histórico remoto antes de aplicar. Se a primeira migration já foi aplicada e registrada, somente a nova ficará pendente. Não execute reset no banco remoto.

### 3. Configurar Auth e e-mail

No painel **Authentication → URL Configuration**:

- Configure **Site URL** com a URL web publicada (em desenvolvimento: `http://localhost:8081`).
- Autorize `veltrix://auth/callback` para builds nativos.
- Autorize a URL web usada pelo aplicativo.
- No Expo Go, autorize a URL completa `exp://SEU_IP:8081/--/auth/callback` correspondente à sessão do Expo. Ela muda conforme a rede.

O app calcula o retorno com `expo-linking`. Use `EXPO_PUBLIC_AUTH_REDIRECT_URL` somente para substituir esse valor e autorize exatamente a mesma URL no painel.

Habilite o provedor Email, confirmação de e-mail e senha mínima de 8 caracteres. Mantenha o link `{{ .ConfirmationURL }}` nos templates de confirmação e recuperação. Configure SMTP próprio para enviar e-mails a usuários fora das restrições do serviço padrão. O arquivo `supabase/config.toml` configura o ambiente local; ele não altera automaticamente as configurações do projeto hospedado.

O app inclui cadastro, login, persistência de sessão, renovação ao voltar ao primeiro plano, logout, recuperação por e-mail e tela de nova senha.

### 4. Verificar o ambiente remoto

```bash
npm run supabase:check
```

Sem URL/chave, o comando falha explicando o que falta. Com URL/chave, verifica o serviço Auth. Para verificar também o acesso autenticado às quatro tabelas, defina `SUPABASE_TEST_EMAIL` e `SUPABASE_TEST_PASSWORD` no terminal usando uma conta de teste existente. O script não cria contas nem grava registros e encerra apenas sua própria sessão de teste. Sem a conta de teste, retorna código 2 indicando verificação parcial.

Depois de alterar `.env`, reinicie:

```bash
npm run start --workspace apps/mobile -- --clear
```

### Desenvolvimento local do banco

Com Docker e Supabase CLI:

```bash
supabase start
supabase db push --local
supabase status
```

Copie a URL e chave públicas locais para o ambiente mobile. Em dispositivo físico, substitua localhost pelo IP da máquina. Consulte os e-mails locais em `http://localhost:54324`.

## Funcionalidades preservadas

Login/cadastro, painel, garagem (cadastro/edição/exclusão), monitoramento, histórico, diagnósticos, perfil, tema claro/escuro, modo demonstração, serviços de gravação de leituras/DTC e backend legado.

No modo real, o monitoramento busca a última leitura do veículo ativo. Na ausência de leituras, não mostra dados simulados como reais. A simulação continua disponível pelo perfil.

O transporte em `apps/backend/core/obd/connection.js` é demonstrativo e retorna respostas fixas. Para telemetria física, ainda é necessário integrar um adaptador real e enviar as leituras autenticadas pelos serviços `postRastreamento`/`salvarDTC`; a atualização de dependências não transforma a simulação em comunicação Bluetooth real.

## Backend opcional

O `.env` da raiz já está configurado para usar o mesmo projeto **Veltrix TCC** do mobile. Não é necessário MySQL, senha de banco ou JWT_SECRET local.

```bash
npm run backend:check
npm run backend
```

Porta: **3010**. As APIs de cadastro/login usam Supabase Auth; as rotas protegidas recebem o access token do Supabase. Contas, veículos e histórico persistidos são compartilhados com o app.

As páginas EJS continuam como demonstração local em memória; o módulo OBD2 permanece simulado. Consulte [apps/backend/README.md](./apps/backend/README.md) para variáveis e rotas.

## Verificações

```bash
npm run check:dependencies
npm run doctor
npm test
npm run check
npm audit
```

- Dependências: matriz oficial do Expo SDK 57.
- Doctor: configuração e compatibilidade Expo.
- Testes: serviços mobile, callbacks de autenticação, templates EJS, parser OBD2, migrations, RLS entre contas e rollback de veículo.
- Check: bundles **Android, iOS e web**, além da sintaxe de todos os arquivos JavaScript do backend.
- Audit: dependências diretas e transitivas.

Os testes SQL usam PostgreSQL em memória com uma representação mínima do schema Auth; não substituem o teste no projeto Supabase hospedado. Exportar bundles não substitui compilar e executar o app em dispositivos Android/iOS.

As pastas originais foram mantidas. Os arquivos alterados têm cópia em `.codex-backup/before-sdk57`.

Referências: [atualização Expo](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/), [SDK 57](https://expo.dev/changelog/sdk-57), [Supabase com React Native](https://supabase.com/docs/guides/auth/quickstarts/react-native), [links de autenticação](https://supabase.com/docs/guides/auth/native-mobile-deep-linking).

Resultado desta atualização: [VERIFICACAO.md](./VERIFICACAO.md).
