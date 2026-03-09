const { Pool } = require('pg');

// ¡IMPORTANTE! Nunca subir credenciales al repositorio
// En producción usa .env + dotenv
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'modulo7',           // o el nombre que uses
  password: '2525',  // cámbiala por la que funciona
  port: 5432,
});

module.exports = pool;