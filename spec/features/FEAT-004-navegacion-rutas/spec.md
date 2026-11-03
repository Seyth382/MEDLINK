# FEAT-004 — Navegación por rutas

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-01.
Última actualización: 2026-11-03.
Aprobación del documento completo: Usuario, 2026-11-01.
Autorización de implementación: Implementar y verificar la feature; tareas aprobadas por
el usuario el 2026-11-01 (registro en tasks.md, sección 10).
Decisión confirmada: Navegación por rutas, usuario, 2026-11-01.
Las URLs y reglas concretas quedaron aprobadas con la especificación completa.
Identificador ajustado por solicitud del usuario el 2026-11-01; la feature de
documentos se especificará cuando corresponda, sin identificador asignado ahora.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Problema y objetivo

Las pantallas de registro, ingreso y cuenta usan una misma URL y estado React.
Falta una estructura de navegación que permita abrir una pantalla directamente,
recargarla y utilizar Atrás/Adelante manteniendo coherencia con la sesión.

El primer recorrido por rutas permite crear cuenta, ir al ingreso,
iniciar sesión, llegar a un inicio privado básico y cerrar sesión. La migración
conservará el comportamiento de acceso ya implementado. Este inicio mostrará la
identidad y el estado de cuenta existentes; el resumen de salud y el diseño
completo del panel se especificarán con las funciones correspondientes.

## 2. Fuentes y base existente

- [ADR-001](../../../docs/decisions/ADR-001-navegacion-por-rutas.md): decisión
  confirmada de navegación por rutas y límites de esa confirmación.
- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): propósito, React/TypeScript,
  sesiones, permisos, protección de datos y documentación.
- [Roadmap](../../constitution/roadmap.md): preparar navegación antes de
  implementar documentos, conservando compatibilidad real diferida.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md) y su
  [cierre](../FEAT-003-identidad-acceso/tasks.md#16-revisión-final-y-cierre--2026-10-31):
  registro sin ingreso automático, sesiones, CSRF, errores y recuperación.
- [App actual](../../../src/frontend/src/app/App.tsx),
  [cliente de acceso](../../../src/frontend/src/features/auth/api.ts),
  [package.json](../../../src/frontend/package.json) y
  [configuración Vite](../../../src/frontend/vite.config.ts): no hay router
  instalado; las pantallas cambian mediante estado React y la API usa `/api/`.
- [AGENTS.md](../../../AGENTS.md): etapas SDD y aprobaciones requeridas.

La base se comprueba por lectura; esta preparación no ejecuta la aplicación ni
acredita nuevas pruebas de navegación.

## 3. Mapa del primer recorrido

| Ruta de interfaz | Pantalla o comportamiento | Acceso |
|---|---|---|
| `/` | Comprobar sesión y dirigir a `/inicio` o `/ingresar`. | Entrada general. |
| `/ingresar` | Formulario de ingreso existente. | Visitante sin sesión; cuenta autenticada va a `/inicio`. |
| `/registro` | Formulario de creación de cuenta existente. | Visitante sin sesión; cuenta autenticada va a `/inicio`. |
| `/inicio` | Inicio básico con identidad de cuenta, estado de sesión y cierre. | Cuenta activa con sesión válida comprobada. |
| Ruta de interfaz desconocida | «Página no encontrada», con enlace para volver a la entrada general. | Sin revelar información privada. |

Documentos, historial, perfil y colaboración definirán sus rutas al preparar
sus respectivas especificaciones. No se implementan ni se enlazan como
pantallas disponibles en esta feature.
Las rutas `/api/` conservan sus contratos y errores del backend.

## 4. Reglas de navegación y sesión

### Recorrido y URL

- La URL identifica la pantalla visible. Los enlaces entre ingreso y registro
  cambian la ruta; Atrás/Adelante vuelve a la pantalla correspondiente.
- Abrir un enlace directo o recargar una ruta conocida conserva su destino,
  sujeto a la comprobación de sesión. No depende de haber recorrido antes `/`.
- El registro exitoso lleva a `/ingresar` con confirmación; no inicia sesión.
  El ingreso exitoso lleva a `/inicio`; el cierre confirmado lleva a `/ingresar`.
- Las redirecciones de sesión y de `/` sustituyen la entrada actual del historial
  para evitar bucles. Los enlaces de navegación ordinarios permiten volver con
  Atrás. Los detalles del mecanismo se concretarán en el plan.
- Salir de un formulario descarta su contraseña y errores locales. Volver a él
  no reenvía solicitudes ni recupera contraseñas anteriores. Durante una escritura
  pendiente, se bloquea la navegación ofrecida por la aplicación; si se usa el
  navegador para salir, no hay reenvío y una respuesta tardía no cambia la nueva
  pantalla ni muestra datos de una sesión anterior.

### Protección y errores

- Al abrir o recuperar una pantalla privada, comprobar la sesión antes de mostrar
  la identidad. Sin sesión válida se dirige a `/ingresar`; con error de conexión
  se muestra estado incierto y una acción explícita para comprobar de nuevo.
  No se interpreta un fallo de conexión como un cierre confirmado.
- Cierre, vencimiento o cambio de cuenta retiran los datos privados anteriores.
  Volver con Atrás no permite recuperar una vista privada sin verificar la sesión;
  la reactivación de una página conservada por el navegador también debe cubrirse.
- Las rutas organizan la interfaz. La autorización de la API permanece en Django:
  escribir una URL o cambiar un identificador no concede permiso alguno.
- Conservar política de contraseñas, sesión absoluta de 12 horas, CSRF, cuotas,
  recuperación ante respuestas inciertas y ausencia de reintentos automáticos.
- No guardar contraseñas, tokens, contenido médico o correo de la cuenta en la URL.
  El destino tras ingresar será `/inicio`; los retornos dinámicos y parámetros
  de redirección quedan fuera de esta primera etapa.
- Una ruta de interfaz desconocida presenta un estado de página no encontrada.
  No debe convertir errores `/api/` ni recursos estáticos inexistentes en una
  pantalla válida de la aplicación. El plan concretará la resolución de rutas.

### Presentación

- Usar enlaces para navegar y botones para acciones, con etiquetas en español,
  foco y título de página acordes a la pantalla. Al cambiar de ruta, el foco
  permite identificar el nuevo contenido mediante teclado.
- Mantener el diseño adaptable y comprobar ingreso, registro, inicio y página
  no encontrada a 360 y 1280 px en el navegador integrado disponible.
- El inicio básico representa únicamente las funciones reales de la cuenta;
  no muestra datos clínicos de ejemplo ni accesos activos a funciones pendientes.

## 5. Fuera de alcance

- Carga y consulta de documentos, resumen de salud, historial, perfil, búsqueda,
  colaboración y paneles de personal; tampoco se diseña aquí su contenido final.
- Recuperación de cuenta, cambio de políticas de acceso, nuevas API o modelos,
  cambios del almacenamiento y migraciones de datos.
- Retornos dinámicos a cualquier URL, rutas administrativas o incorporación de
  servicios externos. La biblioteca de navegación se decidirá en el plan.
- Publicación y configuración de un alojamiento de producción. Windows y la
  matriz real de navegadores/teléfonos permanecen diferidas según el roadmap.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | `/` comprueba sesión y dirige al destino previsto; `/ingresar`, `/registro` y `/inicio` tienen URL y pantalla coherentes, accesibles desde enlaces de la aplicación. |
| CA-02 | Registro lleva al ingreso sin autenticar; ingreso lleva al inicio privado y cierre confirmado devuelve al ingreso. Se conserva el comportamiento de errores y recuperación de FEAT-003. |
| CA-03 | Apertura directa y recarga de cada ruta conocida funcionan en desarrollo y preview con el proxy API real, desde copia limpia en macOS, sin exigir visita previa a `/`. |
| CA-04 | Atrás/Adelante entre pantallas y redirecciones no produce bucles, reenvío de formularios ni discrepancia entre URL y pantalla. Salir durante una escritura no deja que una respuesta tardía cambie la nueva pantalla. |
| CA-05 | Visitante o sesión vencida no ve datos privados al abrir `/inicio`, recargar, volver con Atrás o reactivar una página conservada. Cierre y cambio de cuenta retiran la identidad previa; un fallo de comprobación muestra incertidumbre y permite recuperar. |
| CA-06 | Una cuenta autenticada que abre registro o ingreso llega a `/inicio`. La URL no contiene credenciales ni datos privados y no se admiten destinos externos aportados para redirigir. |
| CA-07 | Una ruta de interfaz desconocida muestra página no encontrada con salida a `/`; las API y recursos inexistentes conservan respuestas propias y no se interpretan como rutas válidas de interfaz. |
| CA-08 | Enlaces, formularios y acciones se recorren en español por teclado, con foco y título de página pertinentes; no hay desbordamiento a 360 y 1280 px, incluidos mensajes largos. |
| CA-09 | Pasan controles frontend/backend pertinentes y regresiones de acceso, sesiones, CSRF y cuotas en recursos aislados. El enrutamiento no modifica contratos API ni sustituye permisos del backend. |
| CA-10 | Documentación registra rutas, comportamiento, comandos reales y límites de comprobación; revisión independiente sin bloqueos críticos/altos pendientes y aprobación final del usuario antes del cierre. |

Los criterios están aprobados con la spec. Su evidencia de ejecución y límites
están en tasks.md; la revisión final y el cierre fueron aprobados por el usuario
el 2026-11-03 (sección 15 de tareas).

## 7. Decisiones y siguientes etapas

| Decisión | Estado |
|---|---|
| Adoptar navegación por rutas para la aplicación. | Confirmada por el usuario, 2026-11-01; alcance de la confirmación en ADR-001. |
| Rutas `/ingresar`, `/registro`, `/inicio`, entrada `/` y página no encontrada. | Aprobadas con la spec por el usuario, 2026-11-01. |
| Inicio básico con las capacidades de cuenta existentes; navegación antes de documentos. | Aprobado con la spec por el usuario, 2026-11-01; documentos se especificará cuando corresponda. |
| Redirecciones, historial, foco y tratamiento de formularios/sesión según la sección 4. | Aprobados con la spec por el usuario, 2026-11-01; mecanismo técnico en el plan. |

El usuario aprobó la especificación completa y solicitó preparar el plan el
2026-11-01. El [plan técnico](plan.md) deriva de esa aprobación y concreta
mecanismo de navegación y versiones/dependencias, integración
con estado de sesión, resolución de enlaces directos, proxy, pruebas y navegación
durante operaciones pendientes. Las decisiones que dependan de herramientas
se contrastarán con documentación oficial compatible con las versiones fijadas.
Solo después procederán las tareas y la revisión independiente del SDD completo
antes de solicitar autorización para implementar, conforme a AGENTS.md.

## 8. Revisión del borrador antes de la renumeración — 2026-11-01

Revisión acotada del agente configurado `technical-reviewer`, seleccionado como
`agent_type="technical-reviewer"`: inspeccionó ADR-001, esta spec y los ajustes
pertinentes de arquitectura, stack, roadmap, el entonces borrador de documentos,
README, índice y changelog,
contrastados con AGENTS y convenciones. Leyó App, cliente de acceso, configuración
Vite y dependencias para comprobar la base. Distinguió los cambios anteriores de
compatibilidad y cierre. Informe: **sin hallazgos demostrables ni bloqueos técnicos
identificados**. No hubo correcciones ni decisiones adicionales necesarias para
entregar el borrador. La coordinación de sesión y escrituras pendientes y la
resolución de rutas se concretarán en el plan, como prevé la sección 7.

Verificación del principal: doce documentos Markdown modificados o nuevos en
UTF-8/LF con salto final, 135 enlaces locales y anclas válidos, diez criterios
consecutivos y navegación solo con spec; entonces se conservaba también el
borrador de documentos. Estos datos describen la revisión previa al ajuste de
identificadores solicitado después por el usuario. Principal y revisor
ejecutaron `git diff --check` sin incidencias. No se ejecutaron pruebas de
aplicación, builds, instalaciones, migraciones o servicios. El revisor no modificó
archivos ni amplió permisos; sandbox heredado y restricción de escritura de
comportamiento, sin aislamiento independiente acreditado. Esta revisión no
aprueba las propuestas, no sustituye la futura revisión del SDD completo ni
acredita funcionamiento de las rutas o ausencia de defectos.

## 9. Reorganización solicitada — 2026-11-01

El usuario solicita que navegación sea FEAT-004 y que documentos se planifique
cuando llegue el momento. Se renombra el directorio y se actualizan referencias;
no se aprueba por ello la spec ni se habilitan plan, tareas o implementación.
Se retira el borrador prematuro de documentos y no se asigna otra feature para
esa capacidad. Las confirmaciones de formatos, límite y metadatos del 2026-10-31
se conservan en la misión, sin trasladar como aprobadas las propuestas restantes.

Verificación de la reorganización por el principal: doce documentos Markdown
UTF-8/LF con salto final, 124 enlaces locales y anclas válidos, cuatro directorios
de features (001–004), navegación solo con spec y diez criterios consecutivos.
Sin referencias a identificadores/directorios retirados; `git diff --check` correcto.
Revisión acotada por `technical-reviewer`: **sin hallazgos pendientes ni bloqueos
identificados**. Comprobó referencias y diff y no encontró decisiones adicionales
necesarias. No modificó archivos ni ejecutó aplicación, pruebas, builds,
instalaciones, migraciones o servicios; sandbox heredado y restricción de escritura
de comportamiento. No aprueba la spec ni habilita etapas posteriores y no
sustituye la revisión futura del SDD completo.

## 10. Aprobación de especificación — 2026-11-01

El usuario indicó «spec aprobada, realiza el plan». Se registra la aprobación
completa de las reglas, URLs y diez criterios y la autorización para preparar
únicamente el plan técnico. Los registros de revisión y renumeración anteriores
describen su estado histórico. No se aprueba por inferencia el plan ni se
autoriza crear tareas, añadir dependencias o implementar código.

## 11. Aprobación del plan — 2026-11-01

El usuario aprobó posteriormente el plan completo y solicitó continuar con
`tasks.md`. Se autoriza preparar ese desglose desde spec y plan aprobados,
sin aprobarlo por inferencia ni habilitar implementación. La sección 10 registra
la autorización anterior, limitada entonces al plan.
