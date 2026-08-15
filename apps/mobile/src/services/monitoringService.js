let intervalo = null;

export function iniciarSimulacao(callback) {
  if (intervalo) return;
  intervalo = setInterval(() => {
    const dados = {
      veiculo_id: 1,
      latitude: -23.55052 + (Math.random() - 0.5) * 0.01,
      longitude: -46.633308 + (Math.random() - 0.5) * 0.01,
      velocidade: Math.floor(Math.random() * 120),
      rpm: Math.floor(Math.random() * 4000) + 800,
      temperatura: Math.floor(Math.random() * 40) + 70,
      combustivel: Math.floor(Math.random() * 100),
      bateria: (Math.random() * 2 + 11.5).toFixed(1),
      ignicao: true,
    };
    callback(dados);
  }, 1000);
}

export function pararSimulacao() {
  if (intervalo) {
    clearInterval(intervalo);
    intervalo = null;
  }
}

export function dadosMockados() {
  return {
    veiculo_id: 1,
    latitude: -23.55052,
    longitude: -46.633308,
    velocidade: Math.floor(Math.random() * 120),
    rpm: Math.floor(Math.random() * 4000) + 800,
    temperatura: Math.floor(Math.random() * 40) + 70,
    combustivel: Math.floor(Math.random() * 100),
    bateria: (Math.random() * 2 + 11.5).toFixed(1),
    ignicao: true,
  };
}
