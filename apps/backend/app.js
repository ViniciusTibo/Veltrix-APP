const express=require('express');
const path=require('node:path');
const cors=require('cors');
const helmet=require('helmet');
const {rateLimit}=require('express-rate-limit');
const {createSupabaseClient,getConfiguration}=require('./database/connection');
const vehicleData=require('./services/vehicleData');
const dtcRoutes=require('./routes/dtc.routes');
const monitoramentoRoutes=require('./routes/monitoramento');
const historicoRoutes=require('./routes/historico');

function createApp({createClient=createSupabaseClient}={}){
  const app=express();
  const isProduction=process.env.NODE_ENV==='production';
  const allowedOrigins=(process.env.CORS_ORIGINS||'http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006').split(',').map(v=>v.trim()).filter(Boolean);
  app.disable('x-powered-by');
  app.use(helmet(isProduction?{}:{contentSecurityPolicy:false}));
  app.use(cors({
    origin(origin,callback){
      if(!origin||allowedOrigins.includes(origin))return callback(null,true);
      return callback(vehicleData.httpError('Origem não permitida.',403));
    },
    methods:['GET','POST','DELETE'],allowedHeaders:['Content-Type','Authorization'],
  }));
  app.use(express.urlencoded({extended:true}));
  app.use(express.json({limit:'32kb'}));
  app.use((req,res,next)=>{if(req.body===undefined)req.body={};next();});
  const apiLimiter=rateLimit({windowMs:60_000,limit:120,standardHeaders:'draft-8',legacyHeaders:false});
  const authLimiter=rateLimit({windowMs:15*60_000,limit:20,standardHeaders:'draft-8',legacyHeaders:false});
  app.use(['/api','/rastreamento','/historico'],apiLimiter);

  async function authenticate(req,res,next){
    const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7).trim():null;
    if(!token)return res.status(401).json({erro:'Autenticação necessária.'});
    try{
      const client=createClient(token);
      const {data,error}=await client.auth.getUser(token);
      if(error||!data?.user)return res.status(401).json({erro:'Sessão inválida ou expirada.'});
      req.supabase=client;
      req.authUser=data.user;
      req.auth={sub:data.user.id,email:data.user.email};
      return next();
    }catch(error){return next(error)}
  }
  app.set('view engine','ejs');
  app.set('views',path.join(__dirname,'views'));
  if(!isProduction)app.use('/public',express.static(path.join(__dirname,'public')));
  app.get('/api/health',(_req,res)=>res.json({ok:true,service:'veltrix-backend',database:'supabase'}));
  app.use('/api/dtc',authenticate,dtcRoutes);
  app.use('/api/monitoramento',authenticate,monitoramentoRoutes);
  app.use(['/historico','/api/historico'],authenticate,historicoRoutes);
  app.post(['/rastreamento','/api/rastreamento'],authenticate,async(req,res)=>{
    const saved=await vehicleData.saveReading(req,req.body.veiculo_id||req.body.vehicle_id,req.body);
    res.json({ok:true,reading:saved});
  });
  app.get('/api/meucarro',authenticate,async(req,res)=>res.json({user:await vehicleData.activeVehicle(req)}));
  app.post('/api/meucarro/add',authenticate,async(req,res)=>res.status(201).json({user:await vehicleData.addVehicle(req,req.body)}));
  app.get('/api/usuario',authenticate,async(req,res)=>res.json({usuarios:[await vehicleData.getProfile(req)]}));

  app.post('/api/usuario/add',authLimiter,async(req,res)=>{
    const {nome,email,senha}=req.body;
    const normalizedEmail=typeof email==='string'?email.trim().toLowerCase():'';
    if(typeof nome!=='string'||nome.trim().length<2||nome.trim().length>80||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)||typeof senha!=='string'||senha.length<8||senha.length>128)return res.status(400).json({erro:'Dados de cadastro inválidos.'});
    const options={data:{full_name:nome.trim()}};
    if(process.env.SUPABASE_AUTH_REDIRECT_URL?.trim())options.emailRedirectTo=process.env.SUPABASE_AUTH_REDIRECT_URL.trim();
    const {data,error}=await createClient().auth.signUp({email:normalizedEmail,password:senha,options});
    if(error)return res.status(error.status===429?429:400).json({erro:error.message});
    res.status(201).json({user:vehicleData.user(data.user,{full_name:nome.trim()}),token:data.session?.access_token||null,refreshToken:data.session?.refresh_token||null,needsEmailConfirmation:!data.session});
  });
  app.post('/api/usuario/login',authLimiter,async(req,res)=>{
    const email=typeof req.body.email==='string'?req.body.email.trim().toLowerCase():'';
    const password=typeof req.body.senha==='string'?req.body.senha:'';
    if(!email||!password)return res.status(400).json({erro:'Informe e-mail e senha.'});
    const {data,error}=await createClient().auth.signInWithPassword({email,password});
    if(error)return res.status(error.status===429?429:401).json({erro:error.code==='email_not_confirmed'?'Confirme seu e-mail antes de entrar.':'E-mail ou senha inválidos.'});
    const context={supabase:createClient(data.session.access_token),auth:{sub:data.user.id},authUser:data.user};
    res.json({user:await vehicleData.getProfile(context),token:data.session.access_token,refreshToken:data.session.refresh_token});
  });

  // As páginas EJS existentes continuam como demonstração local.
  // Contas e veículos reais da API são persistidos exclusivamente no Supabase.
  const usuario=isProduction?[]:[
    {id:1,nome:'João',email:'joao@email.com',ultima_atualizacao:'27/03/2026',data_nascimento:new Date(1988,3,12)},
    {id:2,nome:'Maria',email:'maria@email.com',ultima_atualizacao:'27/03/2026',data_nascimento:new Date(1993,9,2)},
  ];
  const meucarro=isProduction?[]:[
    {id:1,modelo:'Mazda-MX7',ano:'1997',cod_obd2:'elm20183eth',status:'Conectado',user_id:1},
    {id:2,modelo:'Jetta GLI',ano:'2018',cod_obd2:'elm3916vat',status:'Desconectado',user_id:2},
  ];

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
// (corrigido: buscava o usuário errado — usava req.body em uma rota GET,
// o que quebra com 500 no Express 5, e ainda inseria um registro falso em
// `meucarro`. Agora busca o usuário pelo id, como o nome da rota promete.)
app.get('/usuario/show/:id', (req, res) => {
    const user = usuario.find(u => u.id === Number(req.params.id));
    if (!user) return res.status(404).render('usuario/show', { user: null });

    const { passwordHash, ...safeUser } = user;
    res.render('usuario/show', { user: safeUser });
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


  // Mantém a página de histórico; /historico é a API autenticada já existente.
  app.get('/historico/painel',(_req,res)=>res.render('historico/index',{user:{data:new Date().toLocaleDateString('pt-BR')}}));
  app.use((err,req,res,next)=>{
    if(res.headersSent)return next(err);
    const code=err.code;
    const status=err.status>=400&&err.status<600?err.status:
      code==='42501'?403:code==='23505'?409:code==='PGRST116'?404:
      ['23514','23503','22P02','22003'].includes(code)?400:500;
    const message=status===403?'Acesso não autorizado.':status===409?'Registro já cadastrado.':
      status===404?'Registro não encontrado.':status===400?(err.status===400?err.message:'Dados inválidos.'):
      status===401?'Autenticação necessária.':status===413?'Corpo da requisição muito grande.':'Não foi possível processar a requisição.';
    if(status>=500)console.error('Falha no backend:',code||err.name||'erro');
    res.status(status).json({erro:message});
  });
  return app;
}
if(require.main===module){
  getConfiguration();
  const port=Number(process.env.PORT)||3010;
  createApp().listen(port,()=>console.log('Servidor rodando em http://localhost:'+port+' (Supabase)'));
}
module.exports={createApp};
