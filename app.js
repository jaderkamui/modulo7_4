const pool = require('./db');

// Función principal: transferencia segura con transacción
async function realizarTransferencia(cuentaOrigenId, cuentaDestinoId, monto) {
  const client = await pool.connect();  // Cliente exclusivo para esta transacción

  try {
    await client.query('BEGIN');  // Inicia transacción

    // 1. Restar saldo origen
    const restaRes = await client.query(
      'UPDATE cuentas SET saldo = saldo - $1 WHERE id = $2 RETURNING saldo',
      [monto, cuentaOrigenId]
    );

    if (restaRes.rowCount === 0) {
      throw new Error(`Cuenta origen ID ${cuentaOrigenId} no encontrada`);
    }

    const saldoOrigen = restaRes.rows[0].saldo;
    if (saldoOrigen < 0) {
      throw new Error('Saldo insuficiente en cuenta origen');
    }

    // 2. Sumar saldo destino
    const sumaRes = await client.query(
      'UPDATE cuentas SET saldo = saldo + $1 WHERE id = $2 RETURNING saldo',
      [monto, cuentaDestinoId]
    );

    if (sumaRes.rowCount === 0) {
      throw new Error(`Cuenta destino ID ${cuentaDestinoId} no encontrada`);
    }

    // Todo OK → confirmamos
    await client.query('COMMIT');

    console.log(`¡Transferencia exitosa de ${monto}!`);
    console.log(`- De cuenta ${cuentaOrigenId} (saldo restante: ${saldoOrigen})`);
    console.log(`- A cuenta ${cuentaDestinoId} (nuevo saldo: ${sumaRes.rows[0].saldo})`);

  } catch (error) {
    // Error → revertimos todo
    await client.query('ROLLBACK');
    console.error('¡Transferencia fallida! Transacción revertida.');
    console.error('Motivo:', error.message);
  } finally {
    // SIEMPRE liberar cliente
    client.release();
    console.log('Cliente liberado del pool.');
  }
}

// Pruebas automáticas (las dos escenarios solicitados)
async function main() {
  console.log('=== PRUEBA 1: Transferencia exitosa (100 de Juan a María) ===');
  await realizarTransferencia(1, 2, 100.00);

  console.log('\n=== PRUEBA 2: Transferencia fallida (saldo insuficiente) ===');
  await realizarTransferencia(2, 1, 600.00);  // María tiene solo 500 → falla por CHECK
}

main()
  .catch(err => console.error('Error en main:', err))
  .finally(() => {
    console.log('\nEjecución terminada.');
    process.exit(0);
  });