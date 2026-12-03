# Administración

El menú de Inicio muestra «Administración» a una sesión con el rol de producto
Administrador. El panel abre en `/administracion/cuentas`. Personal y Auditoría
tienen sus propias rutas. Incidencias se incorporará cuando exista el
[flujo de Soporte](../../spec/constitution/roadmap.md#fase-6--soporte-y-administración).

## Cuentas y Personal

- Cuentas busca por correo o por ID y muestra un detalle administrativo con
  estado y rol. Una suspensión bloquea nuevos ingresos e invalida las sesiones
  anteriores. La reactivación permite iniciar una sesión nueva. Se conservan
  historial, archivos, accesos registrados y autoría. Los permisos sobre
  documentos de un titular suspendido quedan sin efecto mientras su cuenta
  esté inactiva. La reactivación conserva las revocaciones anteriores.
- Una cuenta inactiva por otra causa se identifica como «Inactiva». Las
  acciones del panel se limitan a cuentas elegibles. «Personal» lista las
  cuentas de Soporte y Administrador. La asignación de Soporte comienza en
  Cuentas, y desde ambos directorios se puede consultar el detalle.
- La confirmación muestra la cuenta objetivo, el efecto y el motivo. Si el
  resultado queda incierto, el panel consulta la cuenta y el evento antes de
  habilitar otro intento. Si la cuenta cambió después de seleccionar una
  acción, el panel pide revisar el estado antes de confirmar de nuevo.
  Si una página del directorio deja de estar disponible, se puede volver
  a la primera sin perder la sección ni el término de búsqueda.

## Auditoría y permisos

El historial administrativo registra actor, objetivo, acción, fecha, motivo y
resultado. El servidor confirma la escritura del evento y el cambio en la
misma transacción. Las rutas de Administración comprueban el rol y la cuenta
de la sesión antes de servir datos. La búsqueda por correo usa un cuerpo POST
con CSRF y sus términos se conservan en memoria. Si la sesión cambia o pierde
el rol, el panel retira los datos y descarta sus respuestas pendientes.

El rol de personal por sí solo no concede permisos clínicos. Los datos de
perfiles, documentos y aportes conservan sus reglas de visibilidad, titularidad
y colaboración. Solo la persona titular puede aceptar un aporte para su
historial. El panel contiene datos administrativos y la auditoría excluye datos
clínicos y credenciales.

El cierre de sesión muestra los errores y el estado comprobado si se pierde
la respuesta. Si el servidor confirma que la sesión sigue activa, la persona
puede volver a intentar el cierre.

## Habilitar y recuperar el rol Administrador

La migración `accounts.0003_administration` crea los grupos de producto. El
superusuario técnico de Django no hereda el rol Administrador de MEDLINK.

El responsable del entorno delega la ejecución de la orden interna a un
operador autorizado. Para conceder el rol se verifica el control de la cuenta
exacta mediante alta interna controlada con entrega al titular autorizado o por
un canal de confianza ya autenticado. Se registra una referencia opaca ligada
al identificador de la cuenta, al operador y a la acción.

El entorno de ejecución controlado inyecta `MEDLINK_ADMIN_AUTHORIZATIONS` como
un objeto JSON indexado por referencias operativas autorizadas. Cada objeto
incluye `operator` (la identidad del proceso por UID en el entorno que ejecuta
Django), `operation` (`grant` o `revoke`) y `account_id` (entero). Una autorización
de alta incluye `control` con valor `controlled_enrollment` o `verified_control`.
La referencia para un cambio se consume al registrarlo. El acceso al proceso
y a esa configuración corresponde al operador de infraestructura. En un
contenedor con UID compartido, el sistema que autoriza la ejecución conserva
la atribución humana por referencia.

Con esa configuración ya inyectada en el entorno autorizado, los comandos son:

```sh
python manage.py manage_medlink_administrator grant ID_CUENTA REFERENCIA
python manage.py manage_medlink_administrator revoke ID_CUENTA REFERENCIA
```

Si se pierde el acceso administrativo, se habilita otra cuenta ordinaria
elegible utilizando una autorización nueva y se verifica que entra al panel.
El comando exige conservar un Administrador utilizable al retirar el rol. Los
registros de auditoría de operaciones internas identifican el origen operativo
por separado.

En esta entrega la habilitación y la recuperación se verificaron con cuentas
ficticias. Las identidades operativas reales y el catálogo definitivo de motivos
siguen pendientes de confirmación. El historial de implementación y las
comprobaciones están en [FEAT-030](../evidence/FEAT-030/README.md).
