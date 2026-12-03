# FEAT-030 — Plan técnico del panel de administración

Estado del documento: plan aprobado por el usuario. Revisión técnica independiente del diseño completada.
Fecha de preparación: 2026-12-03.
Base: [alcance inicial aprobado](spec.md#8-registro-de-revisión-y-aprobación).
Aprobación del plan: Usuario, 2026-12-03. Véase la sección 7.

## 1. Componentes y dependencias

- Añadir las vistas administrativas a Cuentas, con rutas propias bajo
  `/api/administration/`. Mantener en Cuentas el estado de acceso, los roles y
  el registro de sus operaciones. Los módulos clínicos conservan sus
  autorizaciones de recurso. Esta entrega no incorpora rutas, estados de
  ejemplo ni almacenamiento de incidencias.
- Mantener los manifiestos actuales. El backend usa Python 3.13.18,
  Django 5.2.18, Django REST Framework 3.18.3 y PostgreSQL 17.11. El frontend usa
  React, TypeScript, Vite y Tailwind CSS con el lockfile de pnpm. La preparación
  no requiere dependencias nuevas. [Backend](../../../src/backend/pyproject.toml)
  · [Frontend](../../../src/frontend/package.json) · [Compose](../../../compose.yaml).

## 2. Roles y habilitación interna

- Una migración crea los grupos de producto para Soporte y Administrador.
  Usuario es la condición base sin grupo de personal. Los permisos
  administrativos exigen pertenencia explícita al grupo Administrador y
  cuenta activa. Las marcas técnicas de Django y sus permisos globales no
  se usan para conceder esta capacidad. La condición se comparte entre API
  y proyección de capacidades de la sesión. La profesión sigue siendo un
  atributo de perfil. [Grupos y permisos en Django 5.2](https://docs.djangoproject.com/en/5.2/ref/contrib/auth/).
- En esta entrega los grupos de personal son excluyentes. Una cuenta con rol
  de Soporte conserva las capacidades personales de cualquier titular. El
  panel solo concede Soporte a una cuenta ordinaria activa y solo retira
  Soporte a quien tiene ese rol, incluso si está suspendido. Se bloquean las
  mutaciones de interfaz sobre Administradores y cuentas privilegiadas de
  Django. Las futuras operaciones de Soporte deberán consultar el rol
  vigente en el servidor y revalidarlo para sus escrituras.
- Para habilitación y recuperación se propone un comando interno de Django.
  Un operador de infraestructura autorizado por el responsable del entorno
  lo usa para conceder o retirar Administrador en una cuenta existente. La cuenta
  que se habilita debe estar activa y tener contraseña utilizable. Debe
  carecer de rol de Soporte y de marcas de privilegio técnico. La primera
  cuenta y la de recuperación siguen la misma alta explícita sobre una cuenta
  ordinaria. El comando serializa los cambios de Administrador mediante un
  bloqueo del grupo, se niega a retirar el último Administrador elegible y
  permite dar de alta otro si no hay ninguno utilizable. La orden requiere
  identificador de la cuenta objetivo, identificador del operador y una
  referencia operativa autorizada. El proceso de autorización vincula
  actor, acción e ID exacto de la cuenta. Para conceder el rol exige constancia
  de alta interna controlada con entrega al titular autorizado o verificación
  del control de esa cuenta por un canal de confianza ya autenticado. El
  correo declarado en el registro público y una contraseña utilizable son
  insuficientes para acreditar titularidad. El comando exige una autorización
  vinculada a esos identificadores que provenga de la configuración
  operativa controlada del entorno. Si falta la autorización o la comprobación
  requerida, no aplica el cambio. La bitácora registra actor y referencia de
  autorización con identificadores opacos. Los recorridos de prueba usarán
  cuentas ficticias y cubrirán un correo prerregistrado por otra persona.
  [Registro público de FEAT-003](../FEAT-003-identidad-acceso/spec.md#4-alcance-y-reglas).

## 3. Suspensión, sesiones y concurrencia

- Conservar `is_active` como estado efectivo para reutilizar los controles de
  acceso y colaboración. Añadir una marca persistente de suspensión
  administrativa y una restricción que exija inactividad mientras la marca
  esté presente. La proyección distingue «Activa», «Suspendida» por este flujo e
  «Inactiva» por otras causas. Reactivar exige que el flujo administrativo
  haya registrado la suspensión. Las cuentas ya inactivas conservan su estado
  al migrar. [Modelo actual](../../../src/backend/apps/accounts/models.py).
- Añadir al usuario una generación de sesión con valor inicial cero. Solo la
  suspensión la incrementa en este flujo. Integrarla en el hash de sesión de
  Django, junto con la credencial existente, y conservar el cálculo anterior
  cuando la generación sea cero. Extender el método que usa Django 5.2 tanto
  para la clave actual como para las de respaldo, con un dominio propio para
  generaciones positivas. Al reactivar se conserva la generación
  incrementada, de modo que el servidor rechace cookies creadas antes de
  suspender, incluso si nunca se presentaron durante la suspensión. Las
  sesiones de cuentas no afectadas mantienen su contrato, incluido el
  vencimiento de 12 horas. La comprobación se aplica por el mecanismo normal
  de autenticación de Django a todas las rutas privadas. Si en una entrega
  futura hay que revertir el panel tras aplicar suspensiones, conservar la
  comprobación de generación en el backend que siga atendiendo sesiones.
  [Contrato de sesión de Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/default/#session-invalidation-on-password-change)
  · [Implementación de Django 5.2](https://github.com/django/django/blob/stable/5.2.x/django/contrib/auth/base_user.py).
- Ejecutar cada escritura administrativa en una transacción de PostgreSQL.
  Reutilizar el bloqueo ascendente de las filas de usuario para actor y
  objetivo. Comprobar dentro del bloqueo la actividad, el rol y la generación
  de sesión del actor, así como la elegibilidad y revisión administrativa del
  objetivo. La marca de suspensión, el estado efectivo, la generación de
  sesión y el evento se confirman conjuntamente. El comando interno usa el
  mismo bloqueo de usuario después del bloqueo del grupo y registra su
  cambio en la misma transacción. Verificar con conexiones reales que el orden
  es compatible con Compartición y Aportes. [Bloqueo actual](../../../src/backend/apps/accounts/services.py)
  · [Transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/#controlling-transactions-explicitly)
  · [Bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update).

## 4. API, confirmación y auditoría

| Operación | Contrato propuesto |
|---|---|
| Listar cuentas | `GET /api/administration/accounts/`, página acotada con orden estable por ID. |
| Buscar cuentas | `POST /api/administration/accounts/search/`, lectura paginada con CSRF. Enviar el correo o ID en el cuerpo para mantener el término fuera de la URL del navegador y del registro ordinario de URLs. Correo por coincidencia parcial literal sin distinguir mayúsculas e ID decimal por igualdad. Acotar tamaño y rechazar entradas inválidas o desconocidas. |
| Consultar una cuenta | `GET /api/administration/accounts/<id>/`, con correo, ID, rol, estado, revisión y acciones disponibles según la política. |
| Listar personal | `GET /api/administration/staff/`, misma proyección de listado, limitada a grupos de personal. |
| Cambiar acceso o rol de Soporte | `POST /api/administration/accounts/<id>/actions/` con acción, motivo, revisión esperada y UUID de la confirmación. Devuelve el evento aplicado o un resultado controlado de conflicto. |
| Consultar auditoría | `GET /api/administration/audit/` paginado, del más reciente al más antiguo, con desempate por ID. Permite buscar el resultado de una confirmación propia por UUID para reconciliar una respuesta perdida. |

- Reusar sesiones, JSON y `Cache-Control: no-store` de `AccessView`. Mantener
  la protección CSRF en las solicitudes POST. Verificar la cuenta esperada
  mediante un encabezado obligatorio `X-Administration-Account` y reutilizar
  el validador compartido por Calendario y Notificaciones, ubicándolo en
  Cuentas si corresponde sin cambiar sus contratos. El actor se obtiene de la
  sesión. Distinguir sesión ausente, falta de rol, CSRF fallido, objetivo no
  disponible y confirmación obsoleta. Autorizar antes de leer detalles o
  resultados de operaciones. [AccessView](../../../src/backend/apps/accounts/views.py)
  · [SessionAuthentication](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication).
- La revisión de una cuenta es el mayor identificador de evento aplicado
  al objetivo, o cero si no hay eventos. Se asigna con una secuencia
  ascendente al insertar el evento bajo el bloqueo de la cuenta. El orden de
  presentación por fecha e ID es independiente de la revisión. Un retroceso
  del reloj conserva la invalidación de confirmaciones anteriores. El detalle
  obtiene estado, pertenencia a grupos y revisión en una misma lectura
  consistente. Al confirmar se comprueba bajo el bloqueo antes de modificar.
  Un cambio concurrente devuelve un conflicto y exige volver a mostrar el
  estado y pedir una confirmación nueva. Una acción que ya no aplica no
  genera otro evento.
- Cada evento guarda un identificador de actor con tipo de origen (cuenta u
  operador interno), objetivo, acción, motivo de catálogo, fecha/hora UTC y
  resultado. Para comparar solicitudes conserva el UUID de confirmación,
  único por actor, y la revisión que acompañó la confirmación. Una repetición
  con el mismo UUID y los mismos parámetros devuelve el resultado original
  al actor todavía autorizado, incluso si una acción posterior cambió el
  objetivo. Se constata este caso antes de aplicar la precondición de estado
  a una escritura nueva. Reutilizar el UUID con parámetros distintos devuelve
  conflicto. Un fallo de persistencia del evento revierte el cambio.
  El listado de eventos es de solo lectura y excluye correos, texto libre,
  secretos y datos clínicos. La política de retención e intentos denegados
  queda pendiente; esta entrega no agrega borrado de eventos ni una bitácora
  de solicitudes rechazadas.
- Catálogo inicial propuesto, con códigos estables. «Revisión de seguridad»
  y «Solicitud de la persona titular» para suspender. «Incidencia resuelta»
  o «Solicitud de la persona titular» para reactivar. «Cambio de funciones»
  para asignar o retirar Soporte. Las cuentas suspendidas conservan el aviso
  genérico de acceso indisponible. Una notificación específica o un cambio al
  contrato público de ingreso queda pendiente de decisión.

## 5. Interfaz

- Incorporar «Administración» en la navegación de una sesión autorizada,
  con páginas para `/administracion/cuentas`, `/administracion/personal` y
  `/administracion/auditoria`. La ruta raíz del panel abre Cuentas. Para
  habilitar el enlace, `/api/auth/me/` informa la capacidad administrativa
  de la propia cuenta como un campo aditivo presente si está autorizada.
  Las páginas protegidas esperan confirmar la sesión y distinguen falta de
  acceso de error de conexión. El servidor comprueba el rol en cada ruta
  de API independientemente de la navegación.
- Reusar el cliente HTTP y el coordinador de sesión. Usar `privateQuery`
  para la búsqueda POST y `privateWrite` para cambios. Aislar consultas y
  formularios por cuenta de sesión y navegación. Al cambiar de cuenta o ruta,
  recuperar la pestaña o detectar pérdida de acceso, descartar respuestas
  obsoletas y retirar de pantalla los datos fuera del contexto vigente. Los
  términos de búsqueda y datos administrativos se conservan solo en memoria.
- La API devuelve códigos diferenciados para sesión vencida
  (`session_required`), falta de rol (`administration_required`) y cuenta
  cambiada (`account_changed`). Ante cualquiera de ellos en una solicitud
  vigente, retirar de inmediato los datos, selecciones y confirmaciones del
  panel, e invalidar todas sus solicitudes en vuelo. Coordinar la revalidación
  con el flujo existente y esperar una capacidad confirmada antes de volver a
  mostrar información. Descartar errores de una navegación o cuenta anterior.
  Un 403 de CSRF sigue su flujo específico de recuperación.
- Cuentas muestra directorio y detalle, en columnas en escritorio y apilados
  en pantalla estrecha. Personal lista las cuentas con rol de personal y
  permite abrir el mismo detalle. La asignación a una cuenta ordinaria parte
  de Cuentas. El detalle presenta las acciones permitidas y
  confirma el objetivo, el efecto y el motivo. Tras confirmar, renovar el
  detalle y las listas afectadas. Ante una respuesta ambigua consultar el
  detalle y el evento por UUID antes de ofrecer otro intento; diferenciar
  un resultado verificado de uno aún incierto. No repetir automáticamente
  una mutación. La confirmación y los estados son utilizables con teclado
  y con anuncios accesibles de validación y resultado.
- La sección de Incidencias queda sin enlace y sin ruta en esta entrega.
  El plan de Soporte deberá definir los metadatos depurados, la lectura
  administrativa y el registro de escalamiento antes de habilitarla.

## 6. Verificación prevista

| Criterio | Evidencia a obtener |
|---|---|
| CA-01, CA-06 | Matriz de acceso con sesión real para Administrador, Soporte, Usuario, personal técnico, superusuario técnico y sesión anónima. Acceso directo, CSRF válido/inválido, identidad cambiada, campos devueltos y regresión sobre lecturas, descargas y aceptación de aportes. |
| CA-02, CA-03 | Suspensión y reactivación con varias sesiones, incluida una cookie previa que no se presenta durante la suspensión. Cobertura de cuentas inactivas preexistentes, migración de sesiones vigentes, login concurrente y generación con claves de respaldo. Comprobar conservación de originales, revocación previa y acceso efectivo a documentos compartidos. |
| CA-04, CA-05 | Comando en base aislada con rechazo de una cuenta prerregistrada sin comprobar control, protección del último Administrador elegible, concurrencia de permisos bajo bloqueo, auditoría atómica con fallo simulado, confirmación previa obsoleta aunque el reloj retroceda, repetición tras acciones intermedias y recuperación ante pérdida de respuesta. |
| CA-07 | Recorridos en navegador con ambos anchos, teclado, búsqueda, cancelación, campos y errores. Con datos visibles, comprobar que falta de rol o cuenta cambiada retiran el panel de inmediato y que una respuesta exitosa anterior no lo repuebla. |
| CA-08 | Confirmar la ausencia de navegación y rutas de Incidencias en esta entrega. Verificar la consulta de incidencias escaladas con el futuro flujo de Soporte. |

Ejecutar los controles documentados de backend con base PostgreSQL aislada,
migraciones y Ruff, y los controles de frontend con formato, tipos, Vitest y
build. Registrar la evidencia tras la implementación autorizada.
[Comandos de verificación](../../../README.md#controles-integrados).

## 7. Revisión y decisiones pendientes

- 2026-12-03. Plan preparado tras aprobarse el alcance inicial. El usuario
  aprobó el plan y autorizó preparar las tareas y solicitar la revisión
  técnica independiente del diseño.
- Las identidades operativas reales y el catálogo definitivo de motivos
  quedan pendientes de confirmación.

## 8. Revisión técnica independiente del diseño

El 2026-12-03, `technical-reviewer` contrastó los tres documentos SDD con
la constitución, los contratos de FEAT-003 y la base `f5924c4`. Inspeccionó
código y pruebas existentes de acceso, navegación y compartición. En esta
etapa se realizaron comprobaciones documentales.

| Hallazgo | Tratamiento en el diseño |
|---|---|
| R-01 · Alta. El registro público acepta correo sin verificar y el alta de Administrador podía elevar una cuenta controlada por otra persona. | §2 y T05 exigen una autorización operativa vinculada al ID exacto y control acreditado de la cuenta. T12 incorpora el caso de un correo prerregistrado sin esa comprobación. |
| R-02 · Media. El coordinador actual solo reconcilia automáticamente el error de sesión y podía conservar datos ante falta de rol o discrepancia de cuenta. | §5, T09 y T13 exigen retirar información e invalidar respuestas pendientes al detectar esos códigos, con pruebas de datos visibles y respuesta tardía. |
| R-03 · Media. Derivar la revisión del orden visible por fecha podía dejar vigente una confirmación obsoleta al retroceder el reloj. | §4, T03 y T12 vinculan la revisión al ID ascendente del evento aplicado bajo bloqueo e incluyen un escenario de reloj atrasado. |

En el seguimiento del 2026-12-03, `technical-reviewer` confirmó que R-01,
R-02 y R-03 quedaron resueltos en el diseño. Durante la implementación se
verificará, en particular, el origen de la autorización operativa y el rechazo
de referencias ausentes o incongruentes. La retirada de Soporte se comprobará
en la política de roles. La comprobación de sus operaciones e Incidencias
queda sujeta a las rutas del futuro flujo de Soporte.
