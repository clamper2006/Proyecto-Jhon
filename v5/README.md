# Venezuela Exporta — web del taller (v5)

HTML + CSS + JS vanilla, sin frameworks ni dependencias en runtime. Es una PWA (manifest + service worker).

## Cómo ejecutarla
- **Rápido:** doble clic en `index.html` (todo funciona, salvo el service worker).
- **Recomendado:** servidor local, para probar la PWA:
  `python -m http.server 8080` y abrir http://localhost:8080
  (o la extensión *Live Server* de VS Code).

## Estructura
```
index.html              contenido (semántico, sin estilos inline)
css/base.css            reset, variables, reveal
css/utilities.css       utilidades generadas (ya no se usa Tailwind CDN)
css/components.css      botones, tarjetas, header, FAQ, ticket, impresión
css/hero.css            escena del barco: vista cenital → lateral → sale hacia arriba
css/sponsors.css        franja de patrocinadores (marquee)
css/asistente.css       botón flotante y chat
js/config.js            ← lo que más vas a editar
js/ui.js                header, menú móvil, FAQ, reveal, fechas
js/hero.js              coreografía del barco ligada al scroll + guardia de rendimiento
js/patrocinadores.js    marquee infinito (pausa fuera de pantalla)
js/asistente.js         chat de ayuda (modo demostración; punto de enganche para Gemini)
js/countdown.js         cuenta regresiva
js/registro.js          pre-registro y pase digital
assets/ship3d-0..4.svg  el barco pre-renderizado en 5 ángulos (cenital → lateral con proa)
assets/*.svg            olas, nubes, mar visto desde arriba, puerto, icono (bandera)
assets/sponsors/*.svg   8 placeholders de patrocinadores
sw.js, manifest.webmanifest
tools/mini_tw.py        regenera css/utilities.css si agregas clases nuevas
```

## Lo que debes completar (js/config.js y contenido)
1. `fechaTaller`: fecha y hora reales (ej. `'2026-12-10T18:00:00-04:00'`). Mientras sea `null` la web muestra "Por anunciar" y oculta el contador.
2. `pagosActivos`: `false` = primera edición gratuita (precios, cupos VIP, métodos de pago y FAQ de pago quedan ocultos, no borrados). Ponlo en `true` para volver a mostrarlos (revisa antes los textos de los "3 pasos").
3. Datos de contacto del pie (`info@venezuelaexporta.com`, `0412-000-0000`) y la sede: siguen siendo los del original.
4. El pre-registro de la página solo genera el pase en el navegador; **no guarda datos**. La inscripción real sigue en el Google Form.

## Rendimiento (pensado para equipos modestos, ej. Acer C732)
- El barco y las olas solo animan `transform` (GPU); un único listener de scroll pasivo con `requestAnimationFrame`.
- Se pausa todo cuando el hero sale de pantalla o la pestaña está oculta.
- Si los primeros cuadros van lentos se activa solo el modo `lite` (apaga nubes, destellos y espuma).
- Respeta `prefers-reduced-motion`. Sin `backdrop-filter` ni partículas JS.
- Si cambias `index.html` y usas clases nuevas: `python tools/mini_tw.py index.html css/utilities.css`.

## Hero: cómo funciona la animación (v4)
La escena queda fija (sticky) durante ~200vh de scroll y un `<canvas>` dibuja cuadros WebP pre-renderizados de una órbita de cámara:
**vista cenital → costado del barco → vista desde la popa con el horizonte**. Después el scroll sigue normal con el resto de la página.
- **Intro (sin scroll):** partículas de espuma y estela en un canvas 2D encima del cuadro cenital (se apagan en cuanto se empieza a scrollear).
- **Cuadros:** `assets/hero/d-00..47.webp` (escritorio, 16:9, ~827 KB en total) y `m-00..47.webp` (móvil, vertical, ~682 KB). Cada dispositivo descarga solo su juego; el cuadro 0 llega primero y el resto se carga progresivamente.
- **Rendimiento:** un único listener de scroll pasivo + `requestAnimationFrame`, sin librerías; pausa fuera de pantalla/pestaña oculta; `prefers-reduced-motion` deja solo la imagen estática; modo `lite` automático si va lento.
- **Regenerar o cambiar la cámara:** `tools/hero-render/` (Python + Pillow + numpy). `python gen_frames.py d,m` re-renderiza los cuadros y actualiza `js/hero-meta.js`. Los parámetros de cámara están en `CFG` de `gen_frames.py`.

## Patrocinadores
Cada tarjeta está en `index.html` dentro de `#patrocinadores` (`<figure class="sponsor-card">`). Para poner un patrocinador real:
1. Guarda su imagen en `assets/sponsors/` (recomendado 400×300 px, WebP/JPG, < 60 KB).
2. Cambia el `src`, el `alt` y el nombre de esa tarjeta (hay dos filas; edita la misma imagen en ambas si aparece en las dos).
El marquee duplica las tarjetas por JS, no hace falta tocar nada más.

## Asistente de IA (hoy: maqueta)
Responde con una base local de preguntas frecuentes (`KB` en `js/asistente.js`). Para conectar Gemini:
1. **La clave de Gemini nunca va en el navegador.** Crea una función serverless (Vercel: `api/chat.js`) que reciba `{ mensaje, historial }`, llame a Gemini con la clave guardada en una variable de entorno y devuelva `{ respuesta: "texto" }`.
2. Pon la URL de esa función en `SITE.asistenteEndpoint` (`js/config.js`). Si falla o no existe, el chat vuelve solo a la base local.
3. GitHub Pages solo sirve archivos estáticos: sirve para probar la maqueta; el asistente real necesita Vercel (o similar) para la función.

## Decisión de stack
Se mantiene HTML/CSS/JS vanilla: es una landing estática, se mantiene entre dos personas sin React, pesa ~200 KB y despliega tal cual en GitHub Pages y Vercel. Reconsiderar (React/TS o Astro) solo si se agregan login de alumnos, progreso de cursos o un panel.

## Cambios de la v3
- Sede: Barquisimeto, Venezuela (pie, asistente y contacto).
- Registro: ahora es el formulario principal (`#registro`), con banner "¡Regístrate ya!". Todos los botones de inscripción apuntan a él.
- Formulario de Google: oculto, **no borrado**. Para volver a mostrarlo: `googleFormActivo: true` en `js/config.js`.
- Logo: bandera de Venezuela (header, pie, icono de la PWA).
- Contacto: info.venezuelaexporta@gmail.com y WhatsApp 0424-526-4461; sección **Contáctanos** (`#contacto`).
- "Bancoex" eliminado; solo aparece "Emcoex" bajo el título "Seis Módulos, Una Sola Ruta Clara".
- Móvil: header con botón "Regístrate", hero adaptado y barco completo en toda la secuencia.

## Cambios de la v4
- Animación de entrada nueva (ver arriba), basada en el video de referencia.
- Formulario con validación real (`js/registro.js`): nombre solo con letras y apellido, cédula/RIF con formato y dígito verificador del RIF, correo con formato estricto y sugerencia de correcciones (gmial → gmail), teléfono venezolano (móvil/fijo, acepta +58), estado de una lista cerrada, ocupación sin símbolos. Mensajes de error en cada campo; filtra caracteres inválidos mientras se escribe.
- Íconos SVG corregidos (los de las tarjetas de inicio tenían extremos sin redondear y el signo "?" perdía el punto); "Aprende desde cero" usa un libro en vez de "$".
- Encabezado verificado desde 414 px hasta 320 px de ancho (el botón ya no tapa el nombre).
- Pendiente (a propósito): tabla de fechas y horarios, cuando se defina el horario del evento.

## Cambios de la v5 (solo patrocinadores)
- Nuevo bloque **Patrocinadores oficiales** al inicio de `#patrocinadores`: **Amplify × CL Developer**, con eslogan "Haz realidad tu página web con nosotros" y dos botones a sus sitios. La franja de tarjetas de prueba que se desliza queda igual, debajo.
- Logos en `assets/sponsors/`: `amplify-icon.svg`, `cl-icon-light.svg` (usados), más `cl-icon-dark.svg` y las marcas sueltas `amplify-mark.svg`, `cl-mark-dark.svg`, `cl-mark-light.svg`. Están vectorizados a partir de las capturas; si tienes los SVG/PNG originales, reemplaza esos archivos con el mismo nombre y listo.
- Los enlaces están en `index.html` (busca `partner--amplify` y `partner--cl`).
