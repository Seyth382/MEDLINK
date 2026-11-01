# FEAT-003 — Identidad y acceso

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-10-29.
Última actualización: 2026-10-31.
Aprobación del documento completo: Usuario, 2026-10-29.
Ajuste de alcance aprobado por el usuario: 2026-10-31, compatibilidad diferida.
Autorización vigente: Implementar spec, plan y tareas, aprobadas por el usuario
el 2026-10-30. Revisión final y cierre aprobados por el usuario el 2026-10-31.
Estado de la feature: Completada en el alcance ajustado.

## 1. Problema y objetivo

MEDLINK dispone de frontend, backend y PostgreSQL integrados, pero las cuentas
solo se crean con herramientas internas. No existe un recorrido de registro ni
inicio/cierre de sesión desde el navegador. Las funcionalidades del historial
necesitan una identidad de sesión comprobable antes de exponer datos privados.

Esta feature define el primer recorrido funcional: una persona crea su cuenta,
inicia sesión con correo y contraseña, consulta su identidad actual en una
pantalla privada mínima y cierra sesión. El backend decide si la sesión y la
cuenta permiten acceder; la interfaz comunica estados y fallos sin anticipar
pantallas ni datos clínicos.

El usuario aprobó el documento completo el 2026-10-29, incluidas las políticas
D-04–D-06, y autorizó preparar el plan técnico después de consultar las decisiones
técnicas relevantes pendientes. No autorizó tareas ni implementación.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md): cuenta común, historia del titular,
  roles provisionales y alcance del MVP.
- [Arquitectura](../../constitution/architecture.md): sesiones Django, CSRF,
  mismo origen y autorización por operación, recurso y campo.
- [Stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): herramientas aprobadas,
  interfaz en español y verificaciones reales de autenticación y CSRF.
- [Roadmap](../../constitution/roadmap.md): identidad después de la fundación;
  validación de Windows, navegadores y teléfonos diferida fuera del cierre y
  avance, por ajuste aprobado el 2026-10-31.
- [FEAT-002](../FEAT-002-inicializacion-backend/spec.md) y sus
  [tareas](../FEAT-002-inicializacion-backend/tasks.md): base cerrada el 2026-10-29,
  identidad estable por correo, PostgreSQL, Compose y límites de implementación.
- [Guía del backend](../../../docs/development/backend.md): funcionamiento actual.
- [AGENTS.md](../../../AGENTS.md) y
  [guía de revisión](../../../docs/development/technical-review.md): etapas,
  autorizaciones y revisión independiente antes de implementar.

Base al preparar esta especificación el 2026-10-29: `accounts.User` con
identificador estable, correo normalizado, contraseña
con hash, actividad y permisos técnicos Django. La autenticación interna y la
unicidad concurrente ya tenían evidencia. Todavía no había API de registro o sesión,
política explícita de contraseñas de producto ni roles de producto asignados.
La ruta pública `/api/health/` y su contrato deben conservarse.

## 3. Usuarios y recorridos

| Persona o estado | Recorrido esperado |
|---|---|
| Visitante sin cuenta | Abre registro, introduce correo y contraseña con confirmación, corrige errores y recibe confirmación de creación. Después inicia sesión explícitamente. |
| Persona con cuenta activa | Inicia sesión, ve una pantalla privada mínima con su correo y puede cerrar sesión. |
| Persona con sesión válida | Recarga o abre la aplicación y recupera su identidad desde el servidor, sin introducir de nuevo la contraseña mientras la sesión siga vigente. |
| Persona con sesión vencida o cuenta inactiva | Pierde acceso a la pantalla privada y recibe una indicación para volver a autenticarse, sin datos privados retenidos en pantalla. |
| Persona con fallo de conexión | Recibe un error recuperable; la aplicación no presenta como confirmado un registro, ingreso o cierre cuyo resultado desconoce. |

La pantalla privada solo acredita acceso e identidad. No representa todavía el
panel de salud, el perfil ni una pantalla administrativa.

## 4. Alcance y reglas

### Registro e identidad

- Registro con correo, contraseña y confirmación de contraseña. Sin nombre,
  profesión, RUT ni campos clínicos en esta feature.
- Reutilizar la identidad aprobada: correo obligatorio y válido, recortado en
  sus extremos y normalizado a minúsculas; sin fusionar puntos ni alias `+`.
  Su cambio no forma parte de esta feature.
- Cuenta activa inmediatamente, sin verificación por correo, conforme a D-02.
  No presentar el correo como verificado ni la identidad como acreditada.
- Crear una cuenta ordinaria con capacidades de Usuario; el registro no asigna
  Soporte, Administrador, permisos arbitrarios, personal técnico ni superusuario.
  La representación y asignación de roles del personal se difieren según D-03.
- El cliente no puede elegir identificador, actividad, grupos o privilegios.
  Los campos ajenos al contrato se rechazan sin efectos persistentes.
- La cuenta solo se confirma cuando queda persistida. Una identidad duplicada,
  incluso bajo concurrencia o variantes de mayúsculas, no crea otra cuenta ni
  modifica la existente. El rechazo explica que no se pudo usar ese correo;
  esta regla hace visible su indisponibilidad únicamente en registro.
- El registro no inicia sesión automáticamente: tras el éxito se ofrece iniciar
  sesión. Un fallo con resultado incierto no provoca reenvío automático; se
  indica intentar el acceso antes de volver a registrar la misma identidad.

### Contraseña y acceso

Política aprobada con esta especificación:

- Contraseña de 12 a 128 caracteres, con confirmación coincidente. Admitir
  espacios y caracteres Unicode sin recortar ni cambiar el valor introducido.
- Rechazar contraseñas comunes, completamente numéricas o demasiado similares
  al correo. No exigir combinaciones arbitrarias de mayúsculas y símbolos.
  El plan concretará los mecanismos compatibles con el stack existente.
- La validación autoritativa se ejecuta en el backend antes de guardar;
  la interfaz muestra las reglas y errores en español. No registrar contraseñas,
  enviarlas por URL ni devolverlas en respuestas o datos de cuenta.
- Acceso con correo y contraseña; normalizar únicamente el correo. La política
  de alta no impide autenticar cuentas internas existentes con credenciales
  válidas por ser anteriores a esa política.
- Credenciales erróneas, identidad inexistente y cuenta inactiva producen el
  mismo mensaje de acceso rechazado, sin revelar cuál condición se produjo.
- Limitar intentos repetidos de registro y acceso. Los umbrales, el alcance de
  los contadores y la recuperación se concretarán y revisarán en el plan antes
  de implementar; no habrá suspensión persistente automática de cuentas ni
  bloqueo global de una identidad basado solo en su correo enviado por terceros.

### Sesión y estado de cuenta

- Sesiones Django y cookies; sin tokens de autenticación en almacenamiento web.
  Mantener frontend y API bajo el mismo origen mediante la integración existente.
- Duración: 12 horas desde el ingreso, sin renovación por actividad
  ni opción «recordarme». Recargar o reabrir el navegador conserva el acceso si
  la cookie y la sesión siguen vigentes; no se promete expiración al cerrar una
  pestaña. La sesión puede terminar antes por cierre explícito o inactividad de
  la cuenta. La duración está aprobada con esta spec.
- Obtener del servidor el estado de sesión al entrar o recargar. Distinguir
  comprobación en curso, visitante, cuenta autenticada y fallo de comunicación;
  no confundir una caída de API con sesión anónima.
- La consulta autenticada devuelve solo identificador y correo propios. La
  consulta anónima de estado no revela cuentas existentes. No publicar listados
  ni consultas de cuentas por identificador o correo.
- El ingreso renueva la identidad de sesión y el cierre invalida en el servidor
  la sesión actual. Tras cerrar, la cookie anterior no permite recuperar acceso.
  Otras sesiones de la misma cuenta no se cierran desde esta operación.
- Una cuenta marcada inactiva mediante herramientas internas pierde acceso en
  la siguiente comprobación o solicitud protegida, incluida una sesión previa.
  No se implementa interfaz ni API para suspender o reactivar cuentas.
- Al detectar expiración o rechazo de sesión, retirar la identidad mostrada y
  volver al acceso. Otra pestaña puede detectar el cambio en su siguiente
  comprobación; no se requiere sincronización instantánea entre pestañas.
- Registro e ingreso solo operan sin una sesión autenticada; desde una sesión
  válida se muestra la pantalla privada y se exige cerrar antes de cambiar de
  cuenta. El cierre repetido sin sesión se considera ya cerrado.

### Permisos, CSRF y límites de datos

- Verificar sesiones y actividad en el backend. Una ruta o componente oculto
  no sustituye la protección de API.
- Mantener autenticación requerida por defecto; declarar excepciones únicamente
  para registro, ingreso y consultas mínimas de estado/preparación CSRF, además
  de la comprobación técnica ya existente. Las consultas de preparación no
  modifican cuentas ni autentican por sí mismas.
- Proteger las escrituras con CSRF, también registro, ingreso anónimo y cierre.
  Las solicitudes sin protección válida se rechazan sin crear cuentas, cambiar
  identidad ni cerrar sesiones. No realizar estas acciones mediante GET.
- No conceder acceso clínico por sesión, flags técnicos o función de personal;
  los permisos sobre documentos e historiales corresponden a futuras features.
- Usar únicamente cuentas y contraseñas ficticias en pruebas. No incorporar
  secretos, cookies, cuerpos de autenticación ni datos personales a logs o fixtures.
- Mantener localhost y los recursos aislados de desarrollo. El plan detallará
  cookies y errores compatibles con este entorno; no se habilita producción.

### Interfaz y recuperación de fallos

- Pantallas de registro, acceso y cuenta actual en español, con navegación entre
  ellas, etiquetas explícitas, teclado, foco y errores asociados a sus campos.
- Diseño adaptable, sin presentar datos médicos vacíos como si estuvieran
  disponibles. No usar los mockups académicos como decisiones visuales aprobadas.
- Deshabilitar envíos duplicados mientras haya una operación pendiente. No
  reintentar escrituras automáticamente ni declarar éxito por recibir una
  respuesta de transporte sin comprobar el resultado de la aplicación.
- Si se pierde la respuesta de ingreso o cierre, recuperar el estado de sesión
  del servidor antes de afirmar su resultado; si también falla esa consulta,
  mostrar incertidumbre y permitir comprobar de nuevo sin exponer identidad previa.
- Si el servidor rechaza CSRF, permitir preparar de nuevo la protección y un
  nuevo envío explícito. El plan definirá rutas, esquemas, códigos y recuperación
  HTTP sin cambiar estas reglas.

## 5. Fuera de alcance

- Recuperación o cambio de contraseña, cambio de correo, verificación por correo,
  proveedores de mensajería, MFA, acceso social y gestión de dispositivos/sesiones.
- Perfil, profesión, búsqueda, resumen de salud, documentos, extracción, historial,
  compartición y aceptación de informes.
- Asignación/combinación de roles de personal, paneles de Soporte o Administrador,
  gestión de cuentas y publicación de Django admin.
- Borrado de cuentas, retención, migraciones destructivas y cambios del identificador.
- Publicación, HTTPS, despliegue, respaldos, CI/CD y endurecimiento de producción.
- Nuevas bibliotecas, contratos HTTP y herramientas de navegación elegidos por
  anticipación: el plan justificará lo necesario dentro del stack aprobado.
- Comprobación en Windows/PowerShell y matriz de navegadores de escritorio y
  teléfonos reales. Desde el ajuste aprobado el 2026-10-31 se conservan como
  validación diferida en el roadmap, sin condicionar el cierre de esta feature
  ni el avance de las siguientes. El diseño adaptable sigue siendo obligatorio.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | Una persona registra una cuenta ficticia activa desde el navegador, con correo válido y contraseña conforme a la política, y recibe confirmación solo tras persistir; después inicia sesión explícitamente. |
| CA-02 | Correos ausentes, inválidos o duplicados, contraseñas inválidas y confirmación distinta se rechazan sin crear una cuenta parcial. Solicitudes concurrentes con el mismo correo solo dejan una cuenta y un rechazo controlado, sin error interno. |
| CA-03 | Enviar campos de privilegios, actividad o identidad fuera del contrato no crea ni modifica cuentas. Una cuenta registrada es ordinaria y no obtiene capacidades de personal. |
| CA-04 | El ingreso real por HTTP admite correo con espacios exteriores o distinta capitalización y contraseña correcta; rechaza credenciales erróneas, cuenta inexistente e inactiva con mensaje equivalente. No se sustituyen estas pruebas por autenticación forzada. |
| CA-05 | Ingreso, recarga y reapertura con sesión vigente recuperan solo la identidad propia. La sesión cumple la duración aprobada, no se renueva por actividad y no utiliza tokens en almacenamiento web. |
| CA-06 | Un visitante no accede a la consulta privada de cuenta. Dos cuentas ficticias distintas solo recuperan su propia identidad; ninguna operación de esta feature consulta o edita cuentas ajenas. |
| CA-07 | Cerrar sesión invalida su acceso en el servidor; reutilizar la cookie anterior falla. Repetir cierre sin sesión es seguro y otras sesiones independientes no se invalidan por esta acción. |
| CA-08 | Una sesión vencida o de cuenta desactivada deja de autorizar solicitudes; la interfaz retira la identidad anterior al detectarlo y permite volver al acceso. |
| CA-09 | Con CSRF activado y recorridos HTTP reales, las escrituras sin protección válida se rechazan sin efectos, también registro e ingreso anónimos; con protección válida funcionan. GET no crea cuentas, inicia ni cierra sesión. |
| CA-10 | Se verifican límites de intentos y recuperación según el plan aprobado, sin suspender permanentemente cuentas ni bloquear globalmente una identidad solo por su correo aportado por terceros. |
| CA-11 | Caídas de API, errores de validación, rechazo CSRF y pérdida de respuestas producen mensajes veraces y recuperación conforme a la sección 4; no hay reenvíos automáticos ni identidad previa atribuida a una sesión desconocida. |
| CA-12 | Registro, acceso y cuenta actual se recorren en español mediante teclado, con etiquetas, foco y errores comprensibles. El contenido no desborda a 360 y 1280 px en el navegador integrado de macOS. |
| CA-13 | Se repite desde copia limpia la instalación, arranque, edición y previsualización en macOS con el recorrido integrado; se registran versiones, comandos y resultados reales. |
| CA-14 | Retirado del alcance de cierre por decisión del usuario del 2026-10-31. El identificador se conserva para trazabilidad de la matriz real diferida; no es un criterio vigente ni una comprobación realizada. |
| CA-15 | Pasan los controles backend/frontend pertinentes, pruebas de integración con PostgreSQL y CSRF real, tipos, build y comprobación de migraciones aplicables. No se alteran datos de desarrollo al ejecutar/limpiar pruebas y `/api/health/` mantiene su contrato. |
| CA-16 | Documentación operativa, evidencia y límites quedan actualizados; la revisión técnica de código no deja bloqueos críticos/altos pendientes y el usuario revisa el resultado antes del cierre. |

La implementación y las comprobaciones del 2026-10-30 se trazan en las
[tareas](tasks.md#12-evidencia-de-implementación--2026-10-30). La evidencia cubre
CA-12 y CA-13 en su alcance ajustado. La matriz real se mantiene diferida fuera
del cierre. El usuario aprobó el resultado y solicitó cerrar la feature el
2026-10-31; CA-16 queda cubierto por esa aprobación y las revisiones registradas.

## 7. Verificación y preparación técnica posterior

La implementación usará el entorno integrado existente con datos ficticios y
PostgreSQL de pruebas separado. Las comprobaciones sensibles deben recorrer
registro, autenticación, cookies y CSRF reales, además del comportamiento de UI.

El alcance de cierre usa macOS, navegador integrado y tamaños de 360 y 1280 px.
Por decisión del usuario del 2026-10-31, las comprobaciones heredadas de FEAT-001
y FEAT-002 en Windows, navegadores y teléfonos se retoman cuando se disponga de
los equipos y se acuerde su ejecución. Su seguimiento permanece en el roadmap
y sus procedimientos en T38–T42; no bloquean esta feature ni el desarrollo
posterior y no se presentan como exitosas. Se conserva el diseño adaptable.

El [plan técnico](plan.md), preparado como borrador después de las consultas,
concreta contratos HTTP, navegación, validación de contraseñas, cookies,
expiración, limitación de intentos y verificación sin dependencias nuevas. Antes de elegir mecanismos dependientes de herramientas
externas se consultará documentación oficial compatible con las versiones
fijadas. Esta especificación se deriva de las fuentes locales y no acredita una nueva
consulta técnica externa ni el funcionamiento de esas selecciones futuras.

## 8. Decisiones y revisión documental

| ID | Decisión | Estado |
|---|---|---|
| D-01 | Recuperación de contraseña en una feature posterior. | Confirmada por el usuario, 2026-10-29. |
| D-02 | Activación inmediata, sin verificar correo en esta etapa con datos ficticios. | Confirmada por el usuario, 2026-10-29. |
| D-03 | Registro como Usuario; asignación de Soporte y Administrador en otra feature. | Confirmada por el usuario, 2026-10-29. |
| D-04 | Registro sin ingreso automático; contraseña de 12–128 caracteres y validaciones de la sección 4. | Aprobada con la spec por el usuario, 2026-10-29. |
| D-05 | Sesión de 12 horas desde el ingreso, sin renovación por actividad ni «recordarme»; cierre de la sesión actual. | Aprobada con la spec por el usuario, 2026-10-29. |
| D-06 | Rechazo explícito de correo no disponible en registro; mensaje uniforme en ingreso. | Aprobada con la spec por el usuario, 2026-10-29. |
| D-07 | Diferir Windows y matriz de navegadores/teléfonos fuera de los requisitos de cierre y del avance de desarrollo; retomar su comprobación cuando se acuerde y haya equipos. Conservar diseño adaptable y evidencia real. | Ajuste aprobado por el usuario, 2026-10-31; sustituye la obligación anterior del primer recorrido funcional. |

| Fecha | Hecho | Efecto |
|---|---|---|
| 2026-10-29 | El usuario solicita cerrar FEAT-002 y comenzar la planificación de la siguiente feature. | Autoriza el cierre previo y preparar esta especificación; no aprueba el nuevo alcance ni autoriza plan, tareas o implementación. |
| 2026-10-29 | El usuario responde las tres consultas de alcance. | Confirma D-01, D-02 y D-03; el resto del documento conserva estado de borrador. |
| 2026-10-29 | El usuario aprueba expresamente `spec.md` y solicita `plan.md`, directo y de alto nivel, previa consulta de decisiones técnicas relevantes pendientes. | Aprueba la especificación completa y autoriza preparar exclusivamente el plan; prohíbe implementar código y generar `tasks.md` todavía. |
| 2026-10-29 | El usuario elige contadores atómicos PostgreSQL con tabla técnica nueva, acepta los límites consultados y navegación con estado React en una URL. | Confirma las decisiones técnicas registradas en el [plan](plan.md#1-base-y-decisiones-técnicas); no aprueba por inferencia el plan completo ni autoriza tareas o código. |
| 2026-10-29 | El usuario aprueba expresamente `plan.md` y solicita `tasks.md` exclusivamente desde spec y plan, sin decisiones nuevas y con consulta si falta una decisión. | Aprueba el plan y autoriza preparar solo las tareas; no aprueba el desglose por anticipación ni permite implementar código. |
| 2026-10-31 | El usuario solicita retirar las comprobaciones de compatibilidad de los requisitos actuales para realizarlas más adelante. | CA-12 y CA-13 se ajustan a macOS comprobado; CA-14 y T38–T42 quedan fuera del cierre y avance, con seguimiento diferido y diseño adaptable obligatorio. No aprueba el cierre de FEAT-003. |
| 2026-10-31 | El usuario solicita marcar FEAT-003 como completada y continuar con la siguiente feature. | Aprueba el resultado y el cierre en el alcance ajustado; autoriza comenzar la especificación siguiente, sin aprobarla ni autorizar plan, tareas o implementación por inferencia. |

Revisión vigente: el diseño SDD completo fue revisado sin hallazgos por
`technical-reviewer` el 2026-10-29 (informe en plan). El usuario aprobó las tareas
y autorizó implementar el 2026-10-30. La revisión de implementación y el cierre
se registran en tareas. La aprobación final del usuario del 2026-10-31 cierra
la feature en el alcance ajustado; T38–T42 permanecen diferidas sin realizar.

Comprobación documental del 2026-10-29: ocho documentos revisados en UTF-8/LF
con salto final, 84 enlaces locales y sus anclas válidos, estados de cierre y
borrador coherentes y `git diff --check` sin incidencias. FEAT-003 contiene solo
esta especificación y sus 16 criterios propuestos. No se ejecutaron pruebas de
aplicación ni se modificó código, dependencias o configuración de ejecución.

La comprobación documental anterior describe la preparación del borrador. La
aprobación posterior habilita el plan, pero no acredita cumplimiento de criterios
ni funcionamiento implementado. Las consultas previas sobre almacenamiento de
contadores, umbrales de intentos y navegación fueron respondidas por el usuario.
El plan técnico quedó aprobado posteriormente; las tareas y la implementación
fueron autorizadas el 2026-10-30. Ese día el usuario confirmó dejar pendientes
las pruebas en equipos no disponibles, conservando entonces los criterios.
El ajuste del 2026-10-31 retira esas comprobaciones de los requisitos actuales;
la revisión final y el cierre fueron aprobados después por el usuario el mismo día.
