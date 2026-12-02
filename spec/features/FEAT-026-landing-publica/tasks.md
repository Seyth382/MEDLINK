# FEAT-026 — Tareas de la landing pública

**Estado** — 10 de 11 tareas completadas. Pendiente de revisión final del usuario.

**Fecha de preparación** — 2026-12-01.

**Fuentes** — [Especificación](spec.md) y [plan técnico](plan.md) aprobados el
2026-12-01. La preparación se autorizó con la [aprobación del plan](plan.md#5-aprobación-del-plan-y-autorización-de-tareas).

La [revisión técnica independiente de diseño](plan.md#6-revisión-técnica-independiente-del-diseño)
cerró sus dos observaciones el 2026-12-01.
La [actualización visual](plan.md#actualización-visual-del-2026-12-01) se
revisó el mismo día.

## 1. Portada, navegación y contenido

- [x] **T01 — Preparar los recursos visuales de la portada.** CA-04.

  Reutilizar la marca del repositorio y el JPEG de 1600 × 897 px entregado por
  el usuario. Revisar la foto a ancho de escritorio y su recorte vertical. Servir
  versiones acordes con su resolución desde la propia aplicación. Usar K2D
  local o los archivos web de Brother 1816 si están disponibles para el
  proyecto. Anotar la procedencia de los recursos y las diferencias con el PDF.

- [x] **T02 — Construir la portada y las secciones de la maqueta.** CA-02, CA-04 y CA-06. Depende de T01 para validar la composición final.

  Crear la vista adaptable con HTML semántico, encabezados, título de documento
  y estilos acotados a la portada. Incorporar la presentación con foto y marca,
  la comparación de documentos dispersos, el espacio para funcionalidades,
  los tres pasos, el bloque de control de información, la invitación final y el
  pie. Mostrar «Registrarse» y «Ya tengo cuenta» en la primera sección en móvil y
  escritorio. Incorporar tres enlaces de registro y dos de ingreso con sus
  destinos existentes. Reproducir los iconos de las tarjetas y los pasos, la
  flecha del botón de registro y los círculos del cierre. Aplicar los textos y
  enlaces del pie según la spec.

- [x] **T03 — Implementar las cuatro pestañas y las demostraciones.** CA-03, CA-05 y CA-06. Depende de T02.

  Usar contenido local y estado de selección con «Organiza tus documentos»
  como pestaña inicial. Incorporar paneles de documentos, historial, resumen
  de salud y compartición, además de la ilustración del aporte en el bloque
  de control. Añadir los iconos de las pestañas y el panel. Etiquetar las
  demostraciones junto a cada vista y representar sus interruptores y acciones
  como elementos informativos, con los estados descritos en texto. Asociar
  pestañas y paneles y aplicar el recorrido con clic, flechas, Inicio, Fin y
  Tab definido en el plan.

- [x] **T04 — Integrar la landing como entrada principal.** CA-01 y CA-02. Depende de T02.

  Montar la misma vista de `/` con comprobación pendiente, visitante, error y
  sesión activa. Retirar la redirección de la raíz y conservar el ciclo de
  `useAccess` entre pantallas. Enlazar a `/registro` y `/ingresar`, que resuelven
  una sesión activa mediante sus mecanismos de acceso. Añadir los fragmentos
  `#funcionalidades` y `#como-funciona`. Al navegar desde otra pantalla,
  actualizar el título y enfocar el encabezado principal o el de la sección
  indicada por un fragmento válido. Resolver la apertura directa con fragmento
  y enfocar el destino al activar un enlace interno.

## 2. Verificación y entrega

- [x] **T05 — Probar la ruta de entrada y los accesos a la aplicación.** CA-01 y CA-02. Depende de T03 y T04.

  Actualizar las expectativas de `App` para `/`. Cubrir una comprobación
  pendiente, resuelta como visitante, fallida y resuelta con sesión activa, con
  portada visible y URL estable. Verificar que confirmar sesión conserva el
  panel elegido y el foco de la portada. Comprobar los cinco accesos, el ingreso
  exitoso, la redirección desde los formularios con sesión activa y las
  protecciones existentes de las rutas privadas.

  Con sesión activa, pulsar «Volver al inicio» desde la pantalla desconocida y
  comprobar `/`, el título y el foco en el encabezado principal. Iniciar un
  envío de acceso desde un formulario abierto desde la portada y usar Atrás
  antes de recibir la respuesta. Al resolverse, comprobar que `/` y la portada
  se mantienen, que no aparece identidad ni aviso tardío y que solo se hizo un
  POST.

- [x] **T06 — Probar la interacción y el aislamiento de las demostraciones.** CA-03 y CA-05. Depende de T03.

  Ejercitar las cuatro selecciones con puntero y teclado, comprobar foco y
  selección, etiquetas de demostración y asociación con el panel visible.
  Verificar que los interruptores y las acciones ilustradas quedan fuera del
  recorrido de teclado y que pulsarlos deja el ejemplo en el mismo estado.
  Comprobar que los iconos redundantes con texto no duplican su lectura.
  Registrar las solicitudes iniciadas por una apertura directa o recarga de `/`
  y por el recorrido de las demostraciones, con y sin sesión. Las únicas
  llamadas de API en ese recorrido son las lecturas existentes de autenticación.
  Las demostraciones funcionan también con la API indisponible.

- [x] **T07 — Verificar el recorrido en Chromium y contrastar la maqueta.** CA-01 a CA-06. Depende de T01 a T06 y del build de T08 para preview.

  Probar a 360 y 1280 px en desarrollo y preview con una cuenta ficticia y una
  falla de sesión simulada. Verificar entrada y recarga de `/` con y sin sesión,
  registro, ingreso y la llegada a Inicio. Comprobar los destinos de enlaces,
  apertura directa con fragmento, Atrás y Adelante, título y foco. Incluir el
  regreso a `/` desde una página desconocida con sesión activa. Revisar
  composición, foto, recorte, iconos, demostraciones, cierre, contraste,
  legibilidad, ancho y texto respecto del PDF actualizado y las capacidades
  del producto. Guardar capturas con datos ficticios.

- [x] **T08 — Ejecutar los controles del frontend.** Depende de T05 y T06.

  Ejecutar `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` y
  `pnpm build` en el entorno del proyecto. Registrar resultados y limitaciones.

- [x] **T09 — Actualizar documentación y reunir la evidencia.** Depende de T07 y T08.

  Registrar la regla vigente para `/` en la documentación de navegación con
  referencia a FEAT-026. Actualizar el roadmap y el changelog según el estado
  alcanzado. Vincular resultados, capturas, entorno y diferencias visuales.

- [x] **T10 — Completar la revisión técnica de implementación.** Depende de T09.

  Delegar a `technical-reviewer` la revisión del código, las pruebas y la
  evidencia. Registrar el informe y verificar las correcciones que correspondan
  antes de entregar al usuario para revisión final.

- [ ] **T11 — Registrar la revisión final del usuario.** Depende de T10, TA08, TV02 y TV04.

  Presentar el recorrido verificado de la landing. Registrar la decisión del
  usuario y el cierre cuando lo apruebe. Comprobar CA-01, CA-02, CA-04 a CA-06
  y los tres criterios del carrusel CA-A01 a CA-A03.

## 3. Aprobación y autorización de implementación

El 2026-12-01 el usuario respondió «apruebo, implementa» a la solicitud de
aprobación de las tareas actualizadas. Quedaron autorizadas la implementación
y la verificación de la landing con el PDF actualizado y el JPEG entregado.

## 4. Evidencia de implementación

Los [resultados y capturas](../../../docs/evidence/FEAT-026/README.md)
documentan la cobertura de CA-01 a CA-06. Pasaron análisis estático, formato,
tipos, las 407 pruebas de frontend y la compilación. En Chromium se verificó
la portada en desarrollo y preview a 360 y 1280 px, y los recorridos de
registro e ingreso con Django y PostgreSQL aislados.

## 5. Revisión técnica independiente de implementación

El 2026-12-01, `technical-reviewer` revisó el SDD aprobado, el código, las
pruebas y la evidencia de la rama con base `58beefb`. La revisión por lectura
identificó dos observaciones de accesibilidad.

| Hallazgo | Severidad | Tratamiento y comprobación |
| --- | --- | --- |
| FEAT026-C01. Con colores forzados, la pestaña activa podía perder su diferencia visual al pasar el foco al panel. | Baja | Se subrayó la etiqueta seleccionada. Chromium confirmó que el subrayado distingue la pestaña al enfocar el panel, con colores forzados. |
| FEAT026-C02. Al volver con Atrás desde el formulario enlazado en el cierre, el encabezado enfocado podía quedar fuera del área visible. | Media | La portada centra el encabezado tras la restauración del desplazamiento, si conserva el foco. Chromium confirmó que Atrás desde el formulario deja el encabezado completo dentro del área visible. |

El seguimiento del mismo día confirmó ambas observaciones resueltas en el
código y en la evidencia de Chromium. El revisor confirmó la prioridad de los
fragmentos y la estabilidad de la portada al revalidar la sesión.

## 6. Tareas del ajuste de carrusel y mascota

La [revisión independiente del ajuste](plan.md#revisión-técnica-independiente-del-ajuste)
confirmó resueltas dos observaciones de diseño el 2026-12-01.

**Estado del ajuste** — 8 de 8 tareas del ajuste completadas. Pendiente de revisión final en T11.

**Fuentes** — [Alcance](spec.md#7-ajuste-de-carrusel-y-mascota-en-revisión-final) y
[plan del ajuste](plan.md#7-plan-del-ajuste-de-carrusel-y-mascota) aprobados el
2026-12-01. La revisión final de la landing se registra en T11.

- [x] **TA01 — Preparar los recursos de la mascota.** CA-A03.

  Preparar a partir de los dos PNG entregados versiones WebP locales con
  transparencia y dimensiones adecuadas para móvil y escritorio. Registrar
  la procedencia y verificar que ambas poses se distinguen al tamaño de uso.

- [x] **TA02 — Implementar la presentación y los controles del carrusel.** CA-A01 y CA-A03. Depende de TA01 para comprobar la composición final.

  Añadir el saludo de la mascota junto al título y la pose con carpeta en la
  primera tarjeta. Mostrar el mensaje acordado como texto. Reutilizar los
  cuatro contenidos y sus demostraciones en el orden de la especificación.
  Mostrar una tarjeta a la vez. La entrega inicial ubicó «Anterior»,
  «Siguiente» y la posición antes del contenido. TV01 recoge su disposición
  actual. Anunciar título y posición al cambiar. Mantener los
  botones accesibles con Tab, Enter y Espacio, y permitir flechas izquierda
  y derecha desde los controles. Conservar el foco en el botón utilizado.
  Mantener el ancla `#funcionalidades` con su foco en el encabezado.

- [x] **TA03 — Implementar el deslizamiento táctil.** CA-A02. Depende de TA02.

  Reconocer en la superficie de la tarjeta un deslizamiento horizontal y
  mover una posición en la dirección correspondiente al terminar el gesto.
  Descartar gestos cortos, verticales, cancelados o con varios dedos. Limpiar
  el contacto al terminar o perder su captura. Conservar desplazamiento
  vertical y zoom de la página según el plan.

- [x] **TA04 — Actualizar las pruebas del carrusel y la portada.** CA-A01 a CA-A03. Depende de TA02 y TA03.

  Comprobar tarjeta inicial, orden, vuelta por los extremos y demostraciones.
  Probar los botones y las flechas, el anuncio de título y posición, el foco
  durante el cambio y los gestos aceptados y descartados. Verificar que las
  poses y el mensaje aparecen en sus respectivas ubicaciones. En `App`,
  comprobar que la revalidación mantiene una tarjeta distinta de la inicial,
  y que los enlaces con `#funcionalidades` enfocan el título correspondiente.

- [x] **TA05 — Ejecutar los controles del frontend.** CA-A01 a CA-A03. Depende de TA04.

  Ejecutar lint, comprobación de formato y tipos, suite y build con los
  comandos del plan. Registrar resultados y limitaciones.

- [x] **TA06 — Verificar el recorrido y el diseño en Chromium.** CA-A01 a CA-A03. Depende de TA03 y TA05.

  Revisar el carrusel a 360 y 1280 px. Comprobar el teclado, los botones,
  la legibilidad, el foco y la ubicación de ambas poses. Confirmar que el
  mensaje se puede leer mientras cargan las ilustraciones. Ejecutar gestos
  horizontales en ambos sentidos, desplazamiento vertical y contactos cortos,
  múltiples o cancelados. Separar dos dedos sobre la tarjeta y comprobar
  que aumenta la escala visible y permanece la misma tarjeta. Guardar
  resultados y capturas.

- [x] **TA07 — Actualizar documentación y evidencia.** CA-A01 a CA-A03. Depende de TA05 y TA06.

  Registrar el estado en el roadmap, actualizar el changelog y enlazar las
  capturas y evidencias de los tres criterios del ajuste.

- [x] **TA08 — Completar la revisión de la implementación del ajuste.** Depende de TA07.

  Delegar la revisión del código, pruebas y evidencia a `technical-reviewer`.
  Registrar el informe y la comprobación de los hallazgos resueltos en estas
  tareas antes de la revisión final de la landing en T11.


### Autorización del ajuste

El 2026-12-01 el usuario respondió «apruebo, implementa» a la solicitud de
aprobación de las tareas del carrusel y la mascota. Autorizó implementar
y verificar el ajuste.

### Evidencia del ajuste

Pasaron los controles del frontend y el recorrido en Chromium con teclado y
entrada táctil. Las [capturas y los resultados de CA-A01 a CA-A03](../../../docs/evidence/FEAT-026/README.md#ajuste-de-carrusel-y-mascota)
incluyen el zoom sobre la tarjeta, la revalidación de sesión y la lectura
del saludo durante la carga de las imágenes.

### Revisión técnica de la implementación del ajuste

El 2026-12-01, `technical-reviewer` contrastó el código, las pruebas y la
evidencia con el diseño aprobado. La revisión por lectura identificó
FEAT026-IA01, de severidad baja. Un segundo dedo iniciado fuera de la
tarjeta podía dejar activo el primer gesto y hacer avanzar el carrusel.

La prueba de regresión reprodujo el avance de «1 de 4» a «2 de 4». El
carrusel ahora detecta el contacto adicional en cualquier punto de la
página e invalida el gesto. La comprobación táctil en Chromium confirmó la
tarjeta estable al mover dos dedos en paralelo con el segundo en el margen.
El 2026-12-02, el revisor confirmó el hallazgo resuelto y pasaron las 411
pruebas de frontend, los controles de formato y tipos y la compilación.

## 7. Disposición visual del carrusel

El 2026-12-02 el usuario solicitó aplicar a los controles la disposición de su
primera captura. La especificación y el plan incorporan esta revisión visual.

- [x] **TV01 — Integrar flechas e indicadores en la tarjeta.** CA-A01 y CA-A02.

  Ubicar las flechas en los laterales y las cuatro barras de posición al pie
  de la tarjeta. Verificar el indicador activo, los nombres accesibles, el
  teclado y el gesto táctil. Inspeccionar el espacio y el foco de las flechas
  en móvil y escritorio. Comprobar que se puede recorrer todo el carrusel al
  pulsar varias veces en el mismo punto de «Siguiente». Ejecutar los controles
  del frontend y guardar capturas del ajuste.

- [x] **TV02 — Revisar el ajuste visual y registrar su evidencia.** Depende de TV01.

  Registrar los resultados, actualizar el roadmap y las capturas, y completar
  la revisión técnica del código y la evidencia antes de T11.

### Evidencia y revisión de la disposición

`technical-reviewer` revisó el ajuste por lectura el 2026-12-02. La prueba de
Chromium confirmó que, a 1280 px, la flecha «Siguiente» se movía 34 px al
variar la altura de la tarjeta. La corrección fija su posición para cada
ancho. Se comprobó un ciclo de cuatro clics en las mismas coordenadas a
360, 720 y 1280 px. TA02 documenta la disposición original como antecedente
y TV01 registra la vigente. El revisor dio por resueltos FEAT026-V01
(severidad media) y FEAT026-V02 (baja).

La repetición final pasó las 411 pruebas, lint, formato, tipos y build.
[Recorrido y capturas](../../../docs/evidence/FEAT-026/README.md#disposición-visual-del-carrusel).

### Deslizamiento entre tarjetas

El usuario solicitó el efecto visual de deslizamiento el 2026-12-02.

- [x] **TV03 — Añadir y verificar la transición del carrusel.** CA-A01 y CA-A02.

  Verificar avance, retroceso, vueltas en extremos, clics consecutivos,
  gestos táctiles y cambio inmediato con movimiento reducido. Confirmar
  que se conserva el foco y se anuncia únicamente la tarjeta activa.

- [x] **TV04 — Revisar la transición y registrar la evidencia.** Depende de TV03.

  Registrar verificación del frontend, evidencia de Chromium y resultado de
  revisión técnica independiente antes de T11.

`technical-reviewer` revisó el componente, los estilos y la evidencia el
2026-12-02. F26-D01 (baja) quedó resuelto. Al activar movimiento reducido
durante la transición, se retira la tarjeta saliente y se conserva la posición.
Chromium confirmó a 360 y 1280 px que la animación no se reinicia al restaurar
el movimiento. El revisor no reportó otros hallazgos. Pasaron 411 pruebas,
lint, formato, tipos y build.
[Evidencia de la transición](../../../docs/evidence/FEAT-026/README.md#transición-horizontal-del-carrusel).
