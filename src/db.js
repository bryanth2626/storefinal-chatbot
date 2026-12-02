import mysql from 'mysql2/promise';

// Lee la configuración de .env y reutiliza las conexiones a MySQL.
const db = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'STOREFINAL',
});

const operadoresPrecio = ['<', '<=', '>', '>=', '='];
const consultaProductos = `
  SELECT p.*, EXISTS (
    SELECT 1 FROM especificaciones WHERE idproducto = p.id
  ) AS tieneEspecificaciones
  FROM productos p
`;

// Busca los productos que coinciden con el texto o el filtro de precio.
export async function buscarProductos(terminos = [], operador = null, monto = null) {
  const filtros = [];
  const valores = [];

  for (const termino of terminos) {
    filtros.push("INSTR(CONCAT_WS(' ', p.marca, p.modelo, p.categoria, p.descripcion), ?) > 0");
    valores.push(termino);
  }

  // El operador sale de una lista fija. El precio se envía con un parámetro ?.
  if (operadoresPrecio.includes(operador) && Number.isFinite(monto) && monto >= 0) {
    filtros.push('p.precio ' + operador + ' ?');
    valores.push(monto);
  }

  let sql = consultaProductos;
  if (filtros.length) sql += ' WHERE ' + filtros.join(' AND ');
  const [productos] = await db.execute(sql + ' ORDER BY p.id LIMIT 12', valores);
  return productos;
}

// Recupera un producto concreto para una pregunta de seguimiento o una ficha.
export async function buscarProducto(id) {
  const [productos] = await db.execute(consultaProductos + ' WHERE p.id = ?', [id]);
  return productos[0];
}

// Abre la ficha y registra la consulta solo si hay datos técnicos.
export async function abrirFicha(id) {
  const [especificaciones] = await db.execute(
    'SELECT especificacion, valor FROM especificaciones WHERE idproducto = ? ORDER BY id',
    [id],
  );

  if (especificaciones.length > 0) {
    // Guarda el ID del producto. MySQL completa la fecha y la hora.
    await db.execute('INSERT INTO consultados (idproducto) VALUES (?)', [id]);
  }

  return especificaciones;
}
