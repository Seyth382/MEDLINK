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
contraseña y estado activo. No hay rutas HTTP de autenticación. `createsuperuser`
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

`config/urls.py` publica únicamente `GET /api/health/`, con HEAD y OPTIONS
técnicos. La vista consulta `SELECT 1`, devuelve JSON mínimo y captura fallos de
base como 503; los métodos de escritura reciben 405. Su permiso anónimo y su
ausencia de autenticación de sesión son excepciones locales. Una cookie no
transforma un método no permitido en un rechazo CSRF.

El resto de DRF usa `IsAuthenticated` y `SessionAuthentication`. Se conservan
middlewares Django de sesión, autenticación y CSRF. Una vista exclusiva del
URLconf de pruebas acredita rechazo anónimo y CSRF con sesión real creada por
el cliente Django; eso no acredita un recorrido HTTP de login ni su CSRF.
No se publica esa vista, Django admin ni endpoints de cuentas.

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
ficticio de control para verificar persistencia. No existen cargas o descargas.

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
