# Veltrix

Monorepo do aplicativo de monitoramento veicular Veltrix.

## Estrutura

- `apps/mobile`: Expo SDK 54 / React Native 0.81
- `apps/backend`: API Node.js / Express e painel EJS legado

## Instalação

```bash
npm install
```

Antes de iniciar no celular, configure `EXPO_PUBLIC_API_URL` no `.env` com o endereço local da API.

```bash
npm run backend
npm run mobile
```

Copie `.env.example` para `.env` e configure as credenciais MySQL, uma `JWT_SECRET` aleatória com pelo menos 32 caracteres e as origens CORS permitidas. Nenhum segredo deve ser versionado.

> Segurança: a API usa JWT e senhas com hash, mas os usuários e veículos ainda são armazenados em memória e reiniciam com o servidor. Para implantação pública, migre esses dados para o banco, use HTTPS e siga `SECURITY.md`.
