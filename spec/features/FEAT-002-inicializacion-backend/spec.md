# FEAT-002 — Inicialización del backend

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-10-28.
Última actualización: 2026-10-29.
Aprobación del documento completo: Usuario, 2026-10-28.
Identidad de acceso confirmada por el usuario: correo electrónico único sin
distinguir mayúsculas, 2026-10-28.

## 1. Problema y objetivo

MEDLINK dispone de la base técnica del frontend de FEAT-001, pero todavía no
cuenta con backend, base de datos ni entorno integrado. Se necesita una base
reproducible que permita desarrollar las siguientes funcionalidades sin cambiar
el modelo de usuario después de crear sus primeras tablas.

El resultado será un backend Django/DRF conectado a PostgreSQL, coordinado con
el frontend mediante Docker Compose, con usuario personalizado, migraciones,
configuración externa, comprobación de disponibilidad y controles de calidad.
Los usuarios finales todavía no podrán registrarse ni gestionar datos médicos.

El usuario aprobó esta especificación el 2026-10-28 y autorizó preparar un plan
técnico de alto nivel, previa consulta de las decisiones técnicas relevantes
pendientes. Posteriormente aprobó el plan y autorizó preparar exclusivamente
las tareas, sin implementar, como se registra en la sección 8.

## 2. Fuentes y antecedentes

- [AGENTS.md](../../../AGENTS.md): etapas SDD, protección de datos y revisiones.
- [Misión](../../constitution/mission.md): cuenta común, límites del MVP y roles.
- [Stack](../../constitution/tech-stack.md): Python, Django, DRF, PostgreSQL,
  Psycopg 3, uv, Compose, sesiones, pytest/pytest-django y Ruff.
- [Arquitectura](../../constitution/architecture.md): monolito modular, usuario
  personalizado antes de migrar, API bajo `/api/`, proxy Vite y archivos privados.
- [Convenciones](../../constitution/conventions.md): nombres, persistencia,
  pruebas, configuración y documentación.
- [Roadmap](../../constitution/roadmap.md): fundación técnica antes de identidad
  y acceso; preparación del backend después de FEAT-001.
- [README](../../../README.md): comandos y límites de la base de frontend existente.

Al preparar el documento hay código únicamente en `src/frontend/`. No existen
proyecto Python, migraciones, configuración Compose ni contratos de API que
preservar. FEAT-001 está cerrada por aprobación del 2026-10-28. Sus cambios
documentales locales se conservan; no se han integrado en `main` con esta tarea.

## 3. Usuarios y recorridos

Los usuarios directos son quienes desarrollan y revisan MEDLINK:

1. Preparan una copia limpia con los requisitos y variables documentados.
2. Construyen e inician frontend, backend y PostgreSQL con Compose y aplican
   las migraciones iniciales siguiendo un procedimiento explícito.
3. Abren la página existente y comprueban la conexión a la API desde el mismo
   origen mediante el proxy de desarrollo.
4. Crean y consultan cuentas ficticias mediante las herramientas internas
   documentadas, comprobando persistencia e identidad sin un registro público.
5. Modifican código local y comprueban que el entorno refleja el cambio sin
   reconstruir imágenes por cada edición de aplicación.
6. Ejecutan controles y pruebas aisladas, recrean contenedores conservando datos
   y repiten el recorrido desde una copia limpia.

## 4. Alcance

### Backend y configuración

- Inicializar `src/backend/` con Django y DRF, manteniendo la separación del
  frontend y creando únicamente los paquetes necesarios.
- Gestionar dependencias con uv, `pyproject.toml` y `uv.lock`; fijar Python y
  versiones exactas compatibles dentro de las líneas aprobadas. Los parches,
  imágenes y herramientas concretos se seleccionarán en la preparación técnica.
- Usar PostgreSQL y Psycopg 3 tanto en desarrollo como en las pruebas de
  integración; no sustituir la base por SQLite.
- Mantener secretos y configuración del entorno fuera del código, con ejemplo
  de variables ficticias. La falta de una variable obligatoria debe producir
  un error comprensible, sin recurrir a secretos fijos ni imprimir sus valores.
- Mantener sesiones Django, `SessionAuthentication` y protección CSRF como base.
  Las rutas DRF requieren autenticación por defecto; las excepciones técnicas
  anónimas deben ser explícitas. No se crean endpoints de sesión en esta feature.

### Usuario personalizado y primeras migraciones

El modelo representa una cuenta de acceso, sin datos clínicos ni de perfil.

| Información mínima | Regla |
|---|---|
| Identificador interno | Generado por el sistema y estable; independiente del correo. Su tipo se concreta en el plan. |
| Correo electrónico | Obligatorio, validado y único sin distinguir mayúsculas; único identificador de acceso, sin nombre de usuario alternativo. |
| Contraseña | Almacenada con los mecanismos de hash de Django; nunca en texto plano. Una cuenta sin contraseña utilizable no admite autenticación por contraseña. |
| Estado técnico de actividad | Compatible con Django; una cuenta inactiva no se autentica mediante el mecanismo configurado. No define todavía el flujo de suspensión del producto. |
| Indicadores y relaciones de permisos Django | Compatibilidad con grupos, permisos y herramientas internas; una cuenta ordinaria no obtiene privilegios de personal ni superusuario. |
| Fechas técnicas | Alta y último acceso cuando exista, con instantes normalizados a UTC; no se inventa un acceso para una cuenta que nunca ingresó. |

- Declarar el modelo intercambiable antes de aplicar cualquier migración;
  crearlo en la primera migración de su módulo y versionar las migraciones.
- Tratar `Persona@example.test` y `persona@example.test` como la misma identidad.
  Las rutas internas de creación admitidas eliminan espacios exteriores y
  normalizan el correo a minúsculas. No eliminan puntos ni sufijos `+`, ni
  aplican equivalencias particulares de un proveedor.
- Rechazar correos ausentes o inválidos en las rutas de creación admitidas.
  La base de datos refuerza obligatoriedad y unicidad sin distinguir mayúsculas,
  incluso ante escrituras concurrentes; no basta una consulta previa.
- Proporcionar creación interna de cuentas ordinarias y de superusuario técnico
  con credenciales aportadas por el operador. No sembrar cuentas o contraseñas
  automáticas ni equiparar el superusuario técnico al rol Administrador de MEDLINK.
- Verificar autenticación interna por correo y contraseña, incluidas variaciones
  de mayúsculas, contraseña incorrecta y cuenta inactiva. Esto no acredita aún
  un recorrido HTTP de inicio de sesión, cookies o CSRF de login.

### Entorno integrado y persistencia

- Coordinar frontend, backend y PostgreSQL mediante Compose de desarrollo, con
  versiones reproducibles y acceso al código local. Conservar el funcionamiento
  independiente del frontend y sus controles existentes.
- Permitir que Vite reenvíe `/api/` al backend sin exponer secretos al navegador
  ni habilitar acceso entre orígenes de forma indiscriminada.
- Comprobar disponibilidad de la base y preparación de migraciones durante el
  arranque documentado. Un contenedor iniciado no acredita un servicio listo.
  Un fallo de conexión o migración debe quedar visible y no registrarse como éxito.
- Conservar PostgreSQL al detener o recrear contenedores sin eliminar volúmenes.
  Preparar un directorio privado persistente para futuros originales, separado
  de la base, del código y del contenido público. Solo se comprueba mediante un
  archivo ficticio de control; no se implementan cargas ni descargas.
- Mantener los servicios publicados en localhost y PostgreSQL en la red interna
  de Compose. Las pruebas usan base y directorios distintos de desarrollo;
  no deben modificar sus cuentas ni su archivo ficticio de control.
- Documentar parada y recreación conservando datos. El borrado de volúmenes y
  las migraciones destructivas quedan fuera del recorrido habitual autorizado.

### Contrato técnico de disponibilidad

| Solicitud | Resultado |
|---|---|
| `GET /api/health/` con consulta mínima a PostgreSQL satisfactoria | HTTP 200, JSON `{"status": "ok"}`. |
| La misma solicitud con backend accesible y fallo de conexión o consulta | HTTP 503, JSON `{"status": "unavailable"}`. |
| Métodos de escritura sobre esa ruta | HTTP 405, sin efectos persistentes. |

La ruta admite consulta anónima como excepción técnica explícita y no escribe
datos. Solo informa de conectividad de aplicación y base; no acredita que todas
las funcionalidades o migraciones estén listas. No revela versiones, consultas,
trazas, rutas internas, nombres de bases ni credenciales. Si el backend no está
accesible, no se exige que él pueda responder: se registra el fallo de transporte
o del proxy, distinguiéndolo de una respuesta HTTP de la aplicación.

### Calidad y documentación

- Configurar Ruff para análisis estático y formato, y pytest/pytest-django para
  comportamiento del usuario, migraciones, integridad y contrato técnico.
- Comprobar el sistema Django, ausencia de cambios de modelos sin migración,
  instalación reproducible y ausencia de regresiones del frontend afectado.
- Documentar comandos reales de instalación, construcción, migración, creación
  interna de cuentas, arranque, controles, diagnóstico y parada. Explicar la
  organización y los límites del funcionamiento disponible, con evidencia real.

## 5. Fuera de alcance

- Registro público, endpoints y pantallas de inicio/cierre de sesión, verificación
  de correo, recuperación, cambio de correo y política completa de contraseñas.
- Perfiles, profesión, RUT u otros identificadores personales, datos de salud,
  historial, documentos, procesamiento y colaboración.
- Asignación y combinación de roles de producto, paneles de Soporte y
  Administrador y permisos de negocio. Tampoco se publica un panel Django admin
  como sustituto de esas funciones; se usan herramientas internas para esta base.
- APIs de listado, consulta o edición pública de cuentas y endpoints artificiales
  de negocio para demostrar permisos.
- Proveedores externos, colas, OCR/IA, correo, almacenamiento remoto, respaldos y
  restauración de producción; un volumen de desarrollo no constituye un respaldo.
- HTTPS y despliegue de producción, servidor de producción, CI/CD y Playwright.
- Repetición de la matriz completa de navegadores y teléfonos diferida en
  FEAT-001; esta integración técnica no añade pantallas funcionales de usuario.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | Una copia limpia permite construir los servicios e instalar dependencias con las versiones fijadas y lockfiles intactos, sin depender de paquetes globales no documentados. |
| CA-02 | Frontend, backend y PostgreSQL arrancan con el procedimiento Compose documentado; el backend usa PostgreSQL y la página existente conserva contenido y estilos. |
| CA-03 | Las migraciones se aplican a una base vacía con el usuario personalizado configurado desde el comienzo; repetirlas no duplica datos y no quedan cambios de modelos sin migración. |
| CA-04 | Se crea y recupera una cuenta ficticia por las herramientas internas, con identificador estable, correo válido y contraseña con hash; no tiene privilegios técnicos elevados por defecto. |
| CA-05 | Se rechazan correos ausentes, inválidos y duplicados; PostgreSQL impide identidades duplicadas por mayúsculas, incluidas escrituras concurrentes. Los alias con puntos o `+` no se fusionan. |
| CA-06 | La autenticación interna admite el correo con distinta capitalización y contraseña correcta, y rechaza contraseña incorrecta, identidad inexistente y cuenta inactiva. No se atribuye esta evidencia a un login HTTP. |
| CA-07 | `/api/health/` cumple su contrato de éxito, fallo y métodos, tanto directamente como mediante el proxy Vite. Se distingue indisponibilidad de PostgreSQL de la del backend y no se exponen detalles sensibles. |
| CA-08 | La política DRF requiere autenticación por defecto, conserva sesiones y CSRF, y la excepción anónima se limita a la ruta técnica. Se verifica sin publicar rutas artificiales de negocio. |
| CA-09 | Reiniciar y recrear contenedores sin borrar volúmenes conserva la cuenta ficticia y el archivo de control privado; este archivo no puede recuperarse por rutas públicas del frontend o backend. |
| CA-10 | Las pruebas usan PostgreSQL y almacenamiento aislados; su ejecución y limpieza no cambian la cuenta de desarrollo ni el archivo de control. |
| CA-11 | Cambios locales de backend y frontend se reflejan en desarrollo sin reconstruir imágenes por cada edición. Pasan Ruff, formato, comprobaciones Django y pruebas relevantes; se repiten los controles existentes del frontend afectado. |
| CA-12 | La configuración válida arranca y la ausencia de variables obligatorias falla de forma clara sin mostrar secretos. El repositorio, imágenes del frontend y respuestas no contienen credenciales reales ni datos médicos; PostgreSQL no se publica al host y los servicios accesibles se limitan a localhost. |
| CA-13 | Otra copia limpia puede repetir el recorrido, migraciones, controles, fallo y recuperación de conexión y persistencia siguiendo documentación verificada, con versiones, comandos, resultados y limitaciones registrados. |

Los criterios definieron los resultados aprobados para la implementación.
La correspondencia con tareas y la evidencia posterior se conservan en
[tasks.md](tasks.md); el cierre aprobado se registra al final de este documento.

## 7. Decisiones y condiciones de verificación

### D-01 — Identidad de acceso confirmada

El usuario eligió el 2026-10-28 correo electrónico único sin distinguir
mayúsculas. Esa confirmación inicial resolvió la identidad sin aprobar por sí
sola el documento. La aprobación completa posterior incluye las reglas de
normalización de la sección 4; no autoriza todavía la implementación.

### D-02 — Entorno de cierre aprobado

Se verificará esta fundación en el entorno macOS disponible, incluyendo
Compose y el recorrido desde copia limpia. Windows sigue siendo entorno del
equipo; sus instrucciones deben ser compatibles con PowerShell y distinguir
lo repetido allí de lo previsto. Se repetirá la validación en Windows
al incorporar los primeros recorridos funcionales, junto con la compatibilidad
diferida de FEAT-001. Este alcance de cierre quedó aprobado con esta
especificación el 2026-10-28; no se deriva de la reducción de FEAT-001.

Se localizaron ejecutables de Docker y uv en el equipo; esto no acredita sus
versiones, disponibilidad del motor ni ejecución de contenedores. Antes de
implementar se comprobarán requisitos y acceso al entorno. No se modifica ni
exige sustituir el Python global del usuario para preparar este borrador.

### D-03 — Preparación técnica posterior

El [plan técnico](plan.md) concreta parches y versiones de uv, Psycopg,
pytest, pytest-django, Ruff y Docker/Compose; imágenes, puertos, volúmenes,
variables, estructura mínima, tipo de identificador y restricciones del modelo.
También fijará cómo ejecutar migraciones, cómo demostrar concurrencia y cómo
verificar permisos por defecto, sin crear servicios o capas especulativos.
Salir de las líneas aprobadas requiere exponer y aprobar el cambio previamente.

### Referencias técnicas consultadas — 2026-10-28

- [Usuario personalizado en Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/#using-a-custom-user-model-when-starting-a-project): configurarlo antes de migrar; el modelo debe estar en la primera migración de su app.
- [Normalización de correo en Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/#django.contrib.auth.models.BaseUserManager.normalize_email): la normalización incorporada solo pasa a minúsculas el dominio; la regla de identidad de MEDLINK requiere tratamiento explícito adicional.
- [Política de permisos DRF](https://www.django-rest-framework.org/api-guide/permissions/#setting-the-permission-policy): la política autenticada debe configurarse explícitamente.
- [Arranque de servicios Compose](https://docs.docker.com/compose/how-tos/startup-order/): el inicio de un contenedor no implica que su servicio esté preparado.
- [Persistencia mediante volúmenes](https://docs.docker.com/engine/storage/volumes/): los datos persistentes tienen un ciclo independiente del contenedor.

Estas consultas respaldan las restricciones; no acreditan compatibilidad de
versiones concretas ni verificaciones de MEDLINK ejecutadas.

## 8. Revisión documental

| Fecha | Hecho | Efecto |
|---|---|---|
| 2026-10-28 | El usuario solicita preparar la spec del backend después de cerrar FEAT-001. | Autoriza preparar este borrador y registrar FEAT-002 para SDD; no aprueba su alcance ni autoriza plan, tareas o implementación. |
| 2026-10-28 | El usuario elige correo electrónico único sin distinguir mayúsculas como identificador de acceso. | Confirma D-01; las demás propuestas conservan su estado pendiente. |
| 2026-10-28 | El usuario aprueba expresamente `spec.md` y solicita preparar `plan.md`, consultando antes las decisiones técnicas relevantes pendientes. | Aprueba esta especificación, incluido el entorno de cierre D-02, y autoriza preparar exclusivamente el plan técnico de alto nivel. No autoriza tareas ni implementación. |
| 2026-10-28 | El usuario responde las consultas técnicas: backend y controles en Compose, identificador `BigAutoField` y migraciones como paso explícito anterior al arranque de la API. | Confirma esas decisiones para el plan; no aprueba por inferencia el documento completo ni autoriza tareas o código. |
| 2026-10-28 | El usuario aprueba `plan.md` y solicita crear `tasks.md` exclusivamente desde la especificación y el plan aprobados, consultando cualquier decisión necesaria ausente. | Aprueba el plan y autoriza preparar el desglose verificable de tareas; no aprueba las tareas ni autoriza implementar. |
| 2026-10-28 | El usuario indica «feat002 aprobada, marcala e implementala», después de la revisión del diseño completo sin hallazgos. | Aprueba las tareas y autoriza implementar el SDD; la revisión final del resultado y cierre permanecen pendientes. |

La revisión técnica independiente del diseño completo corresponde cuando existan
especificación, plan y tareas, antes de la aprobación que habilite implementar.
En esa etapa el plan estaba aprobado y las [tareas](tasks.md) eran un borrador.
La autorización posterior de implementación se registra al final del documento;
el informe de revisión del diseño se conserva en el plan.

Comprobación documental del 2026-10-28: `git diff --check` sin incidencias;
especificación, roadmap y changelog comprobados como UTF-8, LF y con salto final,
con 17 enlaces locales y sus anclas válidos. Verificados los trece criterios,
el estado pendiente de FEAT-002 y la conservación del cierre de FEAT-001.
No se ejecutaron pruebas de aplicación por esta preparación documental.

## Autorización de implementación — 2026-10-28

El usuario aprueba FEAT-002, incluidas sus tareas, y solicita marcarla e
implementarla. Se autoriza ejecutar el diseño SDD revisado sin hallazgos.
Las referencias anteriores a falta de autorización describen las etapas previas;
la revisión final del resultado y el cierre permanecen pendientes.

## Revisión final y cierre — 2026-10-29

El usuario aprueba el resultado y solicita cerrar FEAT-002. Los pendientes de
revisión final mencionados en los registros anteriores corresponden a esas
etapas y quedan resueltos con esta instrucción. La evidencia, las limitaciones
conservadas y el registro de cierre están en las [tareas](tasks.md#12-revisión-final-y-cierre--2026-10-29).
El cierre no amplía el alcance aprobado ni incorpora funcionalidades de acceso.
