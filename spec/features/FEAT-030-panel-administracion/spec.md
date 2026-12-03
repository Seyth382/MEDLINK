# FEAT-030 — Panel de administración

Estado del documento: alcance inicial aprobado por el usuario.
Fecha de preparación: 2026-12-03.
Aprobación del alcance inicial: Usuario, 2026-12-03. Véase la sección 8.

## 1. Propósito

El personal necesita gestionar el acceso a MEDLINK y consultar el resultado de
sus actuaciones. Se propone una pantalla de Administración con un directorio de
cuentas, gestión de personal, auditoría y consulta de incidencias escaladas
cuando exista el flujo de Soporte.

El panel opera sobre cuentas y registros administrativos. La titularidad, la
visibilidad elegida y los permisos de colaboración siguen rigiendo el acceso a
datos de salud. Solo el titular puede aceptar aportes a su historial.

Fuentes: [misión y roles](../../constitution/mission.md#roles-de-la-plataforma),
[arquitectura](../../constitution/architecture.md#10-soporte-administración-y-auditoría)
y [fase 6](../../constitution/roadmap.md#fase-6--soporte-y-administración).

## 2. Entrada y permisos

- **Administrador.** Entra a Administración con una cuenta activa y el rol de
  producto explícitamente asignado. Tiene acceso a las operaciones propuestas
  en las secciones siguientes.
- **Soporte.** Atiende y escala problemas desde su propio flujo cuando esté
  disponible. El rol de Soporte por sí solo no permite abrir Administración,
  gestionar cuentas o roles ni consultar la auditoría administrativa.
- **Usuario.** Usa las funciones personales y de colaboración según sus
  permisos. El registro público sigue creando cuentas de usuario ordinario.

El servidor verifica sesión, rol y alcance de la operación para la lista, el
detalle y cada cambio. Los indicadores técnicos de Django y la profesión
declarada no otorgan permisos de producto. Al perder el rol, cerrar sesión o
cambiar de cuenta, la interfaz retira los datos administrativos al detectar el
cambio y descarta respuestas pendientes de la sesión anterior.

## 3. Cuentas

- Es la vista inicial. El directorio permite buscar por correo o identificador
  de cuenta y distinguir los estados «Activa» y «Suspendida». El detalle muestra
  identificador, correo, rol y estado. La lista y el detalle se limitan a esos
  datos administrativos. Una cuenta ya inactiva por otro motivo aparece como
  «Inactiva» y se mantiene fuera de la reactivación de este panel.
- Una cuenta ordinaria o de Soporte se puede suspender y posteriormente
  reactivar. Se muestra la cuenta objetivo y el efecto de la acción antes de
  confirmar. Se propone exigir un motivo de un catálogo administrativo, como
  «Revisión de seguridad» o «Incidencia resuelta», sin texto libre.
- La suspensión bloquea nuevos ingresos y deja sin acceso a las sesiones
  existentes en su siguiente solicitud protegida. Tras reactivar, la persona
  inicia sesión de nuevo. Las sesiones anteriores a la suspensión no recuperan
  el acceso, aunque no se hayan usado durante la suspensión.
- Se conservan la cuenta, el historial, los originales, la autoría y los
  permisos registrados. Durante la inactividad se aplican las reglas vigentes
  de [perfiles](../FEAT-016-busqueda-perfiles/spec.md),
  [compartición](../FEAT-017-comparticion-documentos/spec.md) y
  [aportes](../FEAT-018-aportes-informes/spec.md). Por ejemplo, los documentos
  compartidos por un titular suspendido dejan de estar disponibles mientras
  dure la suspensión. La reactivación no restaura permisos revocados.
- La interfaz distingue carga, lista vacía, cuenta no disponible y fallo. Si
  se pierde la respuesta de un cambio, se vuelve a consultar el estado y su
  registro antes de ofrecer repetir la acción.

## 4. Personal

El directorio muestra las cuentas con funciones de Soporte o Administrador y su
estado. Para la primera versión se propone que un Administrador pueda asignar
Soporte a una cuenta ordinaria activa y retirar ese rol. El cambio exige
confirmación y motivo. La retirada impide nuevas operaciones de Soporte en las
sesiones abiertas a partir de la siguiente solicitud y conserva la autoría de
las actuaciones previas.

Se propone habilitar las cuentas de Administrador mediante un procedimiento
interno autorizado. Quedan fuera del panel inicial el alta y retiro de ese rol
y los cambios sobre cuentas administrativas o privilegiadas de Django. El plan
deberá detallar cómo habilitar la primera cuenta administrativa y cómo recuperar
acceso administrativo si se pierde.

## 5. Auditoría e incidencias

### Auditoría

- Lista de solo lectura de cambios de estado y de rol, con fecha y hora,
  identificador de la cuenta que actuó, acción, objetivo, motivo y resultado.
  La vista consulta los eventos persistidos en orden del más reciente al más
  antiguo.
- Cada cambio aplicado queda registrado con su resultado. Ante dos solicitudes
  concurrentes o repetidas para el mismo estado, se distingue el cambio real de
  un intento que ya no aplica. Un fallo al guardar el registro de un cambio
  impide aplicar ese cambio. La política sobre el registro de intentos
  denegados y la retención queda por definir.
- Los eventos visibles en el panel excluyen contenido clínico, credenciales,
  identificadores de sesión y archivos. Identificar una cuenta o incidencia
  en la auditoría no concede permiso sobre sus recursos.

### Incidencias

La maqueta propone una vista de solo lectura de incidencias escaladas por
Soporte, con identificador, categoría, estado, fecha y código técnico depurado
cuando corresponda. Su habilitación depende de un flujo aprobado que produzca
esas incidencias y defina cuáles actuaciones de Soporte se verán en Auditoría.
Cuentas, Personal y la auditoría de acciones administrativas pueden funcionar
antes. La aplicación solo mostrará la sección de Incidencias cuando haya un
flujo conectado, incluso si aún no hay incidencias escaladas.

## 6. Primera entrega y decisiones pendientes

- La primera entrega incluye Cuentas, Personal y Auditoría. Incidencias se
  habilita al incorporar el flujo de Soporte.
- Confirmar los efectos comunicados a la persona cuya cuenta se suspende y el
  catálogo de motivos. La propuesta inicial mantiene el aviso de acceso
  indisponible y deja por decidir si procede una notificación específica.
- Confirmar quién queda autorizado a habilitar o retirar el rol Administrador.
  El mecanismo operativo se definirá en el plan. La gestión de ese rol desde
  la interfaz requeriría ampliar el alcance.

Quedan fuera de esta entrega la atención de casos por Soporte, la configuración
general de la plataforma, la recuperación de contraseña y la eliminación de
cuentas o datos. La vista administrativa no permite abrir o descargar documentos
clínicos, cambiar antecedentes ni actuar en nombre del titular.

## 7. Criterios de aceptación

| ID | Comprobación |
|---|---|
| CA-01 | Un Administrador activo abre Cuentas, busca por correo o ID y consulta solo los campos administrativos. Una cuenta ordinaria, una de Soporte sin rol Administrador, un superusuario técnico sin ese rol y una sesión anónima quedan sin acceso a la pantalla ni a sus operaciones directas. |
| CA-02 | Suspender exige motivo y confirmación. La cuenta bloquea nuevos ingresos y sus sesiones pierden acceso. Tras la reactivación puede iniciar una sesión nueva. Una sesión anterior a la suspensión que no hizo solicitudes mientras la cuenta estuvo suspendida sigue sin acceso después de reactivarla. Reactivar desde el panel está habilitado solo para cuentas suspendidas por este flujo. |
| CA-03 | Suspender conserva originales, historial, autoría y permisos registrados. En una prueba con dos cuentas, la compartición deja de ser efectiva mientras el titular está suspendido, y tras reactivar solo vuelve el acceso permitido por las reglas vigentes. Un permiso revocado sigue sin acceso. |
| CA-04 | Un Administrador puede asignar y retirar Soporte según el alcance. El servidor impide alterar roles o estados protegidos mediante solicitudes directas y no concede permisos clínicos por esos cambios. La retirada corta el acceso de Soporte en una sesión abierta y conserva la autoría anterior. |
| CA-05 | Cada cambio aplicado aparece una vez con actor, objetivo, motivo, fecha y resultado. Una repetición no se presenta como un nuevo cambio. Si falla la escritura del evento, tampoco se aplica el cambio. Perder la respuesta permite recuperar el resultado persistido. |
| CA-06 | Las listas, detalles, errores y auditoría de Administración no contienen archivos ni datos clínicos. El rol de personal por sí solo no permite consultar, modificar ni descargar información médica ajena. Aceptar aportes requiere ser titular. Al perder el acceso se ocultan los datos administrativos y se descartan las respuestas pendientes. |
| CA-07 | Con teclado o pantalla estrecha se puede buscar, consultar una cuenta y confirmar o cancelar una acción. Se distinguen los estados de carga, vacío y fallo y se permite recuperar la consulta. |
| CA-08 | Cuando se habilita la conexión de Soporte, un Administrador puede consultar los metadatos de las incidencias escaladas, sin expedientes clínicos ni texto técnico sin depurar. Antes de la conexión, la navegación se limita a las secciones disponibles. |

## 8. Registro de revisión y aprobación

- 2026-12-03. Borrador preparado a partir de la maqueta de Administración
  presentada en la conversación.
- 2026-12-03. El usuario aprobó el alcance inicial presentado y autorizó
  preparar el plan técnico. Las decisiones pendientes de la sección 6 se
  conservan para revisión.
