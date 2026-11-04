# FEAT-008 — Tareas del diseño de creación de cuenta

Estado del documento: Aprobado; tareas ejecutadas y feature completada con aprobación final del usuario.
Fecha de preparación: 2026-11-04.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados el 2026-11-04.
Aprobación de las tareas: Usuario, 2026-11-04.
Implementación: Completada; revisión final y cierre aprobados por el usuario el 2026-11-04.

## 1. Uso y orden

Desglose exclusivo de la especificación y el plan aprobados. No se identificaron
decisiones nuevas necesarias para prepararlo. Si aparece una decisión faltante,
detener el trabajo afectado y consultarla antes de continuar.

Las dependencias indican el orden de ejecución. Marcar una tarea solo al contar
con evidencia de su resultado; registrar fallos, correcciones y verificaciones
no ejecutadas. Preparar o revisar este documento no ejecuta sus tareas ni
autoriza implementar. La evidencia de FEAT-007 no acredita resultados de FEAT-008.

## 2. Contenedor compartido e integración

Fuentes: [plan, etapa 1](plan.md#1-compartir-el-contenedor-de-acceso),
[etapa 2](plan.md#2-integrar-ambas-rutas-con-sus-estados) y
[etapa 4](plan.md#4-verificar-y-documentar);
[spec, alcance](spec.md#3-usuarios-y-alcance) y [reglas](spec.md#5-reglas-funcionales-y-límites).

- [x] **T01 — Registrar las referencias de partida.**
  Dependencias: ninguna.
  Resultado observable: referencias previas de registro, login, cuestionario,
  perfil, dashboard y página desconocida identificadas para comparar después,
  correspondientes a la versión vigente y obtenidas con datos ficticios.

- [x] **T02 — Generalizar el contenedor de acceso.**
  Dependencias: T01.
  Resultado observable: `AccessLayout` sustituye a `LoginLayout` dentro de
  `features/auth/`, con imports e identificadores semánticos actualizados y
  una única composición reutilizable para ingreso y registro.

- [x] **T03 — Generalizar la hoja de estilos y sus selectores.**
  Dependencias: T02.
  Resultado observable: el contenedor usa estilos compartidos de acceso,
  conserva los valores efectivos del login y consume `shared/visual.css`
  y sus recursos sin duplicarlos ni modificar estilos globales.

- [x] **T04 — Seleccionar el contenedor para ambas rutas.**
  Dependencias: T03.
  Resultado observable: `App` usa el mismo contenedor para ingreso y registro
  mediante `matchPath`, incluidas las variantes de URL ya reconocidas;
  los demás destinos conservan sus contenedores.

- [x] **T05 — Conservar la coordinación y la limpieza por ubicación.**
  Dependencias: T04.
  Resultado observable: `useAccess` y `useProfile` permanecen fuera de la
  selección visual, se conserva `location.key` en `AccessForm` y se reutilizan
  los componentes de sesión sin duplicar ni modificar operaciones de acceso.

## 3. Formulario, estados y adaptación

Fuentes: [plan, etapa 2](plan.md#2-integrar-ambas-rutas-con-sus-estados) y
[etapa 3](plan.md#3-adaptar-el-contenido-del-registro);
[spec, propuesta visual](spec.md#4-propuesta-visual) y [reglas](spec.md#5-reglas-funcionales-y-límites).

- [x] **T06 — Aplicar la presentación al formulario de registro.**
  Dependencias: T05.
  Resultado observable: campos, ayuda de contraseña, botón y enlace existentes
  utilizan los estilos del contenedor compartido, conservando marcado,
  autocompletado y flujo de envío. Los ajustes exclusivos del registro,
  si se necesitan, quedan limitados a su presentación.

- [x] **T07 — Integrar los mensajes y estados en la tarjeta.**
  Dependencias: T06.
  Resultado observable: comprobación, error y recuperación de sesión,
  avisos, errores generales y por campo y envío pendiente se presentan dentro
  del contenedor, estable entre estados de la misma ruta y sin datos privados.

- [x] **T08 — Ajustar la composición al contenido.**
  Dependencias: T07.
  Resultado observable: Grid/Flex y Tailwind acomodan registro, ayuda y mensajes
  con anchos flexibles y alturas por contenido, en dos columnas en escritorio
  y una en móvil, sin recortes ni cambios de composición del login.

- [x] **T09 — Revisar semántica y mecanismos de foco.**
  Dependencias: T08.
  Resultado observable: encabezados, título, etiquetas, regiones de aviso,
  foco y asociaciones de ayuda y error siguen siendo coherentes tras compartir
  el contenedor; la información no depende únicamente del color.

## 4. Cobertura y controles frontend

Fuentes: [plan, etapa 4](plan.md#4-verificar-y-documentar) y
[spec, criterios](spec.md#6-criterios-de-aceptación), CA-03–CA-07.

- [x] **T10 — Adaptar las expectativas de presentación existentes.**
  Dependencias: T09.
  Resultado observable: las regresiones de `App` y acceso reflejan el cambio
  intencional del contenedor del registro, manteniendo sus comprobaciones
  funcionales y las del login, sin pruebas de clases CSS.

- [x] **T11 — Completar solo la cobertura de integración faltante.**
  Dependencias: T10.
  Resultado observable: casos reutilizados o añadidos cubren registro y sus
  estados, errores, bloqueos, recuperación y limpieza de ambas contraseñas
  y errores al navegar; se conservan las regresiones de sesión y respuestas tardías.

- [x] **T12 — Ejecutar lint y comprobación de formato.**
  Dependencias: T11.
  Resultado observable: los scripts frontend del README para análisis estático
  y comprobación de formato terminan correctamente; comandos y resultados
  quedan registrados tras las correcciones pertinentes.

- [x] **T13 — Comprobar los tipos.**
  Dependencias: T12.
  Resultado observable: comprobación TypeScript del frontend satisfactoria,
  con comando y resultado registrados.

- [x] **T14 — Ejecutar las pruebas frontend.**
  Dependencias: T13.
  Resultado observable: suite frontend satisfactoria, con resultados registrados
  y sin regresiones de acceso, navegación, perfil o dashboard.

- [x] **T15 — Generar el build.**
  Dependencias: T14.
  Resultado observable: build frontend satisfactorio con el script del README,
  disponible para la revisión posterior en preview y con resultado registrado.

## 5. Verificación en desarrollo

Fuentes: [plan, etapa 4](plan.md#4-verificar-y-documentar) y
[spec, criterios](spec.md#6-criterios-de-aceptación), CA-01–CA-06 y CA-08.
Usar datos ficticios, distinguir API real, estados controlados y pruebas DOM,
y registrar las comprobaciones no ejecutadas sin declararlas satisfactorias.

- [x] **T16 — Revisar presentación y recursos del registro.**
  Dependencias: T15.
  Resultado observable: a 360 y 1280 px, marca, fuentes, composición, campos
  y ayuda cargan y se ven completos, con mediciones sin desplazamiento horizontal
  y capturas de la presentación normal.

- [x] **T17 — Comprobar estados y recuperación de sesión.**
  Dependencias: T16.
  Resultado observable: comprobación, error y reintento explícito en `/registro`
  revisados a ambos anchos dentro del contenedor nuevo, sin mostrar identidad
  privada y con mensajes completos y resultados registrados.

- [x] **T18 — Comprobar envío pendiente y fallos de operación.**
  Dependencias: T17.
  Resultado observable: a ambos anchos, «Procesando…», bloqueo de campos,
  botón y enlace, cuotas, CSRF y registro incierto conservan presentación,
  mensajes y reintentos explícitos, sin reenvíos automáticos; casos y resultados registrados.

- [x] **T19 — Comprobar validaciones y errores de campo.**
  Dependencias: T18.
  Resultado observable: confirmación distinta, correo registrado y contraseña
  rechazada mantienen sus mensajes generales y asociados, completos y legibles
  a ambos anchos; evidencia distingue casos reales y controlados.

- [x] **T20 — Recorrer el registro mediante teclado.**
  Dependencias: T19.
  Resultado observable: controles, enlace y recuperación operables por teclado
  a ambos anchos, con foco visible, título y encabezados coherentes, y foco
  y regiones de anuncio de errores comprobados en navegador.

- [x] **T21 — Recorrer registro, ingreso y navegación.**
  Dependencias: T20.
  Resultado observable: cuenta ficticia creada mediante API real; confirmación
  en login sin autenticar, ingreso posterior y primer ofrecimiento del perfil
  mantienen el recorrido. Navegar y volver descarta ambas contraseñas y errores,
  sin repetir operaciones; redirecciones de sesión conservadas.

- [x] **T22 — Comparar las pantallas ajenas al rediseño.**
  Dependencias: T21.
  Resultado observable: login, cuestionario, perfil, dashboard y página desconocida
  contrastados con T01, conservando presentación y comportamiento; diferencias
  o limitaciones documentadas.

## 6. Verificación en preview

Fuentes: [plan, etapa 4](plan.md#4-verificar-y-documentar) y
[spec, criterios](spec.md#6-criterios-de-aceptación), CA-01–CA-06 y CA-08.
Servir el build mediante el flujo vigente del README y mantener las mismas
distinciones de evidencia que en desarrollo.

- [x] **T23 — Revisar presentación y recursos del build.**
  Dependencias: T22.
  Resultado observable: comprobación de T16 repetida en preview a 360 y 1280 px,
  con recursos cargados, contenido completo, mediciones sin desplazamiento
  horizontal y capturas.

- [x] **T24 — Comprobar estados y recuperación de sesión en preview.**
  Dependencias: T23.
  Resultado observable: comprobaciones de T17 repetidas a ambos anchos desde
  preview, con mensajes, ausencia de identidad privada y recuperación explícita
  registrados según su resultado real.

- [x] **T25 — Comprobar envío y errores del registro en preview.**
  Dependencias: T24.
  Resultado observable: comprobaciones de T18 y T19 repetidas a ambos anchos,
  con bloqueos, mensajes y asociaciones conservados; casos reales y controlados,
  fallos o límites identificados.

- [x] **T26 — Recorrer el teclado en preview.**
  Dependencias: T25.
  Resultado observable: comprobaciones de T20 repetidas a ambos anchos,
  con evidencia de operación, foco visible, título, encabezados y errores.

- [x] **T27 — Comprobar el recorrido integrado desde preview.**
  Dependencias: T26.
  Resultado observable: recorrido de T21 repetido desde preview con cuenta
  ficticia y API real, conservando confirmación, ingreso, perfil, redirecciones
  y limpieza de credenciales, sin reenvíos.

- [x] **T28 — Contrastar las demás pantallas desde preview.**
  Dependencias: T27.
  Resultado observable: comparación de T22 repetida desde preview frente a las
  referencias de T01, con diferencias o limitaciones registradas y sin regresiones
  de presentación o comportamiento atribuibles al registro.

## 7. Documentación, evidencia y revisión final

Fuentes: [plan, etapa 4](plan.md#4-verificar-y-documentar) y
[spec, criterios](spec.md#6-criterios-de-aceptación), CA-07–CA-08.

- [x] **T29 — Actualizar la documentación afectada.**
  Dependencias: T28.
  Resultado observable: guía de navegación y referencias al contenedor renombrado
  reflejan la implementación; roadmap y changelog registran su avance real
  sin anticipar aprobación final o cierre.

- [x] **T30 — Consolidar la evidencia de aceptación.**
  Dependencias: T29.
  Resultado observable: matriz de la sección 8 completada con controles,
  capturas, resultados y límites. El diff acredita alcance frontend y recursos
  existentes, sin dependencias nuevas, cambios de API, backend o almacenamiento.

- [x] **T31 — Obtener y tratar la revisión técnica de implementación.**
  Dependencias: T30.
  Resultado observable: informe independiente de `technical-reviewer` sobre
  código, pruebas y evidencia registrado; hallazgos tratados y correcciones
  verificadas y revisadas cuando corresponda, sin bloqueos críticos o altos.

- [x] **T32 — Entregar el resultado para revisión final del usuario.**
  Dependencias: T31.
  Resultado observable: entrega con acceso a la pantalla, capturas, cambios,
  controles y límites, identificando la aprobación final según su estado real.
  El cierre solo se registra cuando el usuario acepte el resultado.

## 8. Cobertura y evidencia

La ejecución y límites se detallan en la sección 11 y en el
[índice de capturas](../../../docs/evidence/FEAT-008/README.md).
La aprobación final del usuario requerida para cerrar se registra después de T32.

| Criterio | Tareas que lo implementan o comprueban | Estado de la evidencia |
|---|---|---|
| CA-01 | T02–T04, T06, T08, T16, T23 | Comprobado: contenedor compartido, capturas de registro y recursos locales en desarrollo/preview. |
| CA-02 | T06–T09, T16–T20, T23–T26 | Comprobado: 56 mediciones a 360/1280 px sin desplazamiento horizontal; ayuda y mensajes completos. |
| CA-03 | T05–T07, T10–T11, T14, T18–T19, T25 | Comprobado: 91 pruebas; navegador con confirmación local y correo duplicado real; respuestas controladas para contraseña rechazada, cuotas, CSRF, incertidumbre y envío pendiente. Contadores sin reenvíos automáticos. |
| CA-04 | T02, T09–T11, T14, T20, T26 | Comprobado: teclado a ambos anchos, títulos, encabezados, foco visible y alerta enfocada; asociaciones de ayuda/error preservadas. Sin lector de pantalla real. |
| CA-05 | T04–T05, T10–T11, T14, T21, T27 | Comprobado: registro e ingreso con API real, primer ofrecimiento, salida y descarte de contraseñas en desarrollo/preview; redirección de cuenta comprobada desde registro. |
| CA-06 | T01–T05, T07, T10–T11, T14, T17, T22, T24, T28 | Comprobado: estados de sesión y recuperación explícita en ambos entornos; comparación de otras pantallas y valores del login idénticos antes/después. |
| CA-07 | T02–T08, T15, T30 | Comprobado: comparación con la base de trabajo al inicio; solo App, contenedor/CSS y pruebas cambiaron en src. Backend, AccessForm, hooks, recursos y dependencias sin cambios. |
| CA-08 | T12–T32 y revisión final del usuario | Controles, capturas y documentación disponibles; revisión técnica sin hallazgos pendientes tras corregir R008-01; revisión final del usuario pendiente. |

## 9. Estado de preparación

El usuario aprobó el plan el 2026-11-04 y autorizó preparar exclusivamente este
desglose desde spec y plan, sin decisiones nuevas ni implementación de código.
La aprobación posterior y ejecución se registran en las secciones 10–11. La revisión independiente del diseño SDD completo
del 2026-11-04 se registra en el [plan, sección 4](plan.md#4-revisión-del-diseño-sdd-completo--2026-11-04):
sin hallazgos, bloqueos ni decisiones faltantes. No sustituye la aprobación
humana ni cierra FEAT-008 o FEAT-007. No se ejecutaron pruebas de aplicación
ni comprobaciones en navegador durante la preparación de este desglose.

## 10. Aprobación e inicio — 2026-11-04

El usuario indica «implementalo» tras recibir este desglose y su revisión técnica.
Se registra la aprobación de las tareas y la autorización para implementar y
verificar el SDD completo. El cierre requiere revisión final posterior.
Se crea `codex/FEAT-008-diseno-registro` desde `main` (HEAD `884d689`), conservando
el árbol de trabajo con la implementación y documentación pendientes de FEAT-007.
La comparación de FEAT-008 utilizará también esa base de trabajo, sin atribuirle
los cambios previos ni integrar o cerrar FEAT-007.

## 11. Implementación y evidencia — 2026-11-04

### Cambio y comparación

Generalizados `LoginLayout` y `login.css` como `AccessLayout` y `access.css`, con
selectores e identificadores de acceso. `App` selecciona ese contenedor para
ambas rutas mediante `matchPath`. Un único estilo acotado aplica el color de
texto secundario a la ayuda de contraseña; no se modifica `AccessForm`.
Se mantienen coordinadores, claves de ubicación, operaciones, recursos y versiones.
La composición y sus alturas por contenido acomodan el registro sin recortes.

Comparación con los hashes de fuentes al iniciar este turno: cambios únicamente
en App, su prueba, contenedor/CSS renombrados y una espera en una prueba del
perfil. Backend, formulario, hooks, recursos, manifiesto y lockfile se conservan.
No se atribuyen a FEAT-008 los cambios previos de FEAT-007 frente a HEAD.

### Controles

Comandos ejecutados en el contenedor frontend del entorno existente, con Node
24.22.1, pnpm 12.15.0 y versiones fijadas del README:

```sh
docker compose exec frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Resultado final: lint sin advertencias, formato y tipos correctos, **91 pruebas
satisfactorias** en cuatro archivos (42 App, 29 perfil, 7 dashboard y 13 proyecciones)
y build correcto. Se ampliaron las pruebas de presentación/recuperación a registro
y sus variantes de URL, campos y ayuda del registro, y limpieza de ambas contraseñas.
Las regresiones existentes siguen comprobando bloqueo, CSRF, cuotas, historial,
respuestas tardías y retirada de datos de sesión.

Primera ejecución: 91/91 y build correctos. Después de ampliar la comprobación
de limpieza, otra ejecución obtuvo 90/91: una prueba existente de perfil buscaba
«Completar o editar perfil» antes de finalizar la carga del perfil del dashboard.
Se cambió esa búsqueda por `findByRole` con espera, conservando la aserción y el
comportamiento de producto. Los controles completos posteriores pasan con 91/91.
La prueba de perfil es la única modificación fuera de auth/App, y afecta solo
la sincronización de la regresión, sin cambiar implementación del perfil.

El build final se regeneró en el contenedor de preview, con JS
`index-CgStzBc-.js` y CSS `index-C2GrCZik.css`. No se ejecutaron suites backend ni
instalación en copia limpia: no hay cambios backend, de dependencias o lockfiles.
No se aplicaron migraciones, borrados, commits, publicación o integración.

### Navegador

- Referencias actuales de login y registro capturadas antes del cambio. Para
  cuestionario/perfil incompleto, dashboard y página desconocida se identificaron
  las referencias de FEAT-007 y se contrastaron las fuentes, que permanecen iguales.
  Son referencias previas, no nueva evidencia de implementación de FEAT-008.
- Desarrollo habitual en `http://127.0.0.1:5175`, desarrollo controlado en 5176
  y preview en 4175. Vite usa un proxy temporal dentro del contenedor backend,
  fuera de la aplicación, que reenvía a Django en 8000 salvo respuestas sintéticas
  para los casos marcados de prueba. Script y controles únicamente en `/tmp`.
  No registra cuerpos ni credenciales ni cambia las reglas de autenticación.
- Registro normal, comprobación y error de sesión, recuperación explícita,
  envío pendiente, confirmación distinta, correo registrado, contraseña rechazada,
  cuotas, CSRF e incertidumbre revisados a 360 y 1280 px en ambos entornos.
  Confirmación distinta es validación real del formulario y las capturas finales
  de correo duplicado usan la API real; los demás errores de operación
  se provocaron con respuestas controladas. No se presentan como fallos reales
  de infraestructura ni como comprobación de seguridad interna del backend.
- Recursos locales cargados, K2D disponible en acceso, ayuda y errores completos;
  56 metadatos de revisión registran `scrollWidth === width` y anchos correctos.
  En las pantallas que conservan otra tipografía no aplica comprobar K2D.
- Teclado: Tab recorre correo, contraseña, confirmación, botón y enlace; foco de
  3 px a ambos anchos, título y encabezados coherentes. Enter envía, navega y
  recupera sesión; errores enfocan la alerta. Las asociaciones con ayuda/errores
  se conservan en el DOM. No se utilizó un lector de pantalla real.
- Las respuestas controladas de cuotas, CSRF e incertidumbre tuvieron un POST
  por caso y entorno. El caso pendiente se ejecutó dos veces manualmente por
  entorno para conservar la captura correcta del bloqueo: son dos envíos explícitos,
  no reenvíos automáticos. Los contadores se guardan sin cuerpos en la evidencia.
  Su entrada `duplicate` corresponde al ensayo sintético inicial descartado
  por R008-01; las capturas finales se repitieron con un envío explícito a la
  API real por entorno y el correo ficticio ya creado, sin crear otra cuenta.
- API real: creadas `registro008-dev@example.test` y `registro008-preview@example.test`,
  cuentas ficticias sin antecedentes. Registro confirmado vuelve al login sin
  autenticar; ingreso posterior abre el cuestionario la primera vez. Omisión,
  dashboard, acceso voluntario al perfil, página desconocida y salida comprobados
  en desarrollo y preview. Abrir registro autenticado redirigió a `/inicio`.
  Los enlaces de ida/vuelta descartan ambas contraseñas y errores.
- Login: comparación anterior/posterior de tamaño, colores, bordes, radios,
  tipografía y espaciados de sus zonas y controles: idénticos. Cuestionario/perfil
  incompleto, dashboard y página desconocida contrastados con sus referencias;
  no se revisó cada estado posible del perfil. Las capturas pueden diferir en
  foco o hover por la interacción, sin afirmar identidad de todos sus píxeles.
- Pestaña final en el servidor habitual sin errores de consola. Las respuestas
  400/403/429/503 de los casos sintéticos son fallos esperados de la verificación.

### Incidencias del arnés y límites

La primera configuración del proxy fallaba solo las primeras lecturas de sesión;
las lecturas sucesivas ya habían recuperado el formulario al observarlo. Se
sustituyó por un fallo temporal explícito, se repitieron comprobación/error y se
recuperó con «Comprobar de nuevo» por teclado en ambos entornos. Una etiqueta de
captura pendiente de preview tenía ancho incorrecto y un resultado de error
sobrescribió inicialmente la captura de pendiente en desarrollo: ambos pares se
repitieron y se comprobaron sus metadatos definitivos.

No se usaron datos médicos, documentos ni servicios externos. La evidencia DOM,
respuestas controladas y navegación real se distinguen; no se acreditan lector
de pantalla, BFCache real, Windows, navegadores objetivo o teléfonos físicos.
La compatibilidad diferida conserva el acuerdo vigente. No se modifica el estado
de cierre de FEAT-007 por implementar esta feature.

Actualizados README, índice, guía de navegación, módulo dashboard, referencias
al contenedor renombrado, SDD, roadmap y changelog. La revisión técnica y el
tratamiento de su observación se registran en la sección 12.

## 12. Revisión técnica independiente — 2026-11-04

Agente configurado `technical-reviewer`, seleccionado con
`agent_type="technical-reviewer"` y contexto nuevo. Inspeccionó SDD, constitución,
código, pruebas, contratos y evidencia, separando los cambios previos de FEAT-007.
Comprobó 111 archivos conservados, hashes posteriores, 56 mediciones sin
desbordamiento e igualdad de valores del login. Para comparar App se reconstruyó
su versión inicial fuera del repositorio, verificando coincidencia exacta con el
SHA-256 capturado antes del cambio; layout y CSS también se contrastaron contra
sus hashes iniciales tras revertir en memoria los cambios declarados.

Informe inicial: sin defectos críticos, altos o medios demostrables de código;
con una observación de severidad baja sobre evidencia:

- **R008-01 — Escenario sintético de correo duplicado no fiel al contrato.**
  Las capturas iniciales mostraban HTTP 400 de validación con `errors.email`,
  mientras `RegisterView.perform` devuelve HTTP 409, `email_unavailable` y
  «No se pudo usar ese correo electrónico.», sin errores por campo. No se
  identificó un fallo de producto; ese ensayo no acreditaba el rechazo exacto.
- **Tratamiento:** repetido exclusivamente ese escenario con la API real en
  desarrollo habitual y preview conectado directamente a Django, usando las
  cuentas ficticias existentes. Los cuatro pares `dev-duplicate-360/1280` y
  `preview-duplicate-360/1280` se actualizaron. Muestran el mensaje real completo,
  alerta enfocada, campos sin error asociado y ausencia de desplazamiento
  horizontal. Hubo un envío explícito por entorno; no se crearon cuentas nuevas.
  Se actualizaron los límites de evidencia y se solicitó revisión puntual.

Nueva revisión puntual del mismo agente: **R008-01 resuelto; sin nuevos
hallazgos, hallazgos pendientes ni bloqueos técnicos identificados**. Contrastó
los cuatro pares de capturas/metadatos, README, matriz CA-03, secciones 11–12
y contrato real. Confirmó mensaje, foco visible, campos sin errores y medidas
correctas. No se modificó código por esta observación ni se repitieron suites:
la corrección afecta exclusivamente a la verificación y su documentación. Las pruebas finales siguen siendo las 91
registradas, con el fallo intermedio y su corrección explicitados.

El revisor solo inspeccionó: no modificó archivos ni ejecutó pruebas, builds,
instalaciones, servicios o navegador. Los resultados de ejecución fueron
aportados por el principal. Sandbox heredado y restricción de lectura de
comportamiento, sin aislamiento independiente acreditado. Se mantienen los
límites de lector de pantalla, BFCache, copia limpia y compatibilidad diferida.
La revisión no concede aprobación humana ni cierra FEAT-008 o FEAT-007.

## 13. Entrega para revisión final — 2026-11-04

T01–T32 ejecutadas. Registro disponible en
[desarrollo local](http://127.0.0.1:5175/registro), con
[capturas y mediciones](../../../docs/evidence/FEAT-008/README.md), controles y
revisión técnica sin hallazgos pendientes. Los servidores temporales de estados,
preview y repetición del caso corregido se detuvieron; el proxy de pruebas se
terminó dentro del contenedor, comprobando el proceso específico. Los servicios
habituales frontend, backend y PostgreSQL permanecen para revisar la pantalla.

Controles documentales: diez documentos UTF-8/LF con salto final, 210 enlaces y
anclas locales válidos, 56 mediciones consistentes y `git diff --check` correcto.
Se conservan los cambios previos de FEAT-007 y no se hicieron commits,
publicación, integración o despliegue.

Al entregar, quedó pendiente la aceptación visual final del usuario. La aprobación
posterior que cierra ambas features se registra en la sección 14.

## 14. Revisión final y cierre — 2026-11-04

El usuario solicita «marca como completadas las features» tras recibir los
resultados de FEAT-007 y FEAT-008. Se registra su aprobación final del resultado
y el cierre de esta feature el 2026-11-04.

T01–T32 ejecutadas, criterios de aceptación cubiertos y documentación
actualizada. Se conservan los controles y las 91 pruebas frontend de esta
entrega, su evidencia y sus límites, junto con la revisión técnica independiente
sin hallazgos pendientes. Este cierre documental no repite suites de aplicación
ni amplía la compatibilidad comprobada.

Roadmap, README, índice documental y changelog actualizados. La feature queda
**Completada**. El cierre no implica commit, integración, publicación, despliegue
ni inicio de otra feature.
