# FEAT-003 — Plan técnico de identidad y acceso

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-10-29.
Última actualización: 2026-10-31.
Aprobación del documento completo: Usuario, 2026-10-29.
Ajuste de alcance aprobado por el usuario: 2026-10-31, compatibilidad diferida.

## 1. Base y decisiones técnicas

Hoja de ruta derivada de la [especificación aprobada](spec.md), la
[arquitectura](../../constitution/architecture.md), el
[stack](../../constitution/tech-stack.md) y las
[convenciones](../../constitution/conventions.md). Las reglas de producto y los
criterios de aceptación permanecen en la spec.

Conservar las versiones, imágenes, gestores y entornos de FEAT-002. No se prevén
dependencias nuevas: usar Django/DRF y PostgreSQL en backend, React y `fetch` en
frontend, y las herramientas de pruebas existentes. El usuario confirmó el
2026-10-29 contadores atómicos en PostgreSQL, los siguientes límites y navegación
con estado React en una sola URL:

| Operación | Clave del contador | Máximo por período |
|---|---|---|
| Ingreso | Correo normalizado + IP | 5 en 15 minutos. |
| Ingreso | IP | 30 en 15 minutos. |
| Registro | IP | 5 en una hora. |

## 2. Secuencia de implementación

### 1. Preparar cuentas y persistencia de intentos

Extender `apps/accounts/` con serializers, vistas y casos de uso de acceso;
mantener el manager como fuente de normalización y creación de usuarios.
Invocar explícitamente los validadores de contraseña de Django durante el alta:
longitud mínima, similitud con `email`, contraseñas comunes y numéricas; aplicar
el máximo en el contrato de registro y preservar el valor exacto de contraseña.
Rechazar campos desconocidos. Capturar el conflicto de unicidad fuera del bloque
transaccional de creación para devolver un error controlado bajo concurrencia.

Añadir una única tabla técnica de cuotas, con clave única por ámbito y origen,
contador e inicio/vencimiento del período. Usar claves derivadas con HMAC para
no guardar correo o IP en claro. Una migración aditiva conserva usuarios y
migraciones existentes; su aplicación sigue siendo un paso explícito de Compose.

### 2. Implementar las cuotas antes de autenticar o crear

Reservar cada intento en una transacción corta, con creación segura del contador
y bloqueo de fila; adquirir los dos contadores de ingreso en orden estable.
Comprobar y actualizar ambos de forma atómica, confirmando la reserva antes del
hash o de crear la cuenta. Un error posterior de credenciales o validación no
revierte la cuota consumida; una solicitud bloqueada no consume más cuota.

Usar períodos que comienzan con el primer intento admitido y se reinician al
vencer. Contar éxitos y rechazos tras superar CSRF, comprobar sesión anónima y
validar la forma básica del cuerpo; los límites no dependen de que el correo
exista. Devolver HTTP 429 con `Retry-After` hasta que las cuotas permitan otro
intento. Reutilizar filas vencidas y prever limpieza acotada de contadores
vencidos sin tocar cuentas, sesiones ni documentos.

Para este entorno local, identificar la IP por `REMOTE_ADDR`, sin confiar en
cabeceras reenviadas por el cliente. Los accesos mediante Vite pueden compartir
la IP del proxy y, por tanto, la cuota; documentar y probar ese límite del entorno.
Si falla PostgreSQL, rechazar la operación con error de disponibilidad y sin
omitir el límite. No se añade Redis ni se usa el throttle no atómico de DRF.

### 3. Exponer la API de acceso y proteger las escrituras

Agrupar las rutas en `apps/accounts/urls.py`, bajo `/api/auth/`. Contrato mínimo:

| Método y ruta relativa | Entrada / salida satisfactoria |
|---|---|
| `GET csrf/` | 200, `csrf_token` en JSON y cookie CSRF preparada. |
| `GET session/` | 200, solo `authenticated` booleano. |
| `GET me/` | 200, solo `id` y `email` de la sesión activa; acceso autenticado. |
| `POST register/` | `email`, `password`, `password_confirmation`; 201 con mensaje, sin sesión nueva. |
| `POST login/` | `email`, `password`; 204 tras persistir la sesión. |
| `POST logout/` | Cuerpo vacío; 204, también si ya no hay sesión. |

Usar errores JSON con `code`, `message` y, cuando corresponda, `errors` por campo:
400 para validación o credenciales inválidas, 403 para CSRF o sesión requerida,
409 para correo no disponible o registro/ingreso con sesión ya autenticada,
429 para cuota y 503 para indisponibilidad conocida. Diferenciar esos códigos
en frontend; un 403 CSRF no equivale a perder autenticación. No exponer detalles
internos en errores inesperados. Respuestas de acceso y cuenta con `no-store`.

Mantener `SessionAuthentication` e `IsAuthenticated` globales y excepciones
locales para las operaciones públicas definidas por la spec. Aplicar
`csrf_protect` al despacho de las vistas de escritura, incluido ingreso anónimo:
la validación CSRF de `SessionAuthentication` por sí sola no lo cubre. Preparar
el token con Django y enviarlo mediante `X-CSRFToken`; renovar su lectura tras
el ingreso. Mantener Host/origen y proxy Vite, sin habilitar CORS general.

### 4. Completar el ciclo de sesión

Reutilizar `authenticate`, `login`, `logout` y el backend de sesiones PostgreSQL.
Al ingresar, fijar `set_expiry` a una fecha UTC absoluta de ingreso + 12 horas;
no usar un plazo relativo renovable ni guardar la sesión en cada solicitud.
Conservar cookie de sesión `HttpOnly`, `SameSite=Lax`, persistente y sin `Secure`
únicamente por el HTTP local. La cookie CSRF mantiene `SameSite=Lax`.

Consultar identidad mediante el usuario de la solicitud y serialización
explícita, sin aceptar un identificador de cuenta. El backend de autenticación
existente comprueba actividad también al recuperar sesiones; verificarlo con una
sesión previa a la desactivación. El cierre usa la invalidación de Django y no
recorre ni elimina otras sesiones de la cuenta.

### 5. Integrar las pantallas React

Crear `src/features/auth/` para formularios, pantalla de cuenta, acceso a API y
estado de sesión. `App` coordina la pantalla pública elegida y la cuenta actual
mediante estado React; no incorpora router, estado global ni biblioteca de formularios.

Modelar estados explícitos de comprobación, visitante, cuenta y error, además de
la operación pendiente. Usar un adaptador `fetch` con credenciales del mismo
origen, lectura de códigos y comprobación de las respuestas. Los formularios
conservan contraseñas solo mientras las necesitan y las limpian al salir.

Secuencia de arranque: preparar CSRF, consultar sesión y obtener `me/` si está
autenticada. Repetir la comprobación al recuperar foco y después de ingreso o
cierre inciertos; descartar respuestas anteriores al cambiar de sesión.
Retirar la identidad antes de mostrar estado desconocido. Tras un rechazo CSRF,
preparar otro token y esperar un nuevo envío explícito; no repetir escrituras
automáticamente. La presentación usa HTML semántico y Tailwind existentes.

### 6. Verificar la integración y documentar

| Área | Evidencia prevista |
|---|---|
| Backend | pytest con PostgreSQL aislado: registro concurrente, límites atómicos, vencimiento, sesiones independientes, actividad y CSRF real en todas las escrituras. Comprobar respuestas y ausencia de efectos no autorizados. |
| Frontend | Vitest/Testing Library para formularios y cambios de identidad, respuesta obsoleta, fallos y recuperación; controles existentes de lint, formato, tipos y build. |
| Recorrido integrado | Compose real, proxy, cookies y recuperación de API; copia limpia en macOS, desarrollo y preview con backend accesible desde el proxy. Windows/PowerShell queda diferido fuera del cierre. |
| Diseño adaptable | CA-12 en navegador integrado de macOS a 360 y 1280 px, con teclado, foco, estilos, consola y ausencia de desbordamiento. |
| Compatibilidad diferida | Matriz real de escritorio y teléfonos conservada en T38–T42 y roadmap, fuera de los requisitos de cierre y avance por decisión del usuario del 2026-10-31. Retomar cuando se acuerde y haya equipos, con versiones y resultados reales y acceso local sin publicar servicios. |

Repetir los controles Django, Ruff, migraciones y regresiones existentes,
incluido health. Documentar API, cuotas, arranque, preview y resultados en README,
guía del backend y evidencia de la feature. Las pruebas conservan redes, base y
almacenamiento separados de desarrollo. No incorporar Playwright en esta etapa.

## 3. Referencias técnicas y revisión

Consultadas el 2026-10-29: [validación de contraseñas Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/passwords/#password-validation),
[sesiones y expiración](https://docs.djangoproject.com/en/5.2/topics/http/sessions/#django.contrib.sessions.backends.base.SessionBase.set_expiry),
[autenticación Django](https://docs.djangoproject.com/en/5.2/topics/auth/default/#how-to-log-a-user-in),
[CSRF con AJAX](https://docs.djangoproject.com/en/5.2/howto/csrf/#using-csrf-protection-with-ajax),
[CSRF de SessionAuthentication](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication),
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update),
[concurrencia en throttling DRF](https://www.django-rest-framework.org/api-guide/throttling/#a-note-on-concurrency)
y [proxy de preview Vite](https://vite.dev/config/preview-options#preview-proxy).
Estas referencias sustentan el enfoque; no acreditan implementación ni pruebas.

Revisión del agente principal: secuencia contrastada con la spec y constitución;
se mantienen aquí decisiones, contratos mínimos e integración técnica, sin
copiar recorridos ni criterios completos. No es una revisión independiente.
El usuario aprobó este plan el 2026-10-29 y autorizó preparar exclusivamente
[tasks.md](tasks.md) a partir de spec y plan, sin decisiones nuevas ni código.
Al terminar esa preparación, las tareas estaban en borrador y no autorizaban
implementación. El diseño SDD completo se revisó con `technical-reviewer` antes de solicitar autorización para
implementar, según [AGENTS.md](../../../AGENTS.md).

Verificación documental del 2026-10-29: nueve documentos UTF-8/LF con salto
final, 93 enlaces locales y anclas válidos, estados SDD coherentes y
`git diff --check` sin incidencias. No se ejecutaron pruebas de aplicación.

## 4. Revisión del diseño SDD completo — 2026-10-29

Revisor: agente configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`. Inspeccionó directamente spec, plan y las 45
tareas; constitución, AGENTS, guía de revisión y dependencias pertinentes de
cuentas, migraciones, ajustes, HTTP, Compose, Vite y documentación operativa.
Distinguió los cambios documentales previos de FEAT-002 y contrastó referencias
oficiales de sesiones, CSRF y proxy.

Informe: **sin hallazgos demostrables ni bloqueos técnicos**. Las tareas derivan
exclusivamente de las fuentes aprobadas, tienen resultados observables y
secuencia coherente, y trazan CA-01–CA-16 sin presentar esa cobertura como
cumplimiento. No identificó decisiones nuevas necesarias ni mejoras opcionales.
Tratamiento: no hubo hallazgos que corregir ni riesgos que aceptar.

Límite pendiente: disponibilidad de Windows, navegadores y teléfonos y su acceso
local por comprobar en T01/T38–T42; no autoriza reducir criterios por inferencia.
La revisión fue de diseño, con lectura de pruebas existentes y controles
documentales aportados por el principal; sin ejecutar suites, builds, servicios,
instalaciones o migraciones. FEAT-003 no tiene criterios ejecutados ni código
implementado. El SDD todavía no está versionado en un commit, por lo que el
revisor no dispuso de un diff contra una instantánea de sus aprobaciones.

No modificó archivos ni amplió permisos. El principal comparó SHA-256 de los
75 archivos versionados o nuevos no ignorados de la entrega antes y después: idénticos.
La restricción de solo lectura fue de comportamiento, sin sandbox independiente;
la comparación no acredita ausencia de efectos fuera del alcance examinado.
Esta revisión no aprueba tareas, no autoriza implementar ni cierra la feature;
la ausencia de hallazgos no garantiza ausencia de defectos.


## 5. Autorización vigente — 2026-10-30

El usuario aprobó las tareas y autorizó implementar el diseño revisado.
Las restricciones anteriores describen el historial de preparación.

## 6. Ajuste de verificación — 2026-10-31

El usuario solicita retirar la comprobación en Windows, navegadores y teléfonos
de los requisitos actuales y realizarla más adelante. Se ajustan CA-12 y CA-13,
se retira CA-14 del cierre conservando su identificador y se difieren T38–T42.
No cambia la implementación, el diseño adaptable ni los controles de seguridad.
La evidencia del 2026-10-30 conserva su alcance real; las revisiones anteriores
describen el alcance vigente en sus fechas. El cierre de FEAT-003 sigue sujeto
a revisión final del usuario, sin exigir la matriz diferida.

Revisión independiente del ajuste: `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`, contrastó el diff contra `HEAD` de los siete
documentos modificados con AGENTS, arquitectura, convenciones y evidencia
histórica. Informe final: **sin hallazgos pendientes ni bloqueos técnicos**.
Se corrigió y volvió a revisar una observación baja sobre la ubicación de esta
sección, preservando completa la revisión histórica y la numeración existente.
No se identificaron decisiones necesarias ni mejoras adicionales justificadas.

Cobertura: coherencia del SDD, trazabilidad de criterios y tareas diferidas,
evidencia macOS, diseño adaptable y revisión final humana pendiente. El revisor
no ejecutó suites, builds, servicios ni migraciones ni reprodujo la evidencia
histórica o reevaluó la implementación completa. No modificó archivos ni amplió
permisos; sandbox heredado y restricción de escritura de comportamiento, sin
aislamiento independiente acreditado. La revisión no aprueba ni cierra la feature
ni garantiza ausencia de defectos.

## 7. Cierre aprobado — 2026-10-31

El usuario aprobó el resultado y solicitó completar FEAT-003 en el alcance
ajustado. La evidencia, revisiones y aprobación final se conservan en la sección
16 de las tareas. Windows y la matriz real siguen diferidas fuera del cierre;
no se acredita su ejecución ni se repiten pruebas por este registro documental.

Revisión documental acotada de `technical-reviewer` sin hallazgos ni bloqueos
técnicos sobre el cierre y el entonces borrador de documentos. Ese borrador se
retiró el 2026-11-01 por solicitud del usuario; el alcance y límites del informe
se conservan en la sección 16 de tareas. No reevalúa la implementación ni
sustituye la evidencia y revisiones registradas anteriormente.
