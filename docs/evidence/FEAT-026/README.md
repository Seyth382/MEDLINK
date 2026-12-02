# FEAT-026 — Evidencia de la landing pública

Verificación del 2026-12-01 en el proyecto Docker aislado `medlink-feat026`,
con una base PostgreSQL nueva y cuentas ficticias. El frontend usa Node
24.22.1 y pnpm 12.15.0.

## Controles del frontend

Pasaron `pnpm lint`, `pnpm format:check`, `pnpm typecheck`,
`pnpm test --maxWorkers=2 --reporter=dot` y `pnpm build`.
La suite final pasó **407 pruebas en 20 archivos**. La ejecución inicial en
paralelo detectó tres escenarios de prueba que aún esperaban una redirección
desde `/` y dos esperas agotadas en pantallas privadas. Los tres escenarios
ahora pasan por el enlace «Ya tengo cuenta» y la suite completa terminó
correctamente con dos procesos. Vite mantiene el aviso de tamaño del paquete
principal, de 534 kB minificados.

## Recorrido de navegador

Chromium 158.0.8127.18 en desarrollo y preview de la compilación. Se comprobó
la portada a 360 × 800 y 1280 × 800, con los dos accesos visibles al cargar
y sin desplazamiento horizontal. El navegador eligió la foto de 900 px en
móvil y la de 1600 px en escritorio.

| Criterio | Resultado |
| --- | --- |
| CA-01 | Con y sin sesión se abrió `/`. Una sesión confirmada dejó visible la portada. Una falla simulada de las lecturas de autenticación dejó operables los enlaces y paneles. Los formularios conservaron su aviso de sesión. |
| CA-02 | Las pruebas cubrieron los cinco enlaces de acceso. En Chromium se registró una cuenta real de prueba, se inició sesión y se llegó al Inicio privado. Con la cuenta activa, «Ya tengo cuenta» abrió Inicio desde la portada. El enlace desde una página desconocida volvió a `/` con título y foco en la portada. Se comprobaron los fragmentos, Atrás, Adelante y la recarga con fragmento. |
| CA-03 | Se recorrieron los cuatro paneles con puntero, flechas, Inicio, Fin y Tab. Solo la pestaña activa fue una parada de Tab y su panel mostró la etiqueta «Demostración». |
| CA-04 | Se comparó la composición con el PDF actualizado y se revisaron la foto, los iconos, la distribución adaptable, la legibilidad y el foco. |
| CA-05 | En visitas directas y al recorrer la portada las solicitudes de API se limitaron a las lecturas de autenticación. Las pruebas cubrieron los interruptores ilustrativos y una respuesta tardía de ingreso al volver a `/`, con un solo envío. |
| CA-06 | Se comprobaron los enlaces de sección y de acceso. Las vistas usan ejemplos ficticios de las funciones disponibles. Privacidad y Términos quedan previstos para cuando existan sus destinos oficiales. |

## Seguimiento de accesibilidad

En Chromium a 360 × 800, abrir «Iniciar sesión» desde el bloque final y
volver con Atrás deja el foco en el encabezado principal, dentro del área
visible. Con la emulación de colores forzados, seleccionar «Resumen de
salud» y pasar el foco al panel conserva el subrayado de la pestaña activa.

## Maqueta y recursos visuales

Se usó el JPEG de 1600 × 897 px entregado por el usuario junto al PDF
actualizado. La [foto de escritorio](../../../src/frontend/src/features/landing/assets/consulta.jpg)
coincide byte a byte con el archivo recibido. La [versión para móvil](../../../src/frontend/src/features/landing/assets/consulta-900.jpg)
se obtuvo con `sips -Z 900` y mide 900 × 504 px. La marca y K2D se toman de
los [recursos visuales del proyecto](../../../src/frontend/src/shared/assets/README.md).
La tipografía de la implementación es K2D.

[Captura a 360 px](portada-360.jpg) · [Captura a 1280 px](portada-1280.jpg).

## Ajuste de carrusel y mascota

Verificación del 1 y 2 de diciembre de 2026. Pasaron ESLint, Prettier, tipos,
**411 pruebas en 20 archivos** y el build de Vite. Vite informó un aviso
de tamaño del paquete principal de 535,67 kB minificados. Las pruebas de portada comprueban que la
sesión se puede revalidar con otra tarjeta activa y que se conserva el foco.

| Criterio | Resultado |
| --- | --- |
| CA-A01 | Chromium confirmó el enfoque del encabezado al pulsar «Conocer MEDLINK», la navegación por botones con Tab, Enter, Espacio y flechas, el orden de las cuatro tarjetas y el retorno entre extremos. Las pruebas comprueban el nombre anunciado, el indicador y el foco estable. |
| CA-A02 | Chromium 158 a 360 × 800, con entrada táctil emulada, avanzó y retrocedió con un deslizamiento horizontal. Los contactos cortos y cancelados conservaron la tarjeta. También permaneció activa al iniciar un segundo toque en el margen y mover ambos dedos en paralelo. El arrastre vertical desplazó la página. El pellizco sobre la tarjeta aumentó la escala de 1,00 a 1,46 con la misma tarjeta activa. Se revisó el diseño a 360 y 1280 px. |
| CA-A03 | Se comprobaron las dos poses, la ubicación del saludo y la pose con carpeta en la tarjeta de documentos. El saludo quedó legible durante una descarga de imágenes demorada. Las cuatro tarjetas presentan ejemplos ficticios marcados como «Demostración». |

La prueba de regresión confirmó el avance anterior al tocar con un segundo
dedo fuera de la tarjeta y comprobó la tarjeta estable tras la corrección.

Los PNG originales entregados por el usuario tienen 1199 × 1312 px. Los recursos
de la [mascota saludando](../../../src/frontend/src/features/landing/assets/mascota-saludo.webp)
y la [mascota con carpeta](../../../src/frontend/src/features/landing/assets/mascota-documentos.webp)
son WebP locales de 480 × 525 px con transparencia y pesos de 36 y 34 kB.

[Carrusel en móvil](carrusel-360.jpg) · [Carrusel en escritorio](carrusel-1280.jpg).

## Disposición visual del carrusel

Verificación del 2026-12-02 en Chromium 158.0.8127.18. Las dos flechas se
muestran en los laterales de la tarjeta y el indicador tiene cuatro barras
debajo de la demostración. La barra activa destaca por su grosor y color. El
anuncio accesible contiene la posición y el título de la tarjeta.

- A 1280 px se comprobó que ambas flechas quedan a media altura en los
  laterales y que sus áreas de 44 × 44 px quedan fuera del contenido.
- A 360 px las flechas se acercan al título, con área táctil de 44 × 44 px.
  Se verificaron el deslizamiento en ambos sentidos, el desplazamiento vertical y
  el pellizco de 1,00 a 1,46 con tarjeta estable.
- El recorrido por teclado pasó con Tab, Enter, Espacio y flechas. Al cambiar
  de tarjeta se conserva el foco en el botón utilizado. Las pruebas
  comprueban que hay cuatro barras y que se destaca solo la correspondiente
  a la tarjeta activa.
- A 360, 720 y 1280 px, cuatro clics en la misma coordenada de «Siguiente»
  recorrieron todo el carrusel y volvieron a la primera tarjeta. La prueba a
  1280 px había reproducido que el segundo clic se perdía al variar la
  altura de la tarjeta.

La suite final pasó 411 pruebas en 20 archivos, lint, formato y tipos. El
build terminó con el aviso de tamaño del paquete principal de 535,79 kB.

[Disposición lateral en móvil](carrusel-lateral-360.jpg) · [Disposición lateral en escritorio](carrusel-lateral-1280.jpg).

## Transición horizontal del carrusel

Verificación del 2026-12-02 en Chromium 158.0.8127.18 a 360 y 1280 px.
Al avanzar, la tarjeta nueva entra por la derecha y la anterior sale a la
izquierda. Al retroceder se invierte el recorrido, también cuando se pasa
entre la primera y la cuarta tarjeta. El foco permanece en la flecha usada y
la tarjeta saliente queda inerte y oculta para tecnologías de asistencia.
Con movimiento reducido la tarjeta cambia de inmediato. Al activar la
preferencia durante una transición, la tarjeta saliente se retira. Al
restaurar el movimiento, se conserva la posición y no se repite la animación.

Cuatro clics en el mismo punto recorrieron las tarjetas a 360, 720 y 1280 px.
Se verificaron la navegación por teclado y, a 360 px, los gestos táctiles,
el desplazamiento vertical y el pellizco. Pasaron lint, formato, tipos, 411
pruebas en 20 archivos y el build de Vite con el aviso de tamaño del paquete
principal.
