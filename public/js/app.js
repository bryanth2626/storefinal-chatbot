// Elementos de la pantalla que usa el chat.
const formulario = document.querySelector('#formulario');
const entrada = document.querySelector('#mensaje');
const mensajes = document.querySelector('#mensajes');
const inicio = document.querySelector('#inicio');
const estado = document.querySelector('#estado');
const enviar = document.querySelector('#enviar');
const nuevo = document.querySelector('#nuevo');
const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

// Recuerda el último producto mostrado y cuál está pendiente de pago.
let idAnterior = null;
let idCompra = null;

// Crea elementos de la pantalla y coloca el contenido como texto.
function crear(etiqueta, clase = '', texto = '') {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

// La URL viene de MySQL. Express busca los archivos dentro de public.
function agregarFoto(tarjeta, producto, nombre) {
  const ruta = producto.fotografia;
  if (!ruta || ruta === '/') return;
  const esRutaLocal = ruta.startsWith('/') && !ruta.startsWith('//');
  const direccion = ruta.toLowerCase();
  const esEnlaceWeb = direccion.startsWith('https://') || direccion.startsWith('http://');
  if (!esRutaLocal && !esEnlaceWeb) return;

  const foto = crear('img');
  foto.src = ruta;
  foto.alt = nombre;
  foto.loading = 'lazy';
  foto.addEventListener('error', () => foto.remove(), { once: true });
  tarjeta.append(foto);
}

// Muestra el resumen y agrega un botón solo si el producto tiene ficha.
function crearTarjeta(producto) {
  const tarjeta = crear('article', 'producto');
  const nombre = producto.marca + ' ' + producto.modelo;
  agregarFoto(tarjeta, producto, nombre);

  const contenido = crear('div');
  const disponibilidad = producto.disponible && producto.stock > 0 ? 'Disponible' : 'No disponible';
  contenido.append(
    crear('h3', '', nombre),
    crear('p', '', producto.descripcion),
    crear('p', 'datos-precio', soles.format(producto.precio) + ' · ' + disponibilidad),
  );

  if (producto.tieneEspecificaciones) {
    const boton = crear('button', 'ficha-btn', 'Ver datos técnicos');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Ver datos técnicos de ' + nombre);
    boton.addEventListener('click', () => enviarMensaje('Ver datos técnicos de ' + nombre, producto.id));
    contenido.append(boton);
  }

  tarjeta.append(contenido);
  return tarjeta;
}

// Dibuja cada característica con su valor.
function crearFicha(especificaciones) {
  const ficha = crear('dl', 'ficha');
  for (const dato of especificaciones) {
    const fila = crear('div');
    fila.append(crear('dt', '', dato.especificacion), crear('dd', '', dato.valor));
    ficha.append(fila);
  }
  return ficha;
}

// Muestra el mensaje y, si corresponde, sus productos o su ficha.
function agregarMensaje(autor, texto, productos = [], especificaciones = []) {
  const turno = crear('section', 'turno ' + autor);
  const nombre = autor === 'usuario' ? 'Tú' : 'Asistente';
  turno.append(crear('p', 'autor', nombre), crear('p', 'burbuja', texto));

  if (especificaciones.length) {
    turno.append(crearFicha(especificaciones));
  } else if (productos.length) {
    const lista = crear('div', 'productos');
    for (const producto of productos) lista.append(crearTarjeta(producto));
    turno.append(lista);
  }

  mensajes.append(turno);
  turno.scrollIntoView({ block: 'nearest' });
}

// Envía una pregunta o el ID de la ficha que eligió el usuario.
async function enviarMensaje(texto, idproducto) {
  if (enviar.disabled) return;
  enviar.disabled = true;
  nuevo.disabled = true;
  inicio.hidden = true;
  estado.hidden = false;
  agregarMensaje('usuario', texto);

  try {
    const peticion = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensaje: texto, idproducto, idAnterior, idCompra }),
    });
    const datos = await peticion.json();
    const productos = datos.productos || [];
    if (datos.idCompra !== undefined) idCompra = datos.idCompra;
    // Conserva un producto únicamente si hay una coincidencia clara.
    if (Number.isInteger(datos.idAnterior)) idAnterior = datos.idAnterior;
    else if (productos.length === 1) idAnterior = productos[0].id;
    if (productos.length > 1) idAnterior = null;
    agregarMensaje('asistente', datos.mensaje, productos, datos.especificaciones);
  } catch {
    agregarMensaje('asistente', 'No pude comunicarme con la tienda. Intenta de nuevo.');
  } finally {
    estado.hidden = true;
    enviar.disabled = false;
    nuevo.disabled = false;
  }
}

// Lee el campo al pulsar Enviar o Enter.
formulario.addEventListener('submit', evento => {
  evento.preventDefault();
  const texto = entrada.value.trim();
  if (!texto || enviar.disabled) return;
  entrada.value = '';
  entrada.focus();
  enviarMensaje(texto);
});

// Limpia la pantalla para empezar una nueva conversación.
nuevo.addEventListener('click', () => {
  idAnterior = null;
  idCompra = null;
  mensajes.replaceChildren();
  inicio.hidden = false;
  entrada.value = '';
  entrada.focus();
});
