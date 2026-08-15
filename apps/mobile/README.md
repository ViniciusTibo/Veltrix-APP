# Veltrix - Monitoramento Veicular OBD2

App mobile para monitoramento veicular com scanner OBD2. Projeto de TCC em Desenvolvimento de Sistemas.

## Tecnologias

- React Native + Expo SDK 55
- JavaScript (sem TypeScript)
- React Navigation v6 (Stack + Bottom Tabs)
- expo-linear-gradient
- Context API

## Instalação

```bash
# Instalar dependências
npm install

# Iniciar o Expo
npx expo start
```

## Configuração da API

Edite o arquivo `src/services/api.js` e altere a URL base:

```js
const API_URL = 'http://SEU_IP:3000';
```

Substitua `SEU_IP` pelo endereço IP do servidor backend.

## Rotas da API

| Método | Rota                  | Descrição                    |
|--------|-----------------------|------------------------------|
| GET    | /meucarro             | Dados do veículo do usuário  |
| POST   | /meucarro/add         | Adicionar veículo            |
| GET    | /usuario              | Listar usuários              |
| POST   | /usuario/add          | Cadastrar usuário            |
| POST   | /rastreamento         | Enviar dados de rastreamento |
| GET    | /historico            | Histórico de eventos         |
| GET    | /monitoramento/dtc    | Códigos de falha OBD2        |
| DELETE | /monitoramento/dtc    | Limpar códigos de falha      |

## Estrutura

```
src/
  theme/          Cores, espaçamentos, tipografia
  context/        Estado global (AppContext)
  services/       API, simulação OBD2, DTC
  components/     BotaoPrimario, CardMini, Badge, TelaCarregando
  navigation/     Stack Auth + Bottom Tabs
  screens/        Login, Cadastro, Home, Monitoramento,
                  Diagnostico, Historico, Veiculos, Perfil
```

## Telas

1. **Login** - Autenticação com fallback
2. **Cadastro** - Registro de novo usuário
3. **Home** - Dashboard com sensores e acesso rápido
4. **Monitoramento** - Dados OBD2 ao vivo com gráficos
5. **Diagnóstico** - Códigos DTC com descrições em português
6. **Histórico** - Timeline de eventos do veículo
7. **Veículos** - Gerenciar veículos cadastrados
8. **Perfil** - Dados do usuário e configurações
