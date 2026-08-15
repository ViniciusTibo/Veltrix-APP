# Política de segurança

Este repositório é um projeto acadêmico. O código pode ser publicado, mas uma implantação na internet exige TLS, banco isolado e a configuração de produção descrita abaixo.

## Segredos

Nunca envie arquivos `.env`, chaves, certificados ou credenciais. Use `.env.example` apenas como modelo e configure valores reais fora do Git.

## Relato de vulnerabilidades

Não abra uma issue pública com detalhes exploráveis. Relate o problema de forma privada ao mantenedor.

## Implantação

- Use HTTPS em produção.
- Use uma conta MySQL exclusiva, sem privilégios administrativos.
- Restrinja `CORS_ORIGINS` aos clientes autorizados.
- Defina `NODE_ENV=production`, `DB_PASSWORD` e uma `JWT_SECRET` aleatória com no mínimo 32 caracteres.
- Em produção, o painel EJS legado é desativado; somente a API autenticada fica disponível.
- Migre usuários, hashes de senha e veículos dos arrays em memória para um banco persistente antes de uso real.
- O histórico e os DTCs representam uma única instância de adaptador. Não use este backend como serviço multiusuário sem adicionar isolamento por proprietário no esquema do banco.
- Use um gerenciador de segredos e faça rotação imediata de qualquer credencial que tenha sido exposta.

## Dependências conhecidas

O backend passa no `npm audit` sem vulnerabilidades conhecidas. O SDK Expo 54 traz alertas transitivos no Metro/PostCSS e ferramentas de build; a correção indicada pelo npm exige migração para o Expo 57, incompatível com a versão obrigatória deste TCC. Não processe CSS ou imagens não confiáveis no pipeline de build e planeje a atualização do SDK antes de uma distribuição de produção.
