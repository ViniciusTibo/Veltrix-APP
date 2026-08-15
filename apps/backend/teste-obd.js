// teste obd2

const { interpretarPID } = require('./core/pids');
const { parseDTC } = require('./core/dtc');

console.log('--- TESTE RPM ---');

const rpm = interpretarPID('010C', '41 0C 1A F8');

console.log('RPM:', rpm);


console.log('\n--- TESTE TEMPERATURA ---');

const temp = interpretarPID('0105', '41 05 5A');

console.log('Temperatura:', temp);


console.log('\n--- TESTE COMBUSTÍVEL ---');

const combustivel = interpretarPID('012F', '41 2F 80');

console.log('Combustível:', combustivel.toFixed(2) + '%');


console.log('\n--- TESTE BATERIA ---');

const bateria = interpretarPID('0142', '41 42 36 B0');

console.log('Bateria:', bateria + 'V');


console.log('\n--- TESTE DTC ---');

const dtcs = parseDTC('43 03 01 01 71');
console.log(dtcs);