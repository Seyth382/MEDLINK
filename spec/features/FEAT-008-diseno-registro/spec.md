# FEAT-008 — Diseño visual de creación de cuenta

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-04.
Aprobación de la especificación: Usuario, 2026-11-04.
Implementación: Completada; revisión final y cierre aprobados por el usuario el 2026-11-04.

## 1. Problema y objetivo

La creación de cuenta en `/registro` conserva la tarjeta básica de acceso,
mientras `/ingresar` ya utiliza la presentación implementada en FEAT-007.
El usuario solicita hacer lo mismo en la creación de cuenta: extender esa
identidad visual al registro, conservando su funcionamiento actual.

El resultado propuesto es un recorrido público coherente entre ingreso y
registro, adaptable a móvil y escritorio, con los mensajes y la ayuda del
formulario completos. Se trabajará directamente en el proyecto y se revisará
en el navegador, según el acuerdo visual vigente.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md#2-frontend) y
  [convenciones](../../constitution/conventions.md).
- [FEAT-007](../FEAT-007-diseno-login/spec.md), su
  [implementación y evidencia](../FEAT-007-diseno-login/tasks.md),
  [AccessLayout](../../../src/frontend/src/features/auth/AccessLayout.tsx) y
  [estilos](../../../src/frontend/src/features/auth/access.css): referencia
  inmediata del registro, generalizada en FEAT-008. Su revisión final sigue pendiente; esta solicitud
  no registra el cierre de FEAT-007.
- [Dashboard](../../../docs/modules/dashboard.md) y
  [recursos compartidos](../../../src/frontend/src/shared/assets/README.md):
  marca original, fuentes locales y procedencia.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md),
  [FEAT-004](../FEAT-004-navegacion-rutas/spec.md) y
  [guía de navegación](../../../docs/development/frontend-navigation.md):
  registro, política de acceso, errores, redirecciones y recuperación vigentes.
- [AccessForm](../../../src/frontend/src/features/auth/AccessForm.tsx),
  [useAccess](../../../src/frontend/src/features/auth/useAccess.ts) y
  [pruebas de integración](../../../src/frontend/src/app/App.test.tsx):
  formulario compartido y coordinación actuales.
- [AGENTS.md](../../../AGENTS.md): etapas SDD, revisiones y aprobaciones.

La base se comprobó por lectura. No se ejecutó la aplicación ni se obtuvieron
nuevas capturas durante esta preparación; la evidencia de FEAT-007 corresponde
a esa feature. Figma continúa fuera de este flujo.

## 3. Usuarios y alcance

Personas sin sesión que desean crear su propia cuenta. El cambio comprende
la presentación de `/registro`, incluidos comprobación de sesión, error y
recuperación. El formulario mantiene correo electrónico, contraseña y
confirmación de contraseña, junto con su ayuda de seguridad y sus mensajes.

El enlace existente a `/ingresar` conserva su destino. El login mantiene el
resultado de FEAT-007; cuestionario, perfil, dashboard y página desconocida
conservan su presentación y comportamiento.

## 4. Propuesta visual

| Zona | Presentación propuesta |
|---|---|
| Identidad | Marca MEDLINK original, K2D local y cabecera pública del login. |
| Fondo y superficies | Fondo `#edefef`, tarjeta `#fffbfb`, borde `#dfdddd`, azul `#023c77` y esquinas amplias de la referencia implementada. |
| Escritorio | Panel azul de presentación a la izquierda y tarjeta del registro a la derecha, con altura suficiente para los tres campos, ayuda y mensajes completos. |
| Presentación | Mantener «Tu historia de salud, contigo» y la descripción del espacio personal del login, como identidad común de ambas pantallas. |
| Formulario | «Crear tu cuenta», «Usa tu correo y una contraseña personal.», campos actuales, ayuda de contraseña, botón de creación y enlace «Ya tengo cuenta. Iniciar sesión». |
| Estados | Comprobación de sesión, avisos, errores generales y por campo, envío pendiente y recuperación integrados en la tarjeta. Mensajes legibles y distinguibles sin depender solo del color. |
| Móvil | Una columna, presentación breve y formulario prioritario. Ayuda y errores se ajustan al ancho disponible; desplazamiento vertical natural. |

Espaciado y proporciones se ajustarán al contenido durante la implementación
aprobada. No se mostrarán cuentas ni antecedentes de ejemplo en la pantalla pública.

## 5. Reglas funcionales y límites

- Conservar etiquetas, campos obligatorios, tipos, autocompletado, validaciones
  y ayuda actuales; correo con `email` y ambas contraseñas con `new-password`.
- Mantener confirmación de contraseñas, política vigente y errores del servidor,
  incluidos correo registrado, contraseña rechazada, cuotas y protección CSRF.
  El diseño no modifica esas reglas ni sus mensajes.
- Mantener «Procesando…», bloqueo de campos, envío y enlace durante la operación,
  y ausencia de reenvíos automáticos. Un registro incierto conserva el aviso
  de intentar iniciar sesión antes de registrar de nuevo ese correo.
- El registro confirmado vuelve al login con su aviso y no inicia sesión.
  El ofrecimiento del perfil continúa al primer ingreso, según el flujo vigente.
- Conservar redirección de cuentas autenticadas, gestión de sesión y reintentos
  explícitos. Comprobación y error de sesión no muestran información privada.
- Mantener título de página, jerarquía de encabezados, etiquetas, asociaciones
  de errores, avisos y foco. Salir del formulario descarta ambas contraseñas y
  errores; volver no restaura credenciales ni repite la escritura.
- Reutilizar los recursos existentes. No incorporar campos de perfil o salud,
  nuevas opciones de acceso, mostrar contraseña, acceso social, verificación de
  correo, recuperación de cuenta ni casillas o enlaces a políticas nuevas.
- El alcance es visual y frontend: sin dependencias nuevas, cambios de API,
  backend, migraciones ni almacenamiento de credenciales.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | `/registro` presenta la marca, K2D, colores y superficies del login, con panel azul y formulario en dos columnas en escritorio. |
| CA-02 | A 360 y 1280 px, campos, ayuda, avisos y errores completos son legibles, los recursos locales cargan y no hay desplazamiento horizontal. |
| CA-03 | Se conservan los tres campos y su autocompletado, validación de confirmación, errores de servidor, envío pendiente y bloqueo. Cuotas, CSRF y registro incierto mantienen sus mensajes y reintentos explícitos. |
| CA-04 | El registro se recorre mediante teclado, con etiquetas, foco visible, título y encabezados coherentes; los errores conservan anuncio, foco y asociaciones con los campos. |
| CA-05 | El registro confirmado lleva al ingreso con confirmación sin autenticar. Enlace al login, redirecciones y primer ofrecimiento del perfil conservan el recorrido vigente; navegar descarta ambas contraseñas y no reenvía operaciones. |
| CA-06 | Comprobación, error y recuperación de sesión en `/registro` usan la presentación nueva sin revelar datos privados. Login, cuestionario, perfil, dashboard y página desconocida conservan su presentación y comportamiento. |
| CA-07 | Se usan el stack y recursos locales existentes, sin dependencias nuevas, cambios de API, backend, almacenamiento ni funciones adicionales. |
| CA-08 | Quedan controles pertinentes, evidencia visual en desarrollo y preview a los anchos acordados, documentación y revisión técnica independiente sin bloqueos críticos o altos. El cierre requiere revisión final del usuario. |

## 7. Estado y siguientes etapas

La solicitud inicial seleccionó la creación de cuenta y la referencia visual
del login. El usuario aprobó después esta especificación el 2026-11-04 y autorizó
preparar únicamente el plan técnico de alto nivel, previa consulta de decisiones
técnicas relevantes pendientes. Posteriormente aprobó el plan y autorizó preparar
solo las tareas desde ambos documentos, sin decisiones nuevas ni código.

El [plan técnico](plan.md) y el [desglose](tasks.md) están aprobados;
el usuario autorizó implementar el 2026-11-04. La revisión independiente del SDD
completo precedió a esa autorización. La implementación se verificó con datos
ficticios, distinguiendo API real, estados controlados y pruebas DOM; la revisión
técnica de código quedó sin hallazgos pendientes. El usuario aprobó la revisión
final y el cierre el 2026-11-04; registro en
[tasks.md](tasks.md#14-revisión-final-y-cierre--2026-11-04).
La matriz de navegadores y equipos conserva el diferimiento vigente del roadmap.

## 8. Registro de la solicitud

| Fecha | Hecho | Alcance |
|---|---|---|
| 2026-11-04 | El usuario solicita «hay hacer lo mismo pero con la parte de la creacion de cuenta». | Selecciona el registro para extender el estilo implementado del login. Se prepara esta especificación en borrador, sin aprobar el SDD ni cerrar FEAT-007. |
| 2026-11-04 | El usuario aprueba `spec.md` y solicita un plan técnico directo de alto nivel, sin redundancia con la especificación y con consulta previa de decisiones relevantes pendientes. | Aprueba la especificación y autoriza preparar únicamente `plan.md`; prohíbe implementar código y generar `tasks.md` en esta etapa. |
| 2026-11-04 | El usuario aprueba `plan.md` y solicita tareas pequeñas, ordenadas y verificables, con resultado observable, exclusivamente desde spec y plan. | Aprueba el plan y autoriza preparar `tasks.md` sin decisiones nuevas; mantiene prohibida la implementación. |
| 2026-11-04 | El usuario indica «implementalo» tras recibir las tareas y su revisión independiente. | Aprueba las tareas y autoriza implementar y verificar el SDD completo; revisión final y cierre permanecen pendientes. |
| 2026-11-04 | El usuario solicita «marca como completadas las features» tras la entrega de FEAT-007 y FEAT-008. | Aprueba el resultado final y el cierre de ambas features; no autoriza integración, publicación ni inicio de otra feature. |
