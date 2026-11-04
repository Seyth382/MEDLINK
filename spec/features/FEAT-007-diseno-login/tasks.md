# FEAT-007 — Tareas del diseño visual del login

Estado del documento: Aprobado; tareas ejecutadas y feature completada con aprobación final del usuario.
Fecha de preparación: 2026-11-04.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados el 2026-11-04.
Aprobación de las tareas: Usuario, 2026-11-04.
Implementación: Completada; revisión final y cierre aprobados por el usuario el 2026-11-04.

## 1. Uso y orden

Desglose exclusivo de los documentos aprobados. No se identificaron decisiones
nuevas necesarias para prepararlo. Si aparece una decisión faltante durante
su ejecución futura, detener el trabajo afectado y consultar al usuario.

El orden y las dependencias indican qué resultado debe estar disponible antes
de continuar. Marcar una tarea solo cuando tenga evidencia de su resultado;
registrar fallos, correcciones y comprobaciones no ejecutadas sin convertirlas
en éxitos. La creación de este documento no ejecuta sus tareas ni aprueba el SDD.

## 2. Base visual compartida

Fuentes: [plan, etapa 1](plan.md#1-compartir-la-base-visual-realmente-reutilizada),
[etapa 4](plan.md#4-verificar-la-integración-y-entregar-evidencia) y
[spec, propuesta visual](spec.md#4-propuesta-visual).

- [x] **T01 — Registrar la presentación y los recursos de partida.**
  Dependencias: ninguna.
  Resultado observable: inventario de marca, fuentes, licencia y valores visuales
  a reutilizar, y referencias visuales previas de login, registro, perfil,
  cuestionario, dashboard y página desconocida para la comparación posterior,
  obtenidas con datos ficticios en el entorno existente.

- [x] **T02 — Extraer la marca y K2D a recursos compartidos.**
  Dependencias: T01.
  Resultado observable: marca y fuentes K2D con su licencia disponibles desde
  `src/shared/`, conservando sus originales y procedencia; iconos e Inter
  permanecen en dashboard.

- [x] **T03 — Centralizar los valores visuales comunes y las fuentes.**
  Dependencias: T02.
  Resultado observable: declaraciones compartidas de K2D y variables de los
  valores reutilizados, aplicables mediante contenedores explícitos, sin
  sustituir la tipografía ni los estilos globales de las demás pantallas.

- [x] **T04 — Adaptar los imports y valores del dashboard.**
  Dependencias: T03.
  Resultado observable: dashboard consume la base compartida conservando sus
  valores visuales efectivos, recursos específicos y comportamiento; el login
  no necesitará importar recursos internos de esa feature.

## 3. Contenedor y formulario de ingreso

Fuentes: [plan, etapa 2](plan.md#2-integrar-un-contenedor-de-login-en-la-composición-de-rutas),
[etapa 3](plan.md#3-adaptar-la-presentación-del-formulario-y-sus-estados) y
[spec, alcance](spec.md#3-usuarios-y-alcance) y [reglas](spec.md#5-reglas-funcionales-y-límites).

- [x] **T05 — Componer el contenedor visual del login.**
  Dependencias: T04.
  Resultado observable: contenedor en `features/auth/` con marca, presentación
  y tarjeta de acceso según la spec, construido con los recursos compartidos
  y sin controles privados o funciones adicionales.

- [x] **T06 — Seleccionar el contenedor desde la composición de rutas.**
  Dependencias: T05.
  Resultado observable: `/ingresar` utiliza el nuevo contenedor para formulario,
  comprobación y error de sesión; los otros destinos conservan el suyo.
  `useAccess` y `useProfile` siguen fuera de la selección visual, sin duplicación,
  y se mantienen las claves de ubicación y la estabilidad entre estados de la ruta.

- [x] **T07 — Aplicar la presentación del login a `AccessForm`.**
  Dependencias: T06.
  Resultado observable: presentación explícita de login con los campos, etiquetas,
  tipos, autocompletado, botón y enlace existentes; el flujo de envío se reutiliza
  y el modo de registro conserva su presentación.

- [x] **T08 — Integrar avisos, errores y estados de sesión en la tarjeta.**
  Dependencias: T07.
  Resultado observable: aviso, error general y de campo, estado pendiente,
  `Checking` y `SessionError` siguen siendo visibles y recuperables dentro del
  contenedor; se conservan mensajes, bloqueos y envío explícito, sin cambios
  globales a `.primary`, `.notice` ni controles HTML.

- [x] **T09 — Ajustar la composición adaptable.**
  Dependencias: T08.
  Resultado observable: dos columnas en escritorio y una columna con formulario
  prioritario en móvil, mediante Grid/Flex y Tailwind; anchos flexibles y alturas
  por contenido admiten avisos y errores completos.

- [x] **T10 — Revisar la semántica y la gestión de foco del conjunto.**
  Dependencias: T09.
  Resultado observable: encabezados coherentes con el nuevo contenedor, etiquetas
  y asociaciones de error conservadas, regiones de aviso y foco del formulario
  y recuperación integrados sin depender solo del color.

## 4. Verificación funcional y controles frontend

Fuentes: [plan, etapa 4](plan.md#4-verificar-la-integración-y-entregar-evidencia)
y [spec, criterios](spec.md#6-criterios-de-aceptación), CA-03–CA-07.

- [x] **T11 — Completar únicamente la cobertura de integración faltante.**
  Dependencias: T10.
  Resultado observable: casos existentes de `App` y acceso reutilizados y,
  donde falte cobertura, casos añadidos para el contenedor y sus estados.
  Cubren sesión, navegación, envío válido, errores generales y por campo,
  bloqueo, recuperación explícita y limpieza de credenciales sin probar clases CSS.

- [x] **T12 — Ejecutar lint y comprobación de formato.**
  Dependencias: T11.
  Resultado observable: resultados de los comandos frontend del README para
  lint y formato registrados y satisfactorios tras las correcciones necesarias.

- [x] **T13 — Ejecutar la comprobación de tipos.**
  Dependencias: T12.
  Resultado observable: comprobación TypeScript del frontend satisfactoria,
  con su comando y resultado registrados.

- [x] **T14 — Ejecutar las pruebas frontend.**
  Dependencias: T13.
  Resultado observable: suite frontend satisfactoria, con resultados registrados
  y sin regresiones en acceso, navegación, perfil o dashboard.

- [x] **T15 — Generar y comprobar el build.**
  Dependencias: T14.
  Resultado observable: build frontend satisfactorio mediante el comando del
  README, disponible para la verificación posterior en preview.

## 5. Verificación en navegador

Fuentes: [plan, etapa 4](plan.md#4-verificar-la-integración-y-entregar-evidencia)
y [spec, criterios](spec.md#6-criterios-de-aceptación), CA-01–CA-06 y CA-08.
Usar el navegador integrado de macOS y datos ficticios; distinguir resultados
observados en navegador de casos controlados de las pruebas DOM.

- [x] **T16 — Revisar el login en desarrollo a 360 y 1280 px.**
  Dependencias: T15.
  Resultado observable: marca, K2D, colores, tarjetas y composición aprobados
  representados en ambos anchos, con recursos cargados, textos completos,
  medición sin desplazamiento horizontal y capturas de la presentación.

- [x] **T17 — Comprobar estados pendientes, errores y recuperación en desarrollo.**
  Dependencias: T16.
  Resultado observable: comprobación de sesión, envío pendiente, errores y
  recuperación reproducidos y documentados a ambos anchos, con mensajes legibles,
  bloqueos conservados y sin datos privados durante incertidumbre. Registrar
  qué casos se observaron en navegador y cuáles se cubrieron de forma controlada.

- [x] **T18 — Recorrer el login mediante teclado.**
  Dependencias: T17.
  Resultado observable: campos, envío, enlace disponible y recuperación operables
  por teclado; foco visible, encabezados y título coherentes, y foco/anuncio de
  errores comprobados en el navegador en ambos anchos.

- [x] **T19 — Recorrer ingreso, salida y navegación con cuenta ficticia.**
  Dependencias: T18.
  Resultado observable: enlace a registro, ingreso válido, redirecciones,
  ofrecimiento inicial del perfil cuando corresponde y cierre mantienen el
  recorrido vigente; navegar y volver no recupera contraseñas descartadas ni
  reenvía operaciones.

- [x] **T20 — Contrastar las pantallas ajenas al rediseño.**
  Dependencias: T19.
  Resultado observable: registro, perfil, cuestionario, dashboard y página
  desconocida contrastados con T01, sin cambios de presentación o comportamiento
  atribuibles al login; dashboard conserva sus recursos y valores visuales.

- [x] **T21 — Revisar la presentación y los recursos en preview.**
  Dependencias: T20.
  Resultado observable: build servido con el flujo existente del README y
  comprobación visual de T16 repetida en preview a 360 y 1280 px, con recursos
  cargados, textos completos, medición sin desplazamiento horizontal y capturas.

- [x] **T22 — Comprobar estados y recuperación en preview.**
  Dependencias: T21.
  Resultado observable: comprobaciones de T17 repetidas en preview a ambos
  anchos, con resultados de comprobación de sesión, envío, errores, bloqueos
  y recuperación registrados, distinguiendo casos observados y controlados.

- [x] **T23 — Recorrer el login mediante teclado en preview.**
  Dependencias: T22.
  Resultado observable: comprobaciones de T18 repetidas en preview en ambos
  anchos, con evidencia de foco visible, operación de controles y errores.

- [x] **T24 — Comprobar el recorrido integrado desde preview.**
  Dependencias: T23.
  Resultado observable: recorrido de T19 repetido desde preview con cuenta
  ficticia, conservando navegación, ingreso, ofrecimiento del perfil cuando
  corresponde, salida y limpieza de contraseñas.

- [x] **T25 — Contrastar las otras pantallas desde preview.**
  Dependencias: T24.
  Resultado observable: comparación de T20 repetida desde preview con las
  referencias previas, sin regresiones de presentación o comportamiento;
  diferencias o limitaciones registradas.

## 6. Evidencia, documentación y revisión final

Fuentes: [plan, etapa 4](plan.md#4-verificar-la-integración-y-entregar-evidencia)
y [spec, criterios](spec.md#6-criterios-de-aceptación), CA-07 y CA-08.

- [x] **T26 — Actualizar la documentación y el inventario de recursos afectados.**
  Dependencias: T25.
  Resultado observable: documentación de funcionamiento e inventario reflejan
  el nuevo login, ubicación compartida de recursos, procedencia y límites;
  roadmap y changelog describen el avance real sin anticipar el cierre.

- [x] **T27 — Consolidar la evidencia de los ocho criterios.**
  Dependencias: T26.
  Resultado observable: matriz de la sección 7 completada con resultados,
  capturas y controles, incluidos fallos y limitaciones. El diff acredita el
  alcance frontend, sin dependencias nuevas, cambios de API o backend ni
  funciones adicionales.

- [x] **T28 — Obtener y tratar la revisión técnica independiente de implementación.**
  Dependencias: T27.
  Resultado observable: informe de `technical-reviewer` sobre código, pruebas
  y evidencia registrado; hallazgos tratados, correcciones verificadas y
  revisión de los hallazgos afectados cuando corresponda. No quedan bloqueos
  críticos o altos; las decisiones importantes o aceptación de riesgos se
  consultan al usuario, conforme a las reglas ya vigentes.

- [x] **T29 — Entregar el resultado para revisión final del usuario.**
  Dependencias: T28.
  Resultado observable: entrega con acceso a la pantalla, capturas, cambios,
  verificaciones y límites; aprobación final y cierre identificados según su
  estado real. Solo registrar el cierre cuando el usuario acepte el resultado.

## 7. Cobertura y evidencia

La ejecución se detalla en la sección 10; las capturas están en
[docs/evidence/FEAT-007](../../../docs/evidence/FEAT-007/README.md).
La aprobación final del usuario requerida para cerrar se registra después de T29.

| Criterio | Tareas que lo implementan o comprueban | Estado de la evidencia |
|---|---|---|
| CA-01 | T02–T05, T07, T09, T16, T21 | Comprobado: capturas `dev-login-*` y `preview-login-*`; marca y K2D locales, dos columnas a 1280 px. |
| CA-02 | T09, T16–T18, T21–T23 | Comprobado: mediciones JSON de estados normales, comprobación, pendientes y errores: scrollWidth = 360/1280 según viewport. Recursos cargados y textos completos. |
| CA-03 | T07–T08, T11, T14, T17, T19, T22, T24 | Comprobado: 87 pruebas, credenciales inválidas reales; pendientes y errores por campo controlados en navegador; ingreso/cierre reales y recuperación explícita en preview. |
| CA-04 | T10–T11, T14, T18, T23 | Comprobado: encabezados, etiquetas, título, Tab/Enter, foco visible y foco de alertas. Regiones ARIA y asociaciones verificadas; sin prueba con lector de pantalla real. |
| CA-05 | T06–T07, T11, T14, T19, T24 | Comprobado: registro, primer ingreso al perfil, retorno al inicio, salida y descarte de contraseña en desarrollo/preview; regresiones de historial en DOM. |
| CA-06 | T01, T03–T04, T06, T08, T11, T14, T17, T20, T22, T25 | Comprobado: referencias anteriores y posteriores de registro, cuestionario/perfil, dashboard y página desconocida. Colores, tipografía, bordes y dimensiones del dashboard idénticos en comparación JSON. |
| CA-07 | T02–T08, T15, T27 | Comprobado: diff limitado a frontend/documentación; originales trasladados idénticos byte a byte; manifiesto, lockfile, API y backend sin cambios. |
| CA-08 | T12–T29 y revisión final del usuario | Controles, capturas y documentación disponibles. Revisión técnica sin hallazgos ni bloqueos; revisión final y cierre del usuario pendientes. |

## 8. Estado de preparación

El usuario aprobó el plan y autorizó preparar este desglose el 2026-11-04.
Las 29 tareas derivan de la spec y del plan aprobados. Su ejecución autorizada
posteriormente y resultados se registran en las secciones 9–10.
La revisión técnica del SDD completo del 2026-11-04 se registra en el plan,
sección 5: sin hallazgos, bloqueos ni decisiones faltantes. La aprobación humana
posterior consta en la sección 9; el cierre sigue pendiente de revisión final.

## 9. Aprobación e inicio — 2026-11-04

El usuario indica «feat007 queda aprobada, marcala e implementala». Aprueba las
tareas y autoriza implementar y verificar spec, plan y tareas. Se trabaja en la
rama existente `codex/FEAT-007-diseno-login`, conservando los cambios documentales
previos. Esta aprobación habilita la implementación; no anticipa su cierre.

## 10. Implementación y evidencia — 2026-11-04

### Resultado y alcance

`LoginLayout` compone marca, presentación y tarjeta para login, comprobación y
error de sesión. `App` conserva los coordinadores fuera de la selección visual
y las claves de ubicación. `AccessForm` no necesitó cambios: `.login-card`
aplica su presentación explícita y conserva semántica, envío y estados.
Una columna en móvil y dos desde 900 px; alturas por contenido y foco naranja.
La marca, cuatro fuentes K2D y OFL se trasladaron a `shared/assets/` con bytes
idénticos a HEAD. Variables comunes bajo `.medlink-visual`; dashboard conserva
sus valores efectivos, Inter, iconos y comportamiento. Sin dependencias nuevas,
cambios de API, backend, migraciones ni almacenamiento de credenciales.

### Controles ejecutados

Entorno: macOS y navegador integrado disponible; comandos en contenedor frontend
con Node 24.22.1 y pnpm 12.15.0 fijados en la imagen. No se usaron las versiones
globales diferentes del host. Desde la raíz:

```sh
docker compose exec frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Resultados finales: lint sin advertencias; Prettier, TypeScript y build correctos;
**87 pruebas pasan en cuatro archivos** (38 App, 29 perfil, 7 dashboard y 13
proyecciones). Se añadieron cuatro casos: estabilidad de la presentación pública
y recuperación para tres variantes de URL, y campos/autocompletado/errores
asociados/reenvío explícito. Se reutilizan las regresiones de sesión, bloqueo,
CSRF, cuotas, historial, respuestas obsoletas y descarte de credenciales.

Primera ejecución: 84 de 85 pruebas pasaron; la nueva consulta genérica de
`status` también encontraba el `output` del arnés de navegación. Se acotó al
mensaje de comprobación, sin alterar código de producto. Segunda ejecución:
85/85. Tras ajustar la selección del contenedor a las reglas del router,
los controles completos pasaron con 87/87. El build final se volvió a generar
en el contenedor que sirve preview (`docker exec ... pnpm build`), y se
comprobaron sus archivos `index-C_fPHR4g.js` y `index-DaBU_BtN.css` en navegador.

No se ejecutó suite backend: no hay cambios backend ni de contrato. Los recorridos
integrados sí usan Django/PostgreSQL reales. No se repitió instalación en copia
limpia para este cambio sin dependencias ni lockfiles nuevos.

### Navegador y datos ficticios

Servicios locales existentes iniciados con Compose, sin migraciones ni borrados.
Referencias previas a la implementación: login, registro, cuestionario, perfil
incompleto, dashboard y página desconocida a 1280 px. Se crearon tres cuentas
`example.test` en el entorno de desarrollo, sin antecedentes médicos. Las
contraseñas ficticias no forman parte de la entrega. No se enviaron documentos
ni datos personales a terceros.

- Desarrollo real en `http://127.0.0.1:5175`: recursos locales, ingreso válido,
  rechazo de credenciales, primer ofrecimiento del perfil, salida, enlace a
  registro, regreso con contraseña vacía y comparación de las otras pantallas.
- Desarrollo controlado en `http://127.0.0.1:5176` y preview en
  `http://127.0.0.1:4175`: frontend real servido por Vite con un proxy temporal
  dentro del contenedor backend, fuera del código de la aplicación. El proxy
  reenvía a la API real salvo demoras de sesión/envío y respuestas sintéticas
  503/400 con errores por campo. No modifica reglas ni datos de autenticación;
  no registra cuerpos. El script y su modo permanecieron en `/tmp`.
- A 360 y 1280 px, desarrollo y preview: presentación normal, comprobación de
  sesión, error de sesión, envío pendiente, error general y errores de campo.
  Mediciones `scrollWidth === innerWidth`; marca cargada y K2D disponible en
  login. Los avisos y errores se ven completos; las capturas son de página entera.
- Teclado: Tab recorre correo, contraseña, botón y enlace; Enter envía y navega;
  foco visible de 3 px, título de documento y encabezados correctos. El error
  enfoca una alerta y los mensajes por campo conservan `aria-describedby`.
  Recuperación en preview: «Comprobar de nuevo» con Enter vuelve al formulario
  tras restablecer el proxy, sin mostrar identidad durante incertidumbre.
- Preview con API real: registro ficticio, ingreso válido, primer ofrecimiento
  automático en `/perfil`, omisión, dashboard, perfil, página desconocida y cierre.
  Desarrollo repitió el primer ingreso con otra cuenta ficticia. La navegación
  al registro y retorno descarta la contraseña; los casos de Atrás/Adelante y
  respuestas perdidas mantienen su cobertura automatizada.
- Dashboard: comparación antes/después de color, fondo, tipografía, radio, borde,
  ancho y alto de contenedor, cabecera, marca y paneles: idénticos. Registro,
  cuestionario/perfil incompleto y página desconocida conservan sus estilos.
  El perfil comparado es el mismo estado incompleto del cuestionario; no se
  simula que se revisó cada estado posible de edición.

Los intentos iniciales con el servidor detenido no cargaron la página. Una pestaña
oculta mantuvo legítimamente «Comprobando sesión» por la política de visibilidad;
las capturas de estados se repitieron en una pestaña activa. Un intento de espera
de error terminó antes de la demora artificial de 10 segundos; se observó y
registró el error al completarse la solicitud. Las capturas definitivas y sus
metadatos se contrastaron para evitar atribuir a un estado otro resultado.

El proxy temporal registró un `BrokenPipeError` al responder a una conexión
ya abandonada durante las comprobaciones; no contenía cuerpos ni credenciales.
Se detuvo al terminar la verificación; no corresponde a una excepción de la
aplicación ni a un fallo de los controles finales.

### Límites

Las respuestas sintéticas comprueban la presentación de estados y se distinguen
de los ingresos reales. No acreditan fallos de infraestructura productiva ni
cambian las cuotas. Se comprobaron DOM y foco de las regiones ARIA, sin lector
de pantalla real ni restauración real desde BFCache. Windows, navegadores
objetivo y teléfonos físicos conservan el diferimiento aprobado. La revisión
visual cubre los anchos acordados, sin certificar la matriz completa.

### Documentación y revisión

Actualizados README, guía de navegación, módulo dashboard, inventarios de recursos,
SDD, roadmap y changelog. El cierre y la integración de la rama requieren sus
aprobaciones correspondientes; no se publican cambios por esta implementación.
La revisión técnica se registra en la sección 11; la entrega queda disponible
para la revisión final del usuario.

## 11. Revisión técnica independiente — 2026-11-04

Agente configurado `technical-reviewer`, seleccionado con
`agent_type="technical-reviewer"`, con contexto nuevo y encargo de inspección.
Comparó el árbol de trabajo con HEAD `884d689` y consultó SDD, constitución,
guía, código, dependencias de acceso, pruebas, inventarios, documentación,
capturas seleccionadas y metadatos. Recibió los controles finales y sus fallos
previos, sin ocultarlos. Comprobó directamente los bytes originales y la igualdad
de los JSON de valores computados del dashboard.

Informe: **sin hallazgos demostrables de severidad crítica, alta, media o baja;
sin bloqueos técnicos ni decisiones necesarias pendientes**. Considera coherentes
el contenedor estable, los estilos acotados, las variantes de URL y la extracción
mínima compartida. No hubo hallazgos que corregir ni riesgos que aceptar.

Precisión de evidencia solicitada y tratada: `dev-session-error-360.json` registra
foco en BODY porque antes de capturar se desplazó el foco con Tab/Mayús+Tab desde
la recuperación. Ese JSON acredita presentación y geometría, no el foco inicial
de la alerta. El motivo fue explicado por el principal, no observado por el
revisor. Desarrollo a 1280 y preview a 360 sí conservan la alerta enfocada; la
prueba de integración verifica ese comportamiento. La comparación visual de
otras pantallas admite diferencias de foco/hover según el modo de interacción;
no se afirma identidad de píxeles para todas las capturas.

El revisor no modificó archivos ni ejecutó suites, builds, instalaciones,
servicios o navegador. Los 87 resultados y controles son evidencia ejecutada
por el principal. No volvió a auditar la seguridad interna del backend, que no
cambió, ni midió rendimiento. Se mantienen los límites de la sección 10.
Restricción de lectura de comportamiento sobre sandbox heredado, sin aislamiento
independiente acreditado. La revisión no concede aprobación humana ni cierre.

## 12. Entrega para revisión final — 2026-11-04

T01–T29 ejecutadas. Se entrega el login en
[desarrollo local](http://127.0.0.1:5175/ingresar), con
[capturas y mediciones](../../../docs/evidence/FEAT-007/README.md), controles y
revisión independiente disponibles. Los servidores temporales de estados y
preview se detuvieron tras la verificación, incluido el proxy; los servicios locales habituales
permanecen para revisar la pantalla. No hay integración o publicación autorizada
en esta solicitud y no se realizaron commits.

Al entregar, quedaron pendientes la revisión visual final y la aceptación del
resultado. La aprobación posterior que cierra la feature se registra en la sección 13.

Controles documentales finales: 196 enlaces locales/anclas válidos, 34 mediciones
de ancho consistentes y `git diff --check` sin incidencias. Capturas finales del
login con campos vacíos; pestaña local entregada para revisión.

## 13. Revisión final y cierre — 2026-11-04

El usuario solicita «marca como completadas las features» tras recibir los
resultados de FEAT-007 y FEAT-008. Se registra su aprobación final del resultado
y el cierre de esta feature el 2026-11-04.

T01–T29 ejecutadas, criterios de aceptación cubiertos y documentación
actualizada. Se conservan los controles y las 87 pruebas frontend de esta
entrega, su evidencia y sus límites, junto con la revisión técnica independiente
sin hallazgos pendientes. Este cierre documental no repite suites de aplicación
ni amplía la compatibilidad comprobada.

Roadmap, README, índice documental y changelog actualizados. La feature queda
**Completada**. El cierre no implica commit, integración, publicación, despliegue
ni inicio de otra feature.
