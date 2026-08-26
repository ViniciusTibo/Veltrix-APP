console.log("Arquivo iniciou");
const express = require('express');
const path = require('path');
const cors = require('cors');
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && (!process.env.DB_PASSWORD || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) throw new Error('DB_PASSWORD e uma JWT_SECRET com pelo menos 32 caracteres são obrigatórias em produção.');
const jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex');
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET temporária em uso; sessões serão perdidas ao reiniciar.');

const dtcRoutes = require('./routes/dtc.routes');
const monitoramentoRoutes = require('./routes/monitoramento.js');
const historicoRoutes = require('./routes/historico.js');

// ======================================================
// MIDDLEWARES GLOBAIS
// Precisam vir ANTES de qualquer rota, senão req.body chega
// vazio nas rotas registradas antes deles e o front (Expo,
// rodando em outra origem/porta) é bloqueado por CORS.
// ======================================================
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:8081,http://localhost:19006').split(',').map(v => v.trim()).filter(Boolean);
app.disable('x-powered-by');
app.use(helmet(isProduction ? {} : { contentSecurityPolicy: false }));
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origem não permitida')); }, methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '32kb' }));
const apiLimiter = rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false });
const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false });
app.use(['/api', '/rastreamento', '/historico'], apiLimiter);
function authenticate(req, res, next) { const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null; if (!token) return res.status(401).json({ erro: 'Autenticação necessária.' }); try { req.auth = jwt.verify(token, jwtSecret, { issuer: 'veltrix-api', audience: 'veltrix-mobile', algorithms: ['HS256'] }); return next(); } catch { return res.status(401).json({ erro: 'Sessão inválida ou expirada.' }); } }

// configuração do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
if (!isProduction) app.use(express.static(path.join(__dirname, 'public')));

// ======================================================
// BANCO DE DADOS
// Pool único, usado por toda a aplicação (inclusive por
// database/connection.js, que agora aponta para o mesmo
// banco/credenciais deste pool).
// ======================================================
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'veltrix',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'rastreamento'
});

module.exports = db;

// ======================================================
// ROTAS JSON JÁ EXISTENTES (usadas por routes/*.js)
// ======================================================
app.use('/api/dtc', authenticate, dtcRoutes);
app.use('/api/monitoramento', authenticate, monitoramentoRoutes);
app.use('/historico', authenticate, historicoRoutes);

// ======================================================
// DADOS EM MEMÓRIA (iguais aos originais)
// ======================================================
let usuario = isProduction ? [] : [
    { id: 1, nome: "João", email: "joao@email.com" },
    { id: 2, nome: "Maria", email: "maria@email.com" },
];

usuario = usuario.map(user => ({ ...user, passwordHash: bcrypt.hashSync('demo1234', 12) }));

let meucarro = isProduction ? [] : [
    { id: 1, modelo: "Mazda-MX7", ano: "1997", cod_obd2: "elm20183eth" },
    { id: 2, modelo: "Jetta GLI", ano: "2018", cod_obd2: "elm3916vat" },
];

meucarro = meucarro.map((carro, index) => ({ ...carro, user_id: index + 1 }));

// ======================================================
// ROTA DE RASTREAMENTO (mysql) - inalterada
// ======================================================
app.post('/rastreamento', authenticate, async (req, res) => {
    const { veiculo_id, latitude, longitude, velocidade, ignicao } = req.body;
    if (!Number.isInteger(Number(veiculo_id)) || !Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90 || !Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180 || !Number.isFinite(Number(velocidade)) || Number(velocidade) < 0 || Number(velocidade) > 400 || typeof ignicao !== 'boolean') return res.status(400).json({ erro: 'Telemetria inválida.' });
    if (!meucarro.some(carro => carro.id === Number(veiculo_id) && carro.user_id === Number(req.auth.sub))) return res.status(403).json({ erro: 'Veículo não autorizado.' });

    try {
        //atualizar em tempo real
        await db.query(`INSERT INTO monitoramento (veiculo_id, latitude, longitude, velocidade, ignicao) VALUES (?, ?, ?, ?, ?)
        on duplicate key update latitude = VALUES(latitude), longitude = VALUES(longitude), velocidade = VALUES(velocidade), ignicao = VALUES(ignicao)`, [veiculo_id, latitude, longitude, velocidade, ignicao]);

        //salvar histórico
        await db.query(`INSERT INTO historico_posicoes (veiculo_id, latitude, longitude, velocidade, ignicao) VALUES (?, ?, ?, ?, ?)`, [veiculo_id, latitude, longitude, velocidade, ignicao]);

        res.json({ ok: true });

    } catch (error) {
        console.error('Erro ao processar dados de rastreamento:', error);
        res.status(500).json({ erro: 'Não foi possível registrar a telemetria.' });
    }
});

// ======================================================
// PÁGINAS EJS (navegador) - todas mantidas como estavam,
// só corrigi os caminhos de view que estavam com o nome
// errado (case-sensitive no Linux) e por isso davam 500.
// ======================================================

// O painel legado não possui sessão própria. Ele fica disponível somente no
// desenvolvimento local; em produção, apenas a API autenticada é exposta.
app.use((req, res, next) => {
    if (isProduction && !req.path.startsWith('/api/')) return res.status(404).json({ erro: 'Rota não encontrada.' });
    return next();
});

//Rota principal
app.get('/', (req, res) => {
    const user = usuario[1];
    const meucarroAtual = meucarro[0];

    res.render('index', { user, meucarroAtual });
});

//Rota para a pagina MeuCarro
app.get('/meucarro', (req, res) => {
    const user = meucarro[0];
    res.render('meucarro/index', { user });
});

// Rota GET - mostrar formulário e lista
app.get('/meucarro/add', (req, res) => {
    res.render('meucarro/add', { carros: meucarro }); // envia todos os carros
});

// Rota POST - adicionar carro (formulário do navegador)
app.post('/meucarro/add', (req, res) => {
    const novoCarro = {
        id: meucarro.length + 1,
        modelo: req.body.modelo,
        ano: req.body.ano,
        cod_obd2: req.body.cod_obd2
    };

    meucarro.push(novoCarro);

    res.redirect('/meucarro/add'); // recarrega a mesma página mostrando a lista atualizada
});

//Rota para a pagina Monitoramento
// (corrigido: a view fica em views/monitoramento/index.ejs)
app.get('/monitoramento', (req, res) => {
    res.render('monitoramento/index');
});

//Rota para a pagina Usuário
// LISTAR
// (corrigido: a pasta de views é views/usuario, não views/Usuario)
app.get('/usuario', (req, res) => {
    res.render('usuario/index', { usuarios: usuario });
});

// MOSTRAR
app.get('/usuario/show/:id', (req, res) => {

    const user = {
        id: usuario.length + 1,
        modelo: req.body.nome,
        ano: req.body.email
    };

    meucarro.push(user);

    res.render('usuario/show', { user });

});

// EDITAR
app.get('/usuario/edit/:id', (req, res) => {

    const user = {
        id: req.params.id,
        nome: "João da Silva",
        email: "joao@email.com",
        data_nascimento: new Date(1990, 5, 10)
    };

    res.render('usuario/edit', { user });
});

app.post('/usuario/edit/:id', (req, res) => {

    const user = usuario.find(u => u.id == req.params.id);
    if (user) {
        user.nome = req.body.nome;
        user.email = req.body.email;
    }

    res.redirect('/usuario')
});
// ADICIONAR
// Mostrar formulário de adicionar usuário
app.get('/usuario/add', (req, res) => {
    res.render('usuario/add', { usuarios: usuario }); // envia o array
});

// Receber dados do formulário (formulário do navegador)
app.post('/usuario/add', (req, res) => {
    const novoUsuario = {
        id: usuario.length + 1,
        nome: req.body.nome,
        email: req.body.email
    };
    usuario.push(novoUsuario);
    res.redirect('/usuario/add'); // volta pra mesma página com lista atualizada
});

// ======================================================
// API JSON — NOVAS ROTAS, adicionadas para o app mobile
// (React Native/Expo) consumir. Não substituem nenhuma
// rota EJS acima: usam os MESMOS arrays em memória, só
// respondem em JSON em vez de renderizar página.
// ======================================================

// GET /api/meucarro -> { user: {...} }  (o app mostra o veículo ativo)
app.get('/api/meucarro', authenticate, (req, res) => {
    const carro = meucarro.find(item => item.user_id === Number(req.auth.sub));
    res.json({ user: carro || null });
});

// POST /api/meucarro/add -> cria um veículo e devolve em JSON
app.post('/api/meucarro/add', authenticate, (req, res) => {
    const { modelo, ano, cod_obd2 } = req.body;
    if (typeof modelo !== 'string' || modelo.trim().length < 2 || modelo.length > 80 || !/^\d{4}$/.test(String(ano)) || typeof cod_obd2 !== 'string' || !/^[A-Za-z0-9_-]{3,64}$/.test(cod_obd2)) return res.status(400).json({ erro: 'Dados do veículo inválidos.' });
    const novoCarro = {
        id: meucarro.length + 1,
        modelo,
        ano,
        cod_obd2,
        user_id: Number(req.auth.sub)
    };
    meucarro.push(novoCarro);
    res.status(201).json({ user: novoCarro });
});

// GET /api/usuario -> { usuarios: [...] }
app.get('/api/usuario', authenticate, (req, res) => {
    res.json({ usuarios: usuario.map(({ passwordHash, ...user }) => user) });
});

// POST /api/usuario/add -> cria um usuário e devolve em JSON
app.post('/api/usuario/add', authLimiter, (req, res) => {
    const { nome, email, senha } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (typeof nome !== 'string' || nome.trim().length < 2 || nome.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || typeof senha !== 'string' || senha.length < 8 || senha.length > 128) return res.status(400).json({ erro: 'Dados de cadastro inválidos.' });
    if (usuario.some(u => u.email === normalizedEmail)) return res.status(409).json({ erro: 'E-mail já cadastrado.' });
    const novoUsuario = { id: usuario.length + 1, nome: nome.trim(), email: normalizedEmail, passwordHash: bcrypt.hashSync(senha, 12) };
    usuario.push(novoUsuario);
    const { passwordHash, ...safeUser } = novoUsuario;
    const token = jwt.sign({ sub: novoUsuario.id, email: novoUsuario.email }, jwtSecret, { expiresIn: '1h', issuer: 'veltrix-api', audience: 'veltrix-mobile' });
    res.status(201).json({ user: safeUser, token });
});

app.post('/api/usuario/login', authLimiter, async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const senha = typeof req.body.senha === 'string' ? req.body.senha : '';
    const found = usuario.find(u => u.email === email);
    if (!found || !(await bcrypt.compare(senha, found.passwordHash))) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    const { passwordHash, ...safeUser } = found;
    const token = jwt.sign({ sub: found.id, email: found.email }, jwtSecret, { expiresIn: '1h', issuer: 'veltrix-api', audience: 'veltrix-mobile' });
    return res.json({ user: safeUser, token });
});

//Rota para a pagina Histórico (EJS)
// Obs: como app.use('/historico', historicoRoutes) já está
// registrado acima e responde no GET /historico com JSON,
// esta rota abaixo nunca chega a ser executada para GET —
// mantida como estava no projeto original.
app.get('/historico', (req, res) => {
    const user = { data: '2026-03-27' }; // exemplo
    res.render('historico/index', { user });
});

app.use((err, req, res, next) => {
    console.error('Erro de requisição:', err.message);
    if (res.headersSent) return next(err);
    return res.status(err.message === 'Origem não permitida' ? 403 : 500).json({ erro: 'Não foi possível processar a requisição.' });
});

// ======================================================
// Iniciando o servidor (era chamado 2x no original, o que
// derrubava o processo com erro de porta em uso — agora
// só existe uma chamada, no fim do arquivo)
// ======================================================
app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});
