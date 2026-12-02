import OpenAI from 'openai';
import { abrirFicha, buscarProducto, buscarProductos } from './db.js';
import { ayudaCompra } from './ayuda-compra.js';

const listaNegra = ['muerte', 'armas', 'alcohol'];
const separadorPalabras = new Intl.Segmenter('es', { granularity: 'word' });
const fueraDeTema = 'Con gusto puedo ayudarte con los productos, servicios y compras de STOREFINAL.';

const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

const camposConsulta = {
  accion: { type: 'string', enum: ['buscar', 'precio', 'ficha', 'compra', 'comprar', 'saludo', 'fuera'] },
  terminos: { type: 'array', items: { type: 'string' } },
  operador: { type: ['string', 'null'], enum: ['<', '<=', '>', '>=', '=', null] },
  monto: { type: ['number', 'null'] },
  tema: { type: ['string', 'null'], enum: [...ayudaCompra.map(opcion => opcion.tema), null] },
  usarAnterior: { type: 'boolean' },
};

// Interpreta la pregunta con Foundry para identificar qué quiere hacer el cliente.
async function interpretarMensaje(mensaje, idAnterior) {
  const cliente = new OpenAI({
    baseURL: new URL('/openai/v1/', process.env.AZURE_OPENAI_BASE_URL).href,
    apiKey: process.env.AZURE_OPENAI_API_KEY,
    timeout: 15000,
    maxRetries: 0,
  });
  const temasCompra = ayudaCompra.map(opcion => opcion.tema + ': ' + opcion.pregunta).join('\n');
  const resultado = await cliente.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT,
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'consulta_tienda',
        strict: true,
        schema: {
          type: 'object',
          properties: camposConsulta,
          required: Object.keys(camposConsulta),
          additionalProperties: false,
        },
      },
    },
    messages: [
      {
        role: 'system',
        content: `Eres el clasificador de un chat de una tienda de artículos electrónicos.
                  Responde en JSON con accion, terminos, operador, monto, tema y usarAnterior.
                  accion puede ser buscar, precio, ficha, compra, comprar, saludo o fuera.
                  Usa comprar cuando el cliente quiere iniciar una compra, por ejemplo 
                  «Quiero comprar el DELL» o «Quiero comprarlo». Usa compra para pedir orientación, como «¿Cómo puedo comprar?» o «¿Qué formas de pago aceptan?».
                  terminos es un arreglo de palabras de marca, modelo, categoría o descripción. Deja [] para todo el catálogo.
                  Para un filtro de precio usa operador (<, <=, >, >= o =) y monto numérico. Usa null si no hay filtro.
                  Para compra elige uno de estos temas:
                  ${temasCompra}
                  En los demás casos usa tema null. Usa usarAnterior true solo si el cliente se refiere a un producto previo,
                  por ejemplo «sus especificaciones», «su precio», «su precio cuál es» o «¿cuánto cuesta?».
                  Si hay un producto previo y la pregunta se refiere a él sin nombrar otro, usa usarAnterior true y terminos [].
                  Usa la acción precio si pide únicamente cuánto cuesta un producto. Usa buscar y el filtro de precio si pide productos dentro de un presupuesto.
                  Extrae los datos del mensaje y conserva el sentido de la búsqueda. No escribas SQL ni inventes datos.`,
      },
      { role: 'user', content: JSON.stringify({ mensaje, hayProductoAnterior: Boolean(idAnterior) }) },
    ],
  });

  const consulta = JSON.parse(resultado.choices[0].message.content);
  if (!consulta || !camposConsulta.accion.enum.includes(consulta.accion)) {
    throw new Error('Foundry devolvió una acción inválida');
  }

  // Acepta únicamente palabras de búsqueda que el servidor puede enviar a MySQL.
  consulta.terminos = Array.isArray(consulta.terminos)
    ? consulta.terminos.map(termino => termino.trim()).filter(Boolean).slice(0, 12)
    : [];
  return consulta;
}

function respuesta(mensaje, productos = [], especificaciones = []) {
  return { mensaje, productos, especificaciones };
}

// Muestra la ficha del producto y deja que db.js registre la visita.
async function mostrarFicha(producto) {
  if (!producto) return respuesta('No encontré ese producto. ¿Me indicas la marca o el modelo?');

  const nombre = producto.marca + ' ' + producto.modelo;
  const especificaciones = await abrirFicha(producto.id);
  if (!especificaciones.length) return respuesta(nombre + ' no tiene una ficha técnica registrada.', [producto]);
  return respuesta('Estos son los datos técnicos de ' + nombre + '.', [producto], especificaciones);
}

// Orienta sobre compras con el arreglo ayudaCompra y los datos del producto.
function responderCompra(tema, productos) {
  const ayuda = ayudaCompra.find(opcion => opcion.tema === tema) || ayudaCompra[0];
  if (productos.length !== 1) return respuesta(ayuda.respuesta, productos);

  const producto = productos[0];
  const nombre = producto.marca + ' ' + producto.modelo;
  if (tema === 'pago') return respuesta(nombre + ' admite ' + producto.metodopago + '.', productos);
  if (tema === 'garantia') return respuesta(nombre + ' tiene ' + producto.garantia + ' meses de garantía.', productos);
  if (tema === 'disponibilidad') {
    const disponible = producto.disponible && producto.stock > 0;
    const estado = disponible ? 'está disponible' : 'no está disponible';
    return respuesta(nombre + ' ' + estado + '. Stock: ' + producto.stock + '.', productos);
  }
  return respuesta(ayuda.respuesta, productos);
}

// Confirma o cancela una compra de prueba que ya está pendiente.
async function procesarCompra(idCompra, mensaje) {
  const medio = mensaje.trim().toUpperCase();
  if (medio === 'CANCELAR') return { ...respuesta('Compra de prueba cancelada.'), idCompra: null };

  const producto = await buscarProducto(idCompra);
  if (!producto || !producto.disponible || producto.stock <= 0) {
    return { ...respuesta('El producto ya no está disponible para la compra.'), idCompra: null };
  }

  // Compara VISA o EFECTIVO con el medio guardado para ese producto en MySQL.
  if (medio !== producto.metodopago) {
    return respuesta('Este producto admite ' + producto.metodopago + '. Escribe ese medio de pago o CANCELAR.');
  }

  const nombre = producto.marca + ' ' + producto.modelo;
  // Muestra la confirmación y cierra la compra simulada.
  const confirmacion = 'Compra realizada (simulación). ' + nombre + ' · ' + soles.format(producto.precio) + ' · ' + medio + '.';
  return { ...respuesta(confirmacion), idCompra: null, idAnterior: producto.id };
}

// Revisa la lista negra antes de consultar MySQL o Foundry.
export async function responder({ mensaje, idproducto, idAnterior, idCompra }) {
  for (const parte of separadorPalabras.segment(mensaje.toLowerCase())) {
    if (listaNegra.includes(parte.segment)) {
      return respuesta('Ese término es inadecuado para el chat. ¿Puedes reformular tu consulta?');
    }
  }
  // Abre la ficha cuando el cliente pulsa el botón de un producto.
  if (idproducto) return mostrarFicha(await buscarProducto(idproducto));
  if (idCompra) return procesarCompra(idCompra, mensaje);

  let consulta;
  try {
    consulta = await interpretarMensaje(mensaje, idAnterior);
  } catch (error) {
    console.warn('Error de Foundry:', error.status ?? error.code ?? error.name);
    return respuesta('No pude interpretar tu mensaje. Por favor, intenta de nuevo.');
  }

  if (consulta.accion === 'fuera') return respuesta(fueraDeTema);
  if (consulta.accion === 'saludo') return respuesta('¡Hola! ¿Qué producto estás buscando?');

  const { accion, terminos, operador, monto, tema, usarAnterior } = consulta;
  const tieneFiltro = terminos.length > 0 || Number.isFinite(monto);
  let productos = [];
  if (tieneFiltro || (accion === 'buscar' && !usarAnterior)) {
    productos = await buscarProductos(terminos, operador, monto);
    if (!productos.length) return respuesta('No encontré productos con esos datos. ¿Quieres probar con otra búsqueda?');
  } else if (usarAnterior === true && idAnterior) {
    const anterior = await buscarProducto(idAnterior);
    if (anterior) productos = [anterior];
  }

  if (accion === 'precio' && productos.length === 1) {
    const producto = productos[0];
    const nombre = producto.marca + ' ' + producto.modelo;
    const mensaje = nombre + ' cuesta ' + soles.format(producto.precio) + '.';
    return { ...respuesta(mensaje), idAnterior: producto.id };
  }
  if (accion === 'compra') return responderCompra(tema, productos);
  // Inicia la compra simulada, verifica el stock y pide el medio de pago.
  if (accion === 'comprar') {
    if (productos.length !== 1) {
      return respuesta('¿Qué producto quieres comprar? Escribe «Quiero comprar» seguido de su marca o modelo.', productos);
    }
    const producto = productos[0];
    if (!producto.disponible || producto.stock <= 0) {
      return respuesta('Lo siento, ese producto no está disponible para la compra.', productos);
    }
    const nombre = producto.marca + ' ' + producto.modelo;
    const paso = 'Podemos procesar una compra de prueba del ' + nombre + ' por ' + soles.format(producto.precio) +
      '. Escribe ' + producto.metodopago + ' para confirmar o CANCELAR.';
    return { ...respuesta(paso), idCompra: producto.id, idAnterior: producto.id };
  }
  // Abre por texto la ficha de un solo producto, o pide elegir si hay varios.
  if (accion === 'ficha') {
    if (productos.length === 1) return mostrarFicha(productos[0]);
    if (productos.length > 1) return respuesta('¿Cuál te interesa? Puedes usar el botón «Ver datos técnicos».', productos);
    return respuesta('¿De qué producto quieres ver la ficha? Dime su marca o modelo.');
  }
  if (!productos.length) return respuesta('¿Qué producto te interesa? Dime su marca o modelo.');
  return respuesta(productos.length === 1 ? 'Encontré este producto.' : 'Encontré estos productos.', productos);
}
