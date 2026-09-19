const historicoService=require('./historicoService');
class HistoricoController{
  async listar(req,res,next){
    try{res.json(await historicoService.listarHistorico(req))}
    catch(error){next(error)}
  }
}
module.exports=new HistoricoController();
