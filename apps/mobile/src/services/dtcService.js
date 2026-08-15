const dtcCodes = {
  P0100: {
    descricao: 'Falha no circuito do medidor de fluxo de ar (MAF)',
    sugestao: 'Verifique o sensor MAF e suas conexões elétricas. Limpe ou substitua se necessário.',
  },
  P0101: {
    descricao: 'Faixa/desempenho do circuito do sensor MAF',
    sugestao: 'Verifique se há vazamentos de ar no sistema de admissão. Limpe o sensor MAF.',
  },
  P0113: {
    descricao: 'Falha no circuito do sensor de temperatura do ar de admissão (IAT)',
    sugestao: 'Verifique o sensor IAT e o chicote elétrico. Substitua se necessário.',
  },
  P0128: {
    descricao: 'Temperatura do líquido de arrefecimento abaixo da temperatura de regulagem do termostato',
    sugestao: 'Substitua o termostato. Verifique o nível do líquido de arrefecimento.',
  },
  P0171: {
    descricao: 'Mistura pobre no banco 1',
    sugestao: 'Verifique vazamentos de vácuo, sensor MAF, sonda lambda e pressão de combustível.',
  },
  P0172: {
    descricao: 'Mistura rica no banco 1',
    sugestao: 'Verifique o sensor MAF, injetores, pressão de combustível e sonda lambda.',
  },
  P0300: {
    descricao: 'Falha de ignição aleatória em múltiplos cilindros',
    sugestao: 'Verifique velas, cabos de ignição, bobinas e compressão do motor.',
  },
  P0301: {
    descricao: 'Falha de ignição no cilindro 1',
    sugestao: 'Verifique vela, bobina e injetor do cilindro 1.',
  },
  P0302: {
    descricao: 'Falha de ignição no cilindro 2',
    sugestao: 'Verifique vela, bobina e injetor do cilindro 2.',
  },
  P0420: {
    descricao: 'Eficiência do catalisador abaixo do limite no banco 1',
    sugestao: 'Substitua o catalisador. Verifique se há falhas de ignição que possam danificá-lo.',
  },
  P0430: {
    descricao: 'Eficiência do catalisador abaixo do limite no banco 2',
    sugestao: 'Substitua o catalisador. Verifique o sistema de escape.',
  },
  P0440: {
    descricao: 'Falha no sistema de controle de emissões evaporativas',
    sugestao: 'Verifique a tampa do combustível, mangueiras e canister do sistema EVAP.',
  },
  P0442: {
    descricao: 'Vazamento pequeno detectado no sistema EVAP',
    sugestao: 'Aperte a tampa do combustível. Verifique mangueiras do sistema EVAP.',
  },
  P0455: {
    descricao: 'Vazamento grande detectado no sistema EVAP',
    sugestao: 'Verifique a tampa do combustível e mangueiras do sistema EVAP.',
  },
  P0480: {
    descricao: 'Falha no circuito do relé da ventoinha de arrefecimento 1',
    sugestao: 'Verifique o relé da ventoinha, fusíveis e motor da ventoinha.',
  },
  P0500: {
    descricao: 'Falha no circuito do sensor de velocidade do veículo (VSS)',
    sugestao: 'Verifique o sensor VSS e suas conexões elétricas.',
  },
  P0505: {
    descricao: 'Falha no sistema de controle de marcha lenta (IAC)',
    sugestao: 'Limpe o corpo de borboleta e verifique o atuador de marcha lenta.',
  },
  P0562: {
    descricao: 'Tensão do sistema abaixo do normal',
    sugestao: 'Verifique o alternador, bateria e conexões elétricas.',
  },
  P0563: {
    descricao: 'Tensão do sistema acima do normal',
    sugestao: 'Verifique o regulador de tensão do alternador.',
  },
  P0600: {
    descricao: 'Falha de comunicação serial com a ECU',
    sugestao: 'Verifique o módulo de controle do motor (ECU) e chicote elétrico.',
  },
  P0606: {
    descricao: 'Falha interna do módulo de controle (ECU/PCM)',
    sugestao: 'Reinicie o veículo. Se persistir, substitua ou reprograme a ECU.',
  },
  P0620: {
    descricao: 'Falha no circuito do gerador (alternador)',
    sugestao: 'Verifique o alternador, regulador de tensão e fusíveis.',
  },
  P0700: {
    descricao: 'Falha no sistema de controle da transmissão (TCM)',
    sugestao: 'Verifique o módulo de controle da transmissão e realize diagnóstico completo.',
  },
  P0715: {
    descricao: 'Falha no circuito do sensor de rotação da turbina (Turbine Speed Sensor)',
    sugestao: 'Verifique o sensor de velocidade da transmissão e o nível do fluido.',
  },
  P0725: {
    descricao: 'Falha no circuito do sensor de rotação do motor (entrada RPM)',
    sugestao: 'Verifique o sensor de rotação do motor e suas conexões.',
  },
  P1130: {
    descricao: 'Falha no circuito do sensor de oxigênio aquecido (HO2S) banco 1 sensor 1',
    sugestao: 'Verifique a sonda lambda e suas conexões. Substitua se necessário.',
  },
  P1135: {
    descricao: 'Falha no circuito do sensor de oxigênio aquecido (HO2S) banco 1 sensor 2',
    sugestao: 'Verifique a sonda lambda downstream e suas conexões.',
  },
  P1297: {
    descricao: 'Tensão do sensor de pressão do coletor (MAP) não altera com a rotação',
    sugestao: 'Verifique o sensor MAP e mangueira de vácuo.',
  },
  P1336: {
    descricao: 'Falha no sensor de posição do virabrequim (CKP)',
    sugestao: 'Verifique o sensor CKP, folga e conexões elétricas.',
  },
  P1345: {
    descricao: 'Falha no sensor de posição do comando de válvulas (CMP)',
    sugestao: 'Verifique o sensor CMP e sincronismo do motor.',
  },
  P1397: {
    descricao: 'Tensão do sensor de detonação (Knock) fora da faixa',
    sugestao: 'Verifique o sensor de detonação e suas conexões.',
  },
  P1457: {
    descricao: 'Vazamento no sistema de controle de emissões evaporativas (canister)',
    sugestao: 'Verifique o canister e mangueiras do sistema EVAP.',
  },
  P1500: {
    descricao: 'Falha no circuito do relé da bomba de combustível',
    sugestao: 'Verifique o relé da bomba, fusíveis e bomba de combustível.',
  },
  P1510: {
    descricao: 'Falha no circuito do atuador de controle de marcha lenta (IAC)',
    sugestao: 'Verifique o atuador IAC e corpo de borboleta.',
  },
};

export function buscarDTC(codigo) {
  return dtcCodes[codigo] || {
    descricao: 'Código de falha OBD2 genérico não encontrado na base',
    sugestao: 'Consulte um mecânico especializado para diagnóstico completo com scanner profissional.',
  };
}

export function dtcMockados() {
  const codigos = Object.keys(dtcCodes);
  const selecionados = [];
  const quantidade = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < quantidade; i++) {
    const codigo = codigos[Math.floor(Math.random() * codigos.length)];
    if (!selecionados.find((d) => d.codigo === codigo)) {
      selecionados.push({
        codigo,
        ...buscarDTC(codigo),
      });
    }
  }
  return selecionados;
}

export { dtcCodes };
