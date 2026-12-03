# FEAT-030 — Tareas del panel de administración

Estado del documento: implementación y revisión técnica completadas. Revisión final del usuario pendiente.
Fecha de preparación: 2026-12-03.
Fuentes: [alcance inicial](spec.md) y [plan técnico](plan.md).
Autorización de preparación: [aprobación del plan](plan.md#7-revisión-y-decisiones-pendientes).
[Revisión técnica independiente](plan.md#8-revisión-técnica-independiente-del-diseño).
Aprobación para implementar y verificar con cuentas ficticias: Usuario, 2026-12-03.

## 1. Estado de cuentas, roles y auditoría

- [x] **T01 — Incorporar roles de producto y estado de suspensión.**

  Crear los grupos Administrador y Soporte mediante una migración. Resolver
  el rol y la habilitación a partir de la pertenencia explícita y la
  actividad de la cuenta. Añadir la marca persistente de suspensión, con
  una restricción que exija inactividad cuando esté presente. Verificar que
  el registro público sigue creando cuentas ordinarias, que una cuenta
  inactiva previa conserva su estado y que los privilegios técnicos por sí
  solos no permiten operar el panel. Cubre CA-01, CA-02 y CA-04.

- [x] **T02 — Invalidar las sesiones de las cuentas suspendidas.**

  Incorporar la generación de sesión en el hash que verifica Django. Usar
  el cálculo anterior para generación cero y el cálculo versionado con
  clave actual o de respaldo para las generaciones posteriores. Al
  suspender se incrementa la generación y al reactivar se conserva.
  Verificar las cookies emitidas antes de migrar, antes de suspender y
  después de reactivar. Incluir una cookie que no se presentó durante la
  suspensión, dos dispositivos, una cuenta ajena y un login que coincide
  con la suspensión. Conservar el vencimiento de 12 horas. Depende de
  T01. Cubre CA-02.

- [x] **T03 — Persistir eventos administrativos y proyectar su revisión.**

  Guardar por evento origen y actor, objetivo, acción, motivo, fecha UTC,
  resultado y los datos internos necesarios para reconciliar una
  confirmación. Aplicar unicidad de la confirmación por actor. Obtener la
  revisión desde el mayor ID de evento del objetivo, asignado por secuencia
  bajo el bloqueo de la cuenta. Ordenar la vista de auditoría por fecha e
  ID. Comprobar que la respuesta es de solo lectura y que excluye
  datos clínicos, credenciales y texto libre. Cubre CA-05 y CA-06.

- [x] **T04 — Aplicar las transiciones de cuenta y de Soporte.**

  Suspender y reactivar solo objetivos elegibles. Asignar Soporte a una
  cuenta ordinaria activa y retirarlo a una cuenta con ese rol, incluso si
  está suspendida. Revalidar actor, objetivo, rol, actividad, generación y
  revisión bajo el bloqueo de usuario. Guardar el cambio y el evento
  juntos. Distinguir una repetición legítima, una confirmación obsoleta y
  un UUID empleado con otros parámetros. Verificar que cuentas de
  Administrador y cuentas privilegiadas de Django quedan protegidas.
  Depende de T01 a T03. Cubre CA-02 a CA-05.

- [x] **T05 — Crear el procedimiento interno de habilitación y recuperación.**

  Implementar la orden autorizada de alta y retiro del rol Administrador
  sobre cuentas existentes elegibles. Exigir una referencia autorizada
  desde la configuración operativa, vinculada al actor, a la acción y al ID
  de la cuenta. Para conceder el rol exigir constancia de control de esa
  cuenta, por alta interna controlada o verificación por un canal de
  confianza. Registrar actor operativo, objetivo y referencia autorizada.
  Serializar los cambios del rol y verificar que
  se puede habilitar al primero y recuperar el acceso sin retirar al
  último Administrador utilizable. Probar solo con identidades ficticias.
  Documentar el vínculo con la identidad de infraestructura y la
  autorización requerida antes de operar sobre un entorno real. Probar que
  una cuenta prerregistrada con el correo esperado no se puede habilitar
  sin la comprobación asociada a su ID y que la orden rechaza referencias
  ausentes o incongruentes. Depende de T01 y T03.
  Cubre CA-01, CA-04 y CA-05.

## 2. Contratos HTTP

- [x] **T06 — Proteger las rutas del panel y proyectar la capacidad.**

  Reusar la sesión de Django, CSRF, JSON, comprobación de cuenta esperada
  y `no-store`. Comprobar el rol antes de resolver recursos y devolver
  errores distintos para sesión ausente, falta de permiso, CSRF, cuenta
  cambiada y objetivo no disponible. Añadir a `/api/auth/me/` la
  capacidad administrativa de la propia sesión conforme al plan. Probar
  que el cliente anterior sigue interpretando el contrato. Depende de
  T01. Cubre CA-01 y CA-06.

- [x] **T07 — Exponer directorio, búsqueda y detalle de cuentas.**

  Incorporar el listado paginado y la búsqueda protegida por cuerpo POST.
  Validar páginas, términos y límites de identificadores. Buscar por ID
  exacto o por correo sin distinguir mayúsculas. Proyectar el detalle con
  estado, rol y revisión obtenidos de una lectura consistente. Devolver
  solo acciones permitidas para esa cuenta. Verificar coincidencia,
  resultados vacíos, paginación, campos devueltos y que buscar no cambia
  datos. Depende de T01, T03 y T06. Cubre CA-01 y CA-06.

- [x] **T08 — Exponer personal, confirmaciones y auditoría.**

  Publicar la lista paginada de personal y las mutaciones con acción,
  motivo, revisión y UUID de confirmación validados. Exponer los eventos
  en orden reciente y recuperar por UUID una confirmación del propio
  actor. Verificar que parámetros manipulados no amplían el permiso y
  que el intento que ya no aplica no genera un evento aplicado. Depende
  de T03, T04 y T06. Cubre CA-04, CA-05 y CA-06.

## 3. Panel web

- [x] **T09 — Integrar la navegación y la comprobación de permisos.**

  Mostrar «Administración» a la sesión autorizada. Habilitar las rutas de
  Cuentas, Personal y Auditoría, con Cuentas como entrada. Reusar el
  coordinador de sesión y diferenciar comprobación, falta de acceso y
  servicio no disponible. Retirar vistas privadas y descartar respuestas
  anteriores al cambiar cuenta, cerrar sesión o recibir falta de rol o
  discrepancia de cuenta. Invalidar el contexto del panel antes de
  volver a comprobar la sesión. Descartar errores tardíos que pertenecen
  a una vista o sesión anterior.
  Verificar que Incidencias no aparece antes de incorporar el flujo de
  Soporte. Depende de T06. Cubre CA-01, CA-06 y CA-08.

- [x] **T10 — Incorporar directorio, detalle y confirmaciones.**

  Mostrar tabla y detalle con búsqueda, paginación, estados de carga,
  vacío y fallo. Para cada acción mostrar objetivo, efecto y motivo.
  Tras confirmar, actualizar las vistas afectadas. Si el resultado es
  incierto, recuperar el estado y el evento por UUID antes de ofrecer
  otro intento. Manejar el conflicto con relectura y confirmación nueva.
  Conservar términos y respuestas solo en memoria. Verificar que se
  pueden completar o cancelar acciones con teclado y en pantalla
  estrecha. Depende de T07 a T09. Cubre CA-02, CA-04, CA-05 y CA-07.

- [x] **T11 — Incorporar las vistas Personal y Auditoría.**

  Mostrar las cuentas de personal y enlazar su detalle. Asignar Soporte
  a una cuenta ordinaria desde Cuentas. Mostrar actor, objetivo,
  acción, motivo, momento y resultado de los eventos. Distinguir carga,
  ausencia de registros y fallo recuperable. Depende de T08 a T10.
  Cubre CA-04 a CA-07.

## 4. Verificación y entrega

- [x] **T12 — Verificar permisos, integridad y compatibilidad en PostgreSQL.**

  Ejecutar la matriz de sesiones reales para visitante, Usuario, Soporte,
  Administrador y cuentas técnicas. Probar suspensión y reactivación,
  cookies antiguas, claves de respaldo, concurrencia en roles y estados,
  protección del último Administrador y reversión del cambio ante fallo
  al guardar auditoría. Verificar rechazo del alta con correo
  prerregistrado sin constancia de control. Retroceder el reloj entre
  dos eventos de la misma cuenta y comprobar que la revisión avanza y una
  confirmación desactualizada se rechaza. Verificar repetición tras
  acciones intermedias y pérdida de respuesta. Ejecutar regresiones de autenticación,
  perfiles, documentos, compartición y aportes. Comprobar que los
  archivos e historiales se conservan y que un permiso revocado sigue
  sin efecto. Registrar migraciones, Ruff y resultados con PostgreSQL
  aislado. Depende de T01 a T08. Cubre CA-01 a CA-06.

- [x] **T13 — Verificar el panel en frontend y navegador.**

  Ejecutar formato, lint, tipos, Vitest y build. En un navegador con
  sesión y CSRF reales, recorrer búsqueda, selección, cambios y
  auditoría con teclado y en dos anchos. Comprobar reconciliación
  ante pérdida de respuesta, navegación entre cuentas y ausencia de
  Incidencias. Con datos visibles, provocar falta de rol y discrepancia
  de cuenta por separado. Comprobar que el panel se vacía de inmediato
  y que una respuesta exitosa tardía no lo vuelve a rellenar. Registrar
  qué recorridos se ejecutaron con datos ficticios. Depende de T09 a
  T11. Cubre CA-01, CA-04 a CA-08.

- [x] **T14 — Documentar el procedimiento y los resultados.**

  Registrar comandos reales de habilitación y recuperación, límites del
  actor operativo, evidencia por criterio y limitaciones. Actualizar
  funcionamiento, roadmap y changelog conforme al resultado. Mantener
  identificada la dependencia de Incidencias. Depende de T12 y T13.

- [x] **T15 — Obtener revisión técnica de la implementación y entregar.**

  Tras ejecutar los controles, enviar el código, pruebas y evidencia a
  `technical-reviewer`. Registrar hallazgos y tratamiento y repetir las
  comprobaciones afectadas. Entregar para revisión final del usuario.
  Depende de T12 a T14.

## 5. Aprobaciones y evidencia

- 2026-12-03. Tareas preparadas con autorización del usuario para la etapa
  de diseño. La revisión técnica del diseño se documenta en el plan.
- 2026-12-03. El seguimiento técnico confirmó resueltos los tres hallazgos
  de diseño. Las comprobaciones de aplicación se mantienen pendientes.
- 2026-12-03. El usuario aprobó las 15 tareas y autorizó implementar
  y verificar el panel con cuentas ficticias.

## 6. Evidencia de implementación

- T01 a T08. Grupos de producto y migración `accounts.0003_administration`,
  invalidación de sesión, autorización operativa, API administrativa y
  auditoría transaccional. 727 pruebas de backend pasaron en PostgreSQL
  aislado. Los valores por defecto en PostgreSQL conservaron las inserciones
  con modelos históricos.
- T09 a T13. Cuentas, Personal y Auditoría están conectadas. Pasaron 462
  pruebas de frontend y el recorrido en Chromium a 1280 y 360 píxeles con
  sesiones reales, pérdida de respuesta y retiro de rol. Pasaron los
  controles de calidad y compilación.
- T14. [Funcionamiento y procedimiento interno](../../../docs/modules/administration.md)
  y [evidencia de los ocho criterios](../../../docs/evidence/FEAT-030/README.md).

## 7. Revisión técnica independiente de implementación

El 2026-12-03, `technical-reviewer` contrastó el código, pruebas y registros
de FEAT-030 con el SDD aprobado y la base `f5924c4`. La inspección incluyó
sesiones, permisos, habilitación interna, transacciones y recuperación.
El informe no registró hallazgos críticos ni altos.

| Hallazgo | Tratamiento |
|---|---|
| I-01 · Media. El cierre de sesión podía fallar sin informar al Administrador. | La cabecera captura el error y la pantalla muestra el aviso del coordinador si se reconcilia una respuesta incierta. Se añadieron dos regresiones y se verificaron ambos casos en Chromium con sesión real. |
| I-02 · Baja. El directorio podía seguir solicitando una página de Personal que dejó de existir. | Si la página queda vacía durante la consulta o ya no existe, la pantalla ofrece volver a la primera página sin cambiar de directorio o filtro. Se añadió una regresión para el paso de dos páginas a una. |

En el seguimiento, `technical-reviewer` confirmó I-01 e I-02 resueltos
tras inspeccionar las correcciones, las tres regresiones, la evidencia del
navegador y el resultado de 462 pruebas de frontend y compilación. No quedan
bloqueos técnicos de la revisión. La entrega queda pendiente de revisión final
del usuario.
