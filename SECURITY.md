# Política de segurança

## Credenciais e autenticação

Os arquivos `.env` ficam fora do Git. O backend usa `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`; o mobile usa as variáveis `EXPO_PUBLIC_*` correspondentes. Chaves públicas não substituem autenticação nem RLS.

O backend valida o access token com Supabase Auth e cria um cliente por requisição usando esse token. Não compartilha sessões entre contas. Nunca troque a chave pública por secret/service_role: isso altera o modelo de autorização. O cliente do backend rejeita chaves privilegiadas.

Não são utilizados MySQL, hashes locais ou JWT_SECRET próprio. As contas e os dados persistidos da API pertencem ao mesmo projeto Supabase do aplicativo.

## Implantação

- Use HTTPS e restrinja `CORS_ORIGINS` às origens esperadas.
- Use `NODE_ENV=production` para desabilitar as páginas EJS demonstrativas.
- Mantenha as migrations, grants e políticas RLS aplicadas às tabelas.
- Configure as URLs de retorno e o provedor de e-mail no Supabase Auth.
- Os módulos OBD2 existentes simulam um adaptador. Um transporte físico futuro deve verificar o vínculo entre dispositivo, veículo e usuário antes de permitir comandos.

## Relato de vulnerabilidades

Relate problemas de forma privada ao mantenedor, sem publicar credenciais ou detalhes exploráveis em issues.

## Dependências

A atualização mantém Expo SDK 57.0.23 e Supabase JS 2.116.0. A instalação após a migração do backend reportou zero vulnerabilidades conhecidas. O override de uuid fica limitado à dependência xcode e possui teste de compatibilidade.

Consulte [VERIFICACAO.md](./VERIFICACAO.md) para resultados e limites dos testes.
