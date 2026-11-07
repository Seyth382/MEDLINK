# Base de backend e integración local

FEAT-002 implementa una fundación técnica. Los comandos de operación están en
el [README](../../README.md#desarrollo-integrado-con-docker-compose); su contrato y
alcance, en la [especificación](../../spec/features/FEAT-002-inicializacion-backend/spec.md).
La evidencia se registra en las [tareas](../../spec/features/FEAT-002-inicializacion-backend/tasks.md).

## Identidad y persistencia

[`accounts.User`](../../src/backend/apps/accounts/models.py) hereda los mecanismos
Django de contraseña, último acceso, grupos y permisos. Usa `BigAutoField` como
identidad estable y correo como único identificador de acceso. El manager valida
el formato, elimina espacios exteriores y pasa todo el correo a minúsculas.
Conserva puntos y sufijos `+`; no aplica reglas de proveedores. Sin contraseña,
Django genera una contraseña no utilizable. Las cuentas ordinarias son activas y
no tienen privilegios de personal o superusuario por defecto.

`ModelBackend` consulta el manager por correo sin distinguir mayúsculas y respeta
contraseña y estado activo. Las rutas HTTP se describen más abajo. `createsuperuser`
es una herramienta interna, separada de los roles del producto aún pendientes.
El comando de cuentas normaliza antes de que Django valide el correo ingresado
o recibido por `--email`, reutilizando el manager. `accounts` precede a `auth`
en `INSTALLED_APPS` para que Django descubra esa extensión del comando.

La primera migración configura el usuario personalizado desde el inicio.
`EmailField(unique=True)`, una restricción única sobre `Lower(email)` y la
restricción de correo no vacío refuerzan la integridad en PostgreSQL. El formato
se valida en el manager; una escritura ORM directa no sustituye esa validación.
La unicidad persistente impide duplicados aunque dos transacciones compitan.

## Configuración y HTTP

`config/settings/base.py` lee variables obligatorias con la biblioteca estándar;
`development.py` reutiliza esa base. No se carga `.env` en Python: Compose inyecta
solo las variables pertinentes por servicio. `test.py` rechaza recursos de
pruebas distintos de los aislados configurados y reutiliza los ajustes de base.

`config/urls.py` conserva `GET /api/health/`, con HEAD y OPTIONS
técnicos. La vista consulta `SELECT 1`, devuelve JSON mínimo y captura fallos de
base como 503; los métodos de escritura reciben 405. Su permiso anónimo y su
ausencia de autenticación de sesión son excepciones locales. Una cookie no
transforma un método no permitido en un rechazo CSRF.

El resto de DRF usa `IsAuthenticated` y `SessionAuthentication`. Se conservan
middlewares Django de sesión, autenticación y CSRF. Una vista exclusiva del
URLconf de pruebas acredita rechazo anónimo y CSRF con sesión real creada por
el cliente Django; eso no acredita un recorrido HTTP de login ni su CSRF.
No se publica esa vista ni Django admin. La consulta de cuenta actual se
limita a `/api/auth/me/`.

El proxy Vite mantiene el Host del navegador y reenvía `/api/` al backend.
Los hosts admitidos son locales explícitos, sin CORS abierto. Los servidores
escuchan dentro de sus contenedores; solo los puertos del host en localhost son
accesibles. Las cookies usan HTTP local, HttpOnly para la sesión y SameSite Lax.
HTTPS y ajustes de producción se definirán al especificar el despliegue.

## Recursos y aislamiento

`compose.yaml` separa frontend, backend y PostgreSQL. El arranque comprueba
migraciones sin aplicarlas automáticamente. Los volúmenes nombrados conservan
base y directorio privado al recrear contenedores sin borrarlos. La ruta privada
no es contenido estático ni está montada en el frontend; solo se usa un archivo
ficticio de control para verificar persistencia en FEAT-002. FEAT-009 incorpora
[carga y descarga privadas](../modules/documents.md), con su diagnóstico y
recuperación bajo demanda.

El perfil `test` utiliza otro PostgreSQL en una red interna distinta, sin conexión
con la red de desarrollo. Usa tmpfs para base y archivos privados y no monta los
volúmenes persistentes. pytest-django administra sus migraciones y base temporal.
Las pruebas verifican restricciones mediante escrituras que evitan el manager;
la concurrencia sincroniza dos conexiones PostgreSQL con transacciones reales.

## Referencias de implementación

Consultadas el 2026-10-28 y aplicadas dentro de las versiones fijadas en el
[plan](../../spec/features/FEAT-002-inicializacion-backend/plan.md):

- [Usuario personalizado y manager Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/).
- [Restricciones Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/constraints/).
- [Autenticación por sesión DRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication).
- [Entorno uv fuera del montaje Docker](https://docs.astral.sh/uv/guides/integration/docker/).
- [Proxy Vite](https://vite.dev/config/server-options.html#server-proxy).

No se implementan perfiles, datos médicos, permisos de negocio ni operaciones
administrativas. Los resultados comprobados y las limitaciones pertenecen al
registro de evidencia, sin extrapolarlos a capacidades de producto futuras.


## API de identidad y acceso

FEAT-003 agrega `apps/accounts/urls.py` bajo `/api/auth/`. Las respuestas incluyen
`Cache-Control: no-store`; no hay listados ni consulta por identificadores externos.

| Método y ruta | Respuesta satisfactoria |
|---|---|
| GET `csrf/` | 200, `csrf_token` y cookie CSRF. |
| GET `session/` | 200, solo `authenticated` booleano. |
| GET `me/` | 200, solo `id` y `email` propios; requiere sesión activa. |
| POST `register/` | `email`, `password`, `password_confirmation`; 201 con mensaje, sin ingreso automático. |
| POST `login/` | `email`, `password`; 204 tras persistir la sesión. |
| POST `logout/` | Cuerpo vacío o `{}`; 204 incluso sin sesión. |

Los errores llevan `code`, `message` y `errors` por campo si corresponde:
400 `validation_error` o `invalid_credentials`; 403 `csrf_failed` o
`session_required`; 409 `email_unavailable` o `already_authenticated`;
429 `rate_limited`, con `Retry-After`; 503 `unavailable` para fallos conocidos de
base. Errores inesperados no exponen detalles internos. JSON o métodos inválidos
conservan su estado HTTP y respuesta mínima. GET no registra, ingresa ni cierra.

Preparar CSRF con GET y enviar `X-CSRFToken` en cada POST, también como visitante.
Las vistas de escritura aplican `csrf_protect` al despacho, además de la sesión
DRF. El rechazo CSRF usa JSON depurado. Después de ingresar se obtiene otro token;
un rechazo permite preparar protección y esperar un nuevo envío explícito.
No se habilita CORS general ni se usan tokens de autenticación en web storage.

El alta valida explícitamente contraseñas Django (mínimo 12, similitud con
correo, comunes y numéricas) y máximo 128 caracteres; no recorta espacios ni
Unicode. Campos desconocidos se rechazan antes de persistir. La creación usa
el manager dentro de `atomic`, captura unicidad después del rollback y crea solo
una cuenta ordinaria activa. El ingreso conserva contraseñas internas anteriores.
Los rechazos por correo inexistente, contraseña errónea e inactividad son iguales.

`login` rota la clave y fija una fecha absoluta UTC de ingreso + 12 horas.
`SESSION_SAVE_EVERY_REQUEST=False` evita renovación por actividad. La cookie
persistente es HttpOnly, SameSite=Lax y sin Secure por HTTP local. La cookie
CSRF es SameSite=Lax. `logout` invalida solo la sesión actual; una cuenta
inactiva pierde acceso en su siguiente consulta mediante `ModelBackend`.
La comprobación de disponibilidad antecede a resolver la identidad para evitar
presentar una caída de PostgreSQL como estado visitante satisfactorio.

## Cuotas de acceso

`AccessQuota`, incorporada por `0002_accessquota`, guarda ámbito, HMAC de origen,
contador y vencimiento; no persiste correo ni IP en claro. Las filas son únicas
por ámbito y origen. `REMOTE_ADDR` es la única fuente de IP; se ignoran las
cabeceras reenviadas. Cada instancia del proxy Vite comparte su origen y cuota
entre clientes; otros contenedores de proxy pueden tener otro origen.

Límites: 5 ingresos por correo + IP y 30 por IP en 15 minutos; 5 registros por IP
en una hora. Tras CSRF, sesión anónima y forma básica válida se reserva cuota
antes de validar política/confirmación de alta o autenticar. Tanto éxitos como
rechazos posteriores consumen intento. Un rechazo por cuota no consume ninguna.
La reserva usa transacción corta, `select_for_update().get_or_create()` y orden
estable para los dos contadores; comprobar y actualizar ambos es atómico.
Las filas vencidas se reutilizan y los períodos comienzan al admitir un intento.

El comando `clean_access_quotas` bloquea y elimina hasta 500 filas vencidas con
`skip_locked`; no toca cuentas, sesiones o documentos ni cuotas vigentes.
Un fallo de persistencia devuelve 503 sin continuar hacia creación/autenticación.
La migración es aditiva y su aplicación debe seguir siendo explícita.

La evidencia de 68 pruebas backend, controles y navegador integrado está en las
[tareas de FEAT-003](../../spec/features/FEAT-003-identidad-acceso/tasks.md#12-evidencia-de-implementación--2026-10-30).
Se consultaron de nuevo el 2026-10-30 las referencias Django 5.2 de
[sesiones](https://docs.djangoproject.com/en/5.2/topics/http/sessions/),
[CSRF](https://docs.djangoproject.com/en/5.2/howto/csrf/),
[bloqueos](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update),
[contraseñas](https://docs.djangoproject.com/en/5.2/topics/auth/passwords/#password-validation),
[sesión DRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication)
y [proxy de preview Vite](https://vite.dev/config/preview-options#preview-proxy).
