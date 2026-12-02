# STOREFINAL

Trabajo final de SENATI. Asistente de tienda en español con Node.js, Express, MySQL y Azure OpenAI en Microsoft Foundry. La aplicación consulta el catálogo, muestra fichas técnicas y orienta sobre la compra.

## 1. Preparar MySQL Server en Windows

1. Instala Node.js 22 LTS o posterior y MySQL Server 8.0.16 o posterior. Abre MySQL Workbench.
2. En **MySQL Connections**, pulsa **+**. Selecciona **Standard (TCP/IP)**, indica **Hostname** `127.0.0.1`, **Port** `3306` y el usuario que configuraste en el servidor. Ajusta esos valores si tu instalación usa otros.
3. Pulsa **Test Connection**, ingresa la contraseña y abre la conexión. Para cargar los scripts, usa una cuenta con permisos de creación e inserción en el esquema.
4. Abre `sql/01_esquema.sql` con **File → Open SQL Script**. Ejecuta el archivo completo con el botón de rayo **Execute**. Repite con `sql/02_datos.sql`. En **Schemas**, actualiza la lista y revisa `STOREFINAL`. En una instalación nueva, `consultados` queda vacía.

Guía de conexión. [MySQL Workbench Manual](https://dev.mysql.com/doc/workbench/en/wb-mysql-connections-methods-standard.html)

## 2. Configurar Microsoft Foundry y el entorno

1. Abre Microsoft Foundry, selecciona tu recurso o proyecto y entra en la vista de modelos implementados. Abre un despliegue de Azure OpenAI que admita Chat Completions con salidas estructuradas o crea uno. Anota el **nombre del despliegue**.
2. En los detalles del despliegue, abre **Consume** (o la sección de endpoint y claves del recurso), copia el endpoint del recurso y una clave de acceso. El URL base debe terminar en `/openai/v1/`. Si el portal muestra una URL que termina en `/chat/completions`, conserva solo la parte hasta `/openai/v1/`.
3. En PowerShell, desde la carpeta del proyecto, ejecuta:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Edita `.env` y completa `DB_USER`, `DB_PASSWORD`, `AZURE_OPENAI_BASE_URL`, `AZURE_OPENAI_API_KEY` y `AZURE_OPENAI_DEPLOYMENT`. Puedes dejar el puerto `3000` y la base `STOREFINAL` que vienen en el ejemplo. Tu cuenta MySQL de la aplicación necesita leer `productos` y `especificaciones` e insertar en `consultados`.
5. Conserva las claves únicamente en `.env`. Las consultas escritas requieren Microsoft Foundry. El catálogo y las fichas se leen de MySQL. El servidor usa la ruta /openai/v1/ del recurso si pegas la URL del proyecto.

Referencia de endpoints y autenticación. [Azure OpenAI en Microsoft Foundry, API v1](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/api-version-lifecycle?tabs=key)

## 3. Iniciar el proyecto

```powershell
npm ci
npm start
```

Abre [STOREFINAL en localhost](http://localhost:3000). Si PowerShell bloquea el script `npm.ps1`, instala las dependencias con `npm.cmd ci`.

En Windows también puedes arrancar directamente con `node server.js`. Luego usa **Ctrl+C** para detener Node sin pasar por el archivo por lotes de npm.

## 4. Demostración

| Consulta o acción | Resultado esperado |
| --- | --- |
| «¿Tienen el DELL All in One?» | DELL All in One a S/ 4500.00, disponible. |
| «¿Qué hay por menos de 100 soles?» | LOGITECH M90 a S/ 65.00 y AudioMax Sound B20 a S/ 89.00. |
| Pulsa **Ver datos técnicos** en el DELL o escribe «Muéstrame sus datos técnicos» después de encontrarlo. | Aparecen cinco especificaciones. Cada apertura agrega una fila a `consultados`. |
| «Muéstrame productos de informática», luego «Quiero ver los datos técnicos» y «El primero». | El chat pide elegir. Solo al abrir la ficha del DELL se agrega una fila. |
| «¿Tienen el Logitech M90?» y luego «¿Me das su ficha técnica?» | El asistente indica que el mouse no tiene ficha registrada. La tabla de consultas no cambia. |
| «¿Cómo puedo comprar?» en una conversación nueva. | El asistente indica los pasos de compra. |
| «¿Qué garantía tiene el Logitech M90?» | El asistente informa los 12 meses registrados en MySQL. |
| «¿Cuál es la capital de Francia?» | El asistente limita su ayuda a temas de la tienda. |
| «ALCOHOL» o «vi a alguien morirse» | El servidor avisa que el término es inadecuado antes de contactar a Foundry o MySQL. |

Ejecuta esta consulta en Workbench para comprobar el registro antes y después de abrir una ficha.

```sql
SELECT c.id, c.idproducto, p.marca, p.modelo, c.fechahora
FROM STOREFINAL.consultados AS c
JOIN STOREFINAL.productos AS p ON p.id = c.idproducto
ORDER BY c.id;
```

Las imágenes de los ejemplos son ilustraciones de los tipos de producto.
