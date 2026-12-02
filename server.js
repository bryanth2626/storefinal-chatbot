import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { responder } from './src/chatbot.js';

const app = express();
const puerto = Number(process.env.PORT || 3000);

// Prepara Express para recibir mensajes y servir el chat y sus imágenes.
app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));
app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));

// Solo se aceptan los IDs positivos que permite la columna INT UNSIGNED.
function idValido(id) {
  return id == null || (Number.isInteger(id) && id > 0 && id <= 4294967295);
}

// Recibe el mensaje del navegador y devuelve la respuesta del chatbot.
app.post('/api/chat', async (peticion, respuesta) => {
  const { mensaje, idproducto, idAnterior, idCompra } = peticion.body ?? {};
  if (typeof mensaje !== 'string' || !mensaje.trim() || mensaje.length > 500) {
    return respuesta.status(400).json({ mensaje: 'Envía un mensaje de 1 a 500 caracteres.' });
  }
  if (!idValido(idproducto) || !idValido(idAnterior) || !idValido(idCompra)) {
    return respuesta.status(400).json({ mensaje: 'El identificador del producto no es válido.' });
  }

  try {
    const datos = await responder({ mensaje: mensaje.trim(), idproducto, idAnterior, idCompra });
    return respuesta.json(datos);
  } catch (error) {
    console.error('Error del chat:', error.code ?? error.name);
    return respuesta.status(503).json({ mensaje: 'El catálogo no está disponible. Por favor, intenta de nuevo.' });
  }
});

// Devuelve un mensaje sencillo cuando Express no puede leer la petición.
app.use((error, peticion, respuesta, siguiente) => {
  if (error.status === 400 || error.status === 413) {
    return respuesta.status(error.status).json({ mensaje: 'El formato o tamaño del mensaje no es válido.' });
  }
  return siguiente(error);
});

app.listen(puerto, '127.0.0.1', () => console.log('STOREFINAL disponible en http://localhost:' + puerto));
