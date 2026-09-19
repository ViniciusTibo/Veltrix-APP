const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ejs=require('ejs');
const {parseDTC}=require('../apps/backend/core/dtc/dtcParser');

test('Parser OBD2 preserva códigos e ignora padding',()=>{
  assert.deepEqual(parseDTC('43 01 00 03 00 00 00\r>'),['P0100','P0300']);
  assert.deepEqual(parseDTC('43 00 00 >'),[]);
});
test('Todos os templates legados compilam com o EJS atualizado',()=>{
  const root=path.resolve(__dirname,'../apps/backend');
  let count=0;
  function visit(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      if(entry.name==='node_modules')continue;
      const file=path.join(dir,entry.name);
      if(entry.isDirectory())visit(file);
      else if(file.endsWith('.ejs')){ejs.compile(fs.readFileSync(file,'utf8'),{filename:file});count++;}
    }
  }
  visit(root);
  assert.ok(count>=10);
});
test('Painel legado renderiza com includes e dados do veículo',async()=>{
  const html=await ejs.renderFile(path.resolve(__dirname,'../apps/backend/views/index.ejs'),{
    user:{nome:'Motorista Teste',ultima_atualizacao:'17/09/2026'},
    meucarroAtual:{modelo:'Carro Teste',status:'Conectado'}
  });
  assert.match(html,/Motorista Teste/);
  assert.match(html,/Carro Teste/);
});

  test('Geração de identificadores Xcode mantém compatibilidade com uuid corrigido',()=>{
    const project=require('xcode').project('compatibility.pbxproj');
    project.hash={project:{objects:{PBXProject:{}}}};
    const first=project.generateUuid(),second=project.generateUuid();
    assert.match(first,/^[A-F0-9]{24}$/);
    assert.notEqual(first,second);
  });
  