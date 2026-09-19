const vehicleData=require('../../services/vehicleData');
class historicoService{
  async salvarLeitura(veiculoId,dados,context){
    const saved=await vehicleData.saveReading(context,veiculoId,dados);
    return saved.id;
  }
  async listarHistorico(context){return vehicleData.history(context)}
}
module.exports=new historicoService();
