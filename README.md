# Veltrix

Monorepo do aplicativo de monitoramento veicular Veltrix.

## Estrutura

- `apps/mobile`: Expo SDK 54 / React Native 0.81.
- `apps/backend`: API Node.js / Express para integração OBD2 e painel EJS legado.
- `supabase/migrations`: estrutura versionada do PostgreSQL, autenticação, RLS e políticas.

O aplicativo mobile usa Supabase diretamente para autenticação e persistência. O backend Express continua disponível para a integração local com hardware OBD2, mas não é necessário para cadastro, login, veículos ou histórico persistido.

## Instalação

```bash
npm install
```

## Supabase

### 1. Criar ou conectar um projeto

Crie um projeto em [Supabase](https://supabase.com/dashboard) e obtenha a URL e a chave **publishable** no diálogo **Connect**. Nunca use uma chave `service_role` ou `secret` no aplicativo.

### 2. Configurar o mobile

Copie `apps/mobile/.env.example` para `apps/mobile/.env` e preencha:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Arquivos `.env` são ignorados pelo Git.

### 3. Aplicar as migrations

Com a CLI oficial instalada e autenticada:

```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push
supabase migration list
```

A migration cria:

- `profiles`: dados adicionais e preferências do usuário autenticado;
- `vehicles`: veículos pertencentes ao usuário;
- `telemetry_readings`: leituras e histórico de telemetria;
- `diagnostic_events`: códigos DTC detectados e resolvidos.

Todas as tabelas públicas têm RLS. Usuários autenticados só podem acessar registros cujo `user_id` seja o próprio `auth.uid()`. O perfil é criado automaticamente após o cadastro em `auth.users`.

### 4. Verificar a conexão

Inicie o Expo limpando o cache para recarregar as variáveis:

```bash
cd apps/mobile
npx expo start -c
```

Cadastre um usuário, confirme o e-mail se essa opção estiver habilitada no Supabase e faça login. Depois cadastre um veículo. Feche e abra o aplicativo: a sessão e os dados devem permanecer disponíveis.

## Backend OBD2 opcional

Copie `.env.example` para `.env`, configure as variáveis necessárias e execute:

```bash
npm run backend
```

O backend usa a porta `3010` por padrão para não conflitar com outros serviços locais.

## Verificações

```bash
npm run check
```

Esse comando exporta o bundle web do Expo e verifica a sintaxe do backend.
