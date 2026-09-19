const commands = require('./commands');

const dtcCodes = require('./dtcCodes');

// (corrigido: faltava desestruturar — sem isso `parseDTC` era o módulo
// inteiro {parseDTC: fn}, não a função em si, e quebrava com
// "parseDTC is not a function" sempre que era chamado, ex.: teste-obd.js)
const { parseDTC } = require('./dtcParser');

const DTCService = require('./dtcService');

module.exports = {
    commands,
    dtcCodes,
    parseDTC,
    DTCService
};