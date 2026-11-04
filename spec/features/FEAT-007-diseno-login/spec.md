# FEAT-007 — Diseño visual del login

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-04.
Aprobación de la especificación: Usuario, 2026-11-04.
Implementación: Completada; revisión final y cierre aprobados por el usuario el 2026-11-04.

## 1. Problema y objetivo

El login de `/ingresar` conserva la tarjeta básica de acceso anterior al
dashboard de FEAT-006. El usuario solicita probar el trabajo visual directamente
en el proyecto, comenzando por esta pantalla y usando el dashboard implementado
como referencia.

Proponer una presentación coherente con esa referencia y revisar el resultado
en el navegador cuando se autorice implementar. La funcionalidad de ingreso
existente determina los controles y los estados que debe presentar el diseño.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md#2-frontend) y
  [convenciones](../../constitution/conventions.md): identidad visual desde el
  proyecto, diseño adaptable y reutilización real.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md) y su
  [plan](../FEAT-003-identidad-acceso/plan.md): formulario, credenciales, estados,
  errores, sesión, CSRF y límites de intentos vigentes.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): rutas, redirecciones,
  bloqueo durante envío, limpieza del formulario y recuperación de sesión.
- [Dashboard de FEAT-006](../../../docs/modules/dashboard.md) y sus
  [estilos](../../../src/frontend/src/features/dashboard/dashboard.css):
  referencia visual implementada, marca y fuentes locales.
- [App](../../../src/frontend/src/app/App.tsx) y
  [AccessForm](../../../src/frontend/src/features/auth/AccessForm.tsx): el
  contenedor y el formulario actuales también se utilizan en otras pantallas.
- [AGENTS.md](../../../AGENTS.md): etapas, revisión y aprobaciones SDD.

La base se comprobó por lectura. No se ejecutó la aplicación durante esta etapa.
Figma queda de lado según el acuerdo del 2026-11-03.

## 3. Usuarios y alcance

Personas sin sesión que quieren ingresar a su cuenta existente. El cambio
cubre la presentación de `/ingresar`, incluidos sus estados de comprobación
de sesión, error y recuperación. El enlace a crear cuenta conserva `/registro`.

Registro, cuestionario, perfil, dashboard y página desconocida conservan su
presentación. El registro solo se recorre como destino del enlace existente
y como comprobación de que el estilo del login no se le aplica por accidente.

## 4. Propuesta visual

| Zona | Presentación propuesta |
|---|---|
| Identidad | Marca MEDLINK original del dashboard, sin controles de cuenta privada. |
| Fondo y superficies | Fondo gris claro `#edefef`, tarjeta clara `#fffbfb`, borde `#dfdddd`, azul principal `#023c77` y esquinas amplias derivadas del dashboard. |
| Tipografía | K2D para títulos y contenido, usando los recursos locales existentes. |
| Escritorio | Composición en dos columnas: panel azul de presentación a la izquierda y tarjeta del formulario a la derecha. El texto de presentación propuesto es «Tu historia de salud, contigo», con una descripción breve del espacio personal. |
| Formulario | Título «Iniciar sesión», indicación de acceso con el correo de la cuenta, campos de correo y contraseña, botón de ingreso y enlace «Crear una cuenta». |
| Estados | Avisos, errores generales y de campo, envío pendiente y recuperación de sesión integrados en la tarjeta, legibles y sin depender solo del color. |
| Móvil | Una columna con marca, presentación breve y formulario prioritario. Los contenidos se ajustan sin desplazamiento horizontal. |

Los detalles de espaciado y proporción se ajustarán al contenido durante la
implementación aprobada. No se mostrarán nombres de cuentas, antecedentes de
salud, cantidades ni documentos de ejemplo en la pantalla pública.

## 5. Reglas funcionales y límites

- Mantener campos, etiquetas, tipos, autocompletado, validación y envío actuales.
- Conservar bloqueo durante el envío, mensajes y reintentos explícitos,
  incluido «Procesando…» y la navegación deshabilitada mientras corresponda.
- Mantener la presentación de errores con foco, sus asociaciones con campos,
  el título de página y el recorrido completo mediante teclado.
- Conservar redirecciones, sesiones, CSRF, límites de intentos y limpieza de
  credenciales al salir del formulario. El rediseño no agrega almacenamiento
  de credenciales ni modifica la política de autenticación.
- No añadir «Recordarme», acceso social, mostrar contraseña, recuperación de
  contraseña ni enlaces a funciones pendientes en esta entrega.
- No incorporar búsqueda, notificaciones, menú privado ni otros controles del
  dashboard que no corresponden al ingreso público.
- Usar el stack y los recursos existentes, sin dependencias nuevas, cambios de
  API, migraciones ni modificaciones del backend.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | `/ingresar` presenta la marca, tipografía, colores y superficies de FEAT-006 con las dos columnas propuestas en escritorio. |
| CA-02 | A 360 y 1280 px, formulario, avisos y errores completos son legibles, los recursos cargan y no existe desplazamiento horizontal. |
| CA-03 | El formulario conserva campos y autocompletado, envío válido, errores de credenciales y por campo, estado pendiente, bloqueo y recuperación explícita. |
| CA-04 | El login se recorre por teclado con etiquetas, foco visible, título de página y anuncio/foco de errores; el diseño no depende solo del color. |
| CA-05 | Enlace a registro, ingreso y redirecciones posteriores mantienen el recorrido vigente, incluido el ofrecimiento inicial de perfil cuando corresponda; navegar no recupera contraseñas descartadas. |
| CA-06 | Registro, perfil, dashboard y página desconocida conservan su presentación y comportamiento; la comprobación y el error de sesión en `/ingresar` utilizan la presentación nueva sin revelar datos privados. |
| CA-07 | La entrega usa recursos locales existentes y no incorpora dependencias, contratos HTTP, backend ni funciones adicionales. |
| CA-08 | Quedan evidencia visual en navegador, controles pertinentes, documentación y revisión técnica independiente sin bloqueos críticos o altos; el cierre requiere revisión final del usuario. |

## 7. Verificación y siguiente etapa

La implementación y su evidencia se registran en [tasks.md](tasks.md), con
controles frontend, capturas, integración con API real y respuestas controladas.
La revisión final y el cierre fueron aprobados por el usuario el 2026-11-04;
registro en [tasks.md](tasks.md#13-revisión-final-y-cierre--2026-11-04).

El usuario aprobó esta especificación y después el plan técnico el 2026-11-04,
autorizando preparar las tareas exclusivamente desde ambos documentos. El
usuario aprobó después las tareas y autorizó implementar el 2026-11-04, conforme a
AGENTS.md. La revisión técnica independiente del SDD completo debe preceder a
la autorización humana para implementar.

## 8. Registro de la solicitud

| Fecha | Hecho | Alcance de la autorización |
|---|---|---|
| 2026-11-03 | El usuario confirma trabajar directamente en el proyecto, con FEAT-006 como referencia, dejando Figma de lado. | Define la forma de trabajo y la referencia visual; no aprueba cambios futuros por anticipación. |
| 2026-11-04 | El usuario propone cambiar la parte visual del login para probar esta forma de trabajo. | Selecciona el login como primer alcance; se prepara esta especificación, pendiente de revisión y aprobación. |
| 2026-11-04 | El usuario aprueba `spec.md` y solicita un plan técnico directo de alto nivel, con consulta previa si hay decisiones relevantes pendientes. | Aprueba la especificación y autoriza preparar exclusivamente `plan.md`; prohíbe implementar código y generar `tasks.md` en esta etapa. |
| 2026-11-04 | El usuario aprueba `plan.md` y solicita tareas pequeñas, ordenadas, verificables y con resultado observable, exclusivamente desde spec y plan. | Aprueba el plan y autoriza preparar `tasks.md` sin decisiones nuevas; mantiene prohibida la implementación. |
| 2026-11-04 | El usuario indica «feat007 queda aprobada, marcala e implementala». | Aprueba las tareas y autoriza implementar y verificar el SDD completo; el cierre requiere revisión final del resultado. |
| 2026-11-04 | El usuario solicita «marca como completadas las features» tras la entrega de FEAT-007 y FEAT-008. | Aprueba el resultado final y el cierre de ambas features; no autoriza integración, publicación ni inicio de otra feature. |
