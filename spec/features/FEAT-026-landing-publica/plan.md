# FEAT-026 — Plan técnico de la landing pública

**Estado** — Plan técnico aprobado por el usuario.

**Fecha de preparación** — 2026-12-01.

**Base** — [Especificación aprobada por el usuario](spec.md).

**Aprobación** — Usuario, 2026-12-01. Véase la sección 5.

## 1. Entrada pública y sesión

Registrar la landing como elemento de la ruta `/` en `App`, a ancho completo
con sus propios elementos `main` y `footer`. Retirar el caso `entry` de
`SessionPage`. Renderizar la misma portada en los cuatro estados de `useAccess`
para que una comprobación pendiente, fallida o exitosa preserve la pestaña,
el foco y el desplazamiento. Mantener el coordinador montado al navegar entre
pantallas para conservar el ciclo de comprobación y reconciliación existente.

En la primera sección poner «Registrarse» y «Ya tengo cuenta» como enlaces
del router a `/registro` y `/ingresar`. Dejar visibles ambos accesos junto
al mensaje inicial en móvil y escritorio. Al abrir los formularios, las
comprobaciones de acceso existentes muestran el formulario al visitante o
redirigen una sesión confirmada a `/inicio` con `replace`. Tras un ingreso
exitoso, `useAccess` abre `/inicio`. Las rutas privadas comprueban su propio
acceso al abrirse directamente.

Usar fragmentos para «Conocer MEDLINK» (`#funcionalidades`) y «¿Cómo funciona?»
(`#como-funciona`). Al llegar desde otra pantalla de la app a `/` sin un
fragmento válido, actualizar el título y enfocar el encabezado principal de la
landing. Un fragmento válido tiene prioridad. Resolver su destino tras montar
la vista y enfocar el encabezado de la sección al entrar con ese fragmento o
al activar el enlace correspondiente. Los cambios de estado de sesión
conservan el foco y la selección en la portada. Las demostraciones usan
contenido local y los componentes públicos reciben únicamente los datos de
presentación.
La comprobación de sesión del coordinador puede ejecutarse en segundo plano.
Vite sirve la portada y los formularios con la resolución de documentos y el
proxy del proyecto. [Composición de rutas](../../../src/frontend/src/app/App.tsx)
· [Control de sesión](../../../src/frontend/src/features/auth/useAccess.ts)
· [Vite](../../../src/frontend/vite.config.ts)

## 2. Composición, recursos y contenido

Crear la vista en `src/frontend/src/features/landing/` con HTML semántico y
estilos de alcance local. Darle un `h1` con el nombre de MEDLINK y encabezados
por sección. Usar enlaces para navegar y botones para cambiar de pestaña.
Conservar la foto a ancho completo con contraste sobre el mensaje, el orden de
secciones, las dos tarjetas comparativas, los paneles de demostración, los tres
pasos y el cierre azul. En móvil, apilar las tarjetas y darle a cada enlace o
pestaña espacio suficiente para su texto y foco. Asegurar la legibilidad de la
portada con una base de color para la carga o ausencia de la imagen.

Reutilizar la marca y K2D locales. Aplicar los colores de la maqueta dentro de
la landing. Usar el JPEG de consulta de 1600 × 897 píxeles entregado por
separado, con recorte adaptable y versiones acordes con su resolución. Servir
la fotografía desde la aplicación. Usar archivos web de Brother 1816 si se
dispone de ellos para el proyecto. La revisión visual dejará constancia del
recorte y de las diferencias de tipografía.
[Recursos visuales compartidos](../../../src/frontend/src/shared/assets/README.md)

Reproducir los iconos de las tarjetas comparativas, pestañas, panel y etiquetas
de pasos, la flecha de «Crear mi cuenta y comenzar» y los círculos de fondo del
cierre. El texto visible identifica la información y el destino de cada
acción. Los iconos que acompañan ese texto son decorativos para tecnologías de
asistencia.

Construir las demostraciones como contenido de la página. Etiquetarlas como
«Demostración» junto a cada vista y presentar los ejemplos en texto legible.
Representar los interruptores y las acciones de los aportes con elementos
informativos fuera del orden de tabulación. Dar a los estados de ejemplo una
descripción legible.
Aplicar los ajustes de contenido de la especificación y añadir los enlaces de
Privacidad y Términos cuando cuenten con destinos oficiales aprobados.

## 3. Pestañas de funcionalidades

La vista inicial muestra «Organiza tus documentos». Las cuatro pestañas usan
estado local y contenido disponible desde el montaje. Usar `tablist`, `tab` y
`tabpanel`, con cada pestaña y panel identificados entre sí. Las flechas
izquierda y derecha recorren y activan las pestañas, con retorno al otro
extremo. Inicio y Fin saltan a la primera o última pestaña. Tab entra en la
pestaña activa y permite seguir al panel visible. La
selección y el foco tienen indicadores distinguibles. [Patrón de pestañas de
WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

## 4. Verificación prevista

Usar las versiones fijadas por el [manifiesto](../../../src/frontend/package.json)
y el [lockfile](../../../src/frontend/pnpm-lock.yaml). La implementación se
resuelve con React, React Router, TypeScript, Vite y CSS del proyecto.

| Criterios | Comprobación prevista |
| --- | --- |
| CA-01, CA-05 | Ajustar las expectativas de entrada a `/` en las pruebas de `App`. Confirmar portada visible y URL estable con comprobación pendiente, respuesta sin sesión, error y sesión válida. Al resolverse una comprobación, mantener la interacción pública y verificar mediante la red que la portada y los paneles trabajan con datos locales incluso con sesión activa. Conservar las pruebas de entrada directa a rutas privadas. |
| CA-02, CA-03 | Cubrir los tres enlaces de registro, los dos de ingreso y el cambio de panel con puntero y teclado. Verificar los formularios sin sesión, el ingreso exitoso a Inicio y el recorrido con sesión activa desde la portada a Inicio por elección del usuario. Probar el retorno desde una página desconocida a `/` con sesión activa, el regreso a `/` durante un envío de acceso y la estabilidad de la pantalla ante la respuesta tardía. Comprobar en Chromium fragmentos, apertura directa con fragmento, recarga, Atrás y Adelante, título y foco. |
| CA-04, CA-06 | Contrastar la portada con el PDF actualizado a 360 y 1280 px. Revisar la foto entregada, el recorte, el texto y el foco sobre la imagen, los iconos, el cierre, la legibilidad, el ancho, los enlaces del pie y que las demostraciones describan funciones disponibles. Guardar evidencia visual con datos ficticios. |

Ejecutar `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` y
`pnpm build` mediante el entorno del proyecto. Realizar el recorrido de
navegación en desarrollo y preview, con una cuenta ficticia en el backend
aislado y con una interrupción simulada de las lecturas de autenticación.
Registrar los resultados y enlazar la actualización de la ruta de entrada en
la documentación de navegación cuando se entregue la implementación.
[Controles integrados del proyecto](../../../README.md#controles-integrados)

La revisión técnica independiente de diseño se realiza con la especificación,
el plan y las tareas disponibles, antes de la aprobación para implementar.
[Guía de revisión técnica](../../../docs/development/technical-review.md)

## 5. Aprobación del plan y autorización de tareas

El 2026-12-01 el usuario respondió «si» a «¿Apruebas el plan actualizado para
que prepare las tareas?». Quedó aprobado el plan que define `/` como portada
para cualquier visitante y autorizada la preparación de las [tareas](tasks.md).

## 6. Revisión técnica independiente del diseño

El 2026-12-01, `technical-reviewer` contrastó los tres documentos con la
constitución, FEAT-004 y el código y las pruebas de navegación y sesión, sobre
la rama `codex/FEAT-026-landing-publica` con base `58beefb`. La revisión fue
por lectura. Las pruebas y los recorridos de aplicación corresponden a la
implementación.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| FEAT026-D01. Al volver a `/` desde otra pantalla sin fragmento faltaba definir el destino del foco. | Media | El plan prioriza el encabezado del fragmento o enfoca el título de la portada al navegar desde otra pantalla. T04, T05 y T07 verifican foco, título y permanencia en `/` desde la página desconocida, con sesión activa. |
| FEAT026-D02. Faltaba comprobar el regreso a la portada durante un envío de acceso. | Baja | T05 cubre la respuesta tardía tras volver a `/`, con portada estable, ausencia de identidad o aviso tardío y un único POST. |

En el seguimiento del 2026-12-01, `technical-reviewer` confirmó ambas
observaciones resueltas en diseño y la viabilidad del control de red de T06.
Los controladores privados acotan las lecturas automáticas a sus propias
pantallas. En una carga directa de `/`, las llamadas de API que corresponden
al diseño son las lecturas del coordinador de sesión. El seguimiento no
identificó otros hallazgos ni decisiones humanas de diseño indispensables.

### Actualización visual del 2026-12-01

El usuario entregó `landing_medlink_nuevo.pdf` y la foto de portada en
`WhatsApp Image 2026-12-01 at 18.47.58.jpeg`. Se verificaron las dimensiones
del JPEG y que el texto seleccionable del PDF coincide con la versión anterior.
La comparación visual confirmó los iconos, los interruptores de demostración
y la decoración del cierre. `technical-reviewer` comprobó por lectura su
cobertura en CA-04, CA-05 y T01–T03, T06 y T07. La revisión mantuvo las
conclusiones previas sobre rutas y sesión. T06 incluye ahora una comprobación
con puntero de que los interruptores ilustrativos permanecen en el estado de
ejemplo.

## 7. Plan del ajuste de carrusel y mascota

**Estado del ajuste** — Plan del ajuste aprobado por el usuario el 2026-12-01.

**Base** — [Alcance del ajuste aprobado](spec.md#7-ajuste-de-carrusel-y-mascota-en-revisión-final).

Las secciones 2 a 4 registran las pestañas y las verificaciones de la entrega
inicial. Para el ajuste de funcionalidades, esta sección define los controles,
la semántica y las comprobaciones aplicables al carrusel.

### Composición y navegación

Adaptar `LandingFeatures` y los estilos locales de la landing. Reutilizar las
cuatro funciones con su orden, iconos, textos y ejemplos. Renderizar la tarjeta
activa a partir de un índice almacenado en el componente. Los botones
«Anterior» y «Siguiente» avanzan una posición, con regreso al extremo opuesto
al continuar desde la primera o la última. Las flechas se muestran junto a
los laterales y la posición se representa con cuatro barras bajo el contenido.
El enlace «Conocer MEDLINK»
mantiene el destino `#funcionalidades` y enfoca el encabezado de la sección.
La comprobación de sesión puede actualizarse en segundo plano mientras el
carrusel conserva su tarjeta y su foco.
[Componente actual](../../../src/frontend/src/features/landing/LandingFeatures.tsx) ·
[Portada y navegación interna](../../../src/frontend/src/features/landing/LandingPage.tsx)

Identificar el carrusel con el título de la sección y la tarjeta con su propio
encabezado. Un mensaje anunciado al cambiar de tarjeta combina su título y
posición. El orden de Tab sigue el orden de los controles. Activarlos con
Enter, Espacio o puntero conserva el foco en el botón utilizado. Las flechas
izquierda y derecha también cambian la tarjeta cuando el foco está en esos
controles. [Patrón de carrusel de WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)

### Deslizamiento y recursos visuales

Reconocer gestos táctiles dentro de la tarjeta usando eventos de puntero.
Registrar el origen y la identidad del contacto y cambiar una sola tarjeta
al soltar si el recorrido supera una distancia mínima y predomina el eje
horizontal. Descartar gestos cancelados o con más de un dedo y limpiar el
contacto al terminar o perder la captura. Aplicar `touch-action: pan-y pinch-zoom`
en la tarjeta para conservar el desplazamiento vertical y el zoom táctil del
navegador.
[Eventos de puntero](https://www.w3.org/TR/pointerevents3/#the-touch-action-css-property) ·
[Compatibilidad de comportamientos táctiles](https://compat.spec.whatwg.org/)

Usar las dos imágenes de 1199 × 1312 px y fondo transparente entregadas por
el usuario. La pose que saluda acompaña el texto de presentación junto al
encabezado. La pose con carpeta acompaña la tarjeta de documentos. Generar
versiones WebP locales con transparencia y dimensiones proporcionales a su
tamaño de uso. Reservar espacio para las imágenes desde el render y apilar
imagen y texto al estrecharse el ancho. Mantener la explicación como texto
HTML visible y usar textos alternativos breves para identificar ambas poses.

### Verificación prevista

| Criterio | Comprobación |
| --- | --- |
| CA-A01 | Actualizar las pruebas que esperan pestañas. Cubrir tarjeta inicial, navegación en ambos sentidos, vueltas en los extremos, actualización del anuncio y permanencia del foco. Comprobar en `App` que se conserva la tarjeta al resolverse una comprobación de sesión y que el fragmento enfoca la sección. |
| CA-A02 | Probar en Chromium el gesto horizontal en ambos sentidos con entrada táctil, el desplazamiento vertical y el descarte de un gesto corto, cancelado o múltiple. Separar dos dedos sobre la tarjeta y confirmar que aumenta la escala visible y permanece la misma tarjeta. Revisar ancho, controles y foco a 360 y 1280 px. |
| CA-A03 | Verificar las dos poses, el mensaje visible, la demostración propia por tarjeta y la disponibilidad del texto mientras cargan las imágenes. Inspeccionar el render y guardar capturas de móvil y escritorio. |

Ejecutar `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` y
`pnpm build` en el entorno del proyecto. La revisión técnica de diseño se
realiza cuando estén disponibles las tareas del ajuste. [Controles integrados](../../../README.md#controles-integrados)

### Aprobación del plan del ajuste

El 2026-12-01 el usuario respondió «si» a «¿Apruebas el plan para que prepare
las tareas?». Se aprobó el plan de carrusel y mascota y se autorizó preparar
las [tareas del ajuste](tasks.md#6-tareas-del-ajuste-de-carrusel-y-mascota).

### Revisión técnica independiente del ajuste

El 2026-12-01, `technical-reviewer` contrastó la especificación, el plan y
las ocho tareas del ajuste con la constitución y la portada actual. La
revisión fue por lectura sobre `codex/FEAT-026-landing-publica`, base `58beefb`.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| FEAT026-DA01. El SDD conservaba instrucciones de pestañas y el criterio CA-03 junto al nuevo carrusel. | Media | El alcance identifica qué reemplaza el carrusel y qué criterios se aplican a la revisión final. El plan conserva el registro de la entrega inicial y especifica el comportamiento del ajuste en la sección 7. T11 cita los criterios vigentes. |
| FEAT026-DA02. Las comprobaciones de varios contactos cubrían la estabilidad de tarjeta sin verificar el zoom táctil. | Baja | El plan y TA06 incluyen un gesto de zoom sobre la tarjeta y comprueban el cambio de escala visible con la misma tarjeta activa. |

En el seguimiento del mismo día, `technical-reviewer` confirmó por lectura
que ambas observaciones quedaron resueltas en el diseño.

### Presentación visual solicitada el 2026-12-02

Integrar los botones con flechas laterales alrededor de la tarjeta y
reservar espacio para que no cubran el texto ni los ejemplos. Con cada ancho
de pantalla, las flechas mantienen la posición al cambiar de tarjeta. En
pantalla estrecha se acercan al encabezado. Las barras inferiores indican
la posición con color y grosor y el estado accesible anuncia posición y
título. Los botones conservan sus nombres accesibles y su orden de tabulación.

Aplicar una transición horizontal breve al contenido al cambiar de tarjeta.
La vista activa conserva su encabezado y el anuncio de posición. La tarjeta
saliente se usa durante la transición y permanece fuera de la navegación y el
árbol de accesibilidad. Los controles laterales e indicadores se muestran
fuera del área de movimiento. Con movimiento reducido, el
contenido se actualiza de inmediato. Comprobar navegación consecutiva,
dirección en ambos sentidos e interacción táctil en móvil.
