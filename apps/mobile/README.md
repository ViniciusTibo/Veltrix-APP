# Veltrix mobile

Expo SDK 57, React Native 0.86.3, React 19.2.3 e React Navigation 7.

Instale as dependências na raiz do monorepo com `npm ci`. Configure `.env` a partir de `.env.example` e siga o [guia Supabase na raiz](../../README.md).

Na raiz:

```bash
npm run mobile
npm run web --workspace apps/mobile
npm run check:dependencies
npm run doctor
npm test
npm run check
```

Telas: Login, Cadastro, Recuperar senha/Nova senha, Home, Monitoramento, Diagnóstico, Histórico, Veículos e Perfil.

O mobile usa `src/services/api.js` para acessar o Supabase. O backend Express continua na pasta `../backend` e não é necessário para esses fluxos. Não há uma URL de backend para editar no serviço mobile.

A simulação é controlada pelo modo demonstração no perfil. As rotinas originais OBD2, os componentes, os temas e as pastas foram preservados.
