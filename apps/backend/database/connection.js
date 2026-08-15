const mysql = require('mysql2/promise');

// Todas as credenciais vêm do ambiente; nunca adicione senhas neste arquivo.
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'veltrix',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'rastreamento',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool;
