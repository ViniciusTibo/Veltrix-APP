const express = require('express');
const router = express.Router();

const historicoController =
require('../modules/historico/historicoController');

router.get('/', historicoController.listar);

module.exports = router;