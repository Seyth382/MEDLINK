# FEAT-005 — Plan técnico de configuración inicial del perfil

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-02.
Última actualización: 2026-11-03.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-02.
Aprobación del plan completo: Usuario, 2026-11-02.
Autorización de implementación: Tareas aprobadas e implementación y verificación
autorizadas expresamente por el usuario el 2026-11-02.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Base y decisiones técnicas

Hoja de ruta derivada de la spec y de la
[arquitectura](../../constitution/architecture.md),
[stack](../../constitution/tech-stack.md) y
[convenciones](../../constitution/conventions.md). El catálogo de preguntas,
reglas de producto y criterios de aceptación permanecen en la spec.

| Área | Decisión |
|---|---|
| Persistencia | Registros relacionados en PostgreSQL, con una fila por entrada de las listas; confirmado por el usuario antes de redactar este plan. Sin listas clínicas en JSON. |
| Concurrencia | Versión por paso, confirmada por el usuario. Medicamentos y otras terapias mantienen datos independientes y comparten versión porque se guardan en un mismo paso. |
| Dependencias | Conservar versiones y herramientas actuales: Django 5.2.18, DRF 3.18.3, PostgreSQL 17 y React 19.3.1 con React Router 8.5.1 declarativo. Sin nuevas dependencias ni cambios de lockfiles previstos. |
| Integración | Reutilizar sesiones, CSRF, mismo origen y Compose; ampliar la coordinación de acceso existente para incluir escrituras y retirada de datos del perfil. |

Las dos primeras decisiones fueron consultadas y confirmadas expresamente el
2026-11-02. El usuario aprobó posteriormente el plan completo con las elecciones
locales que concretan su implementación.

## 2. Secuencia técnica

### 1. Incorporar datos y límites de responsabilidad

Crear `apps.profiles` para nombre, nacimiento y estado del recorrido, y
`apps.health` para grupo sanguíneo, secciones y entradas declaradas. Relacionar
con el usuario existente, sin añadir salud al modelo de autenticación. Perfiles
coordina los pasos llamando a los servicios de salud; salud no depende de la
navegación ni del estado del cuestionario.

Usar columnas tipadas para valores y estados, claves foráneas para entradas y
metadatos de revisión/actualización por paso. Mantener identificadores estables
al corregir entradas, orden explícito y restricciones de unicidad por titular y
sección. Retirar entradas únicamente por la edición explícita de la spec, sin
introducir borrados de cuenta ni cascadas clínicas como operación de producto.
Aplicar migraciones aditivas; cuentas existentes comienzan sin respuestas ni
ofrecimiento registrado. Una lectura de datos aún inexistentes devuelve ausencia
explícita sin crear filas. La inicialización ocurre en operaciones de escritura.

### 2. Implementar servicios transaccionales y control de versiones

Cada guardado recibe el identificador del paso, su versión leída y un identificador
de operación generado por el cliente. Dentro de `transaction.atomic()`, comprobar
titularidad y versión, aplicar únicamente ese paso y actualizar su revisión,
procedencia, instante técnico y avance. El paso de tratamientos confirma ambas
secciones juntas. No reemplazar el perfil completo al guardar una pregunta.

Combinar comprobación de versión con bloqueo de filas mediante
`select_for_update()`. Inicializar y modificar el avance compartido con un orden
de bloqueo estable por cuenta, sin mantener transacciones durante interacciones
de usuario. Dos guardados de pasos distintos no se rechazan por una versión
global; dos del mismo paso y versión no pueden sobrescribirse silenciosamente.
Los comandos de omisión/finalización comprueban su propio estado vigente y no
revierten un recorrido completado. El avance no se deduce de tener datos de salud.

Conservar el identificador de la última operación confirmada por paso y por
transición de recorrido. Tras una respuesta incierta, una lectura permite
reconciliar contenido, versión y operación: si coincide, se confirma; si hay una
edición posterior, se muestra conflicto y el estado vigente sin afirmar éxito
del intento anterior ni repetirlo. Los errores no modifican la versión guardada.

### 3. Exponer API privada y coordinar el ofrecimiento único

Agrupar bajo `/api/profile/` la lectura propia, guardado de pasos y comandos de
recorrido. Mantener serializers específicos, servicios de escritura y consultas
filtradas por `request.user`; no aceptar titularidad desde el cuerpo. Reutilizar
el formato de errores existente y añadir conflicto de versión HTTP 409. Las
respuestas devuelven solo datos propios, versiones y estado necesarios, con
`Cache-Control: no-store`. Mantener CSRF en escrituras y separar validación de
forma de las invariantes transaccionales y restricciones de base.

Registrar el ofrecimiento con una operación explícita e idempotente por cuenta,
independiente de respuestas y avance. Una transición atómica determina qué
solicitud obtiene la presentación inicial; otra pestaña no obtiene un segundo
permiso. Conservar su identificador de operación para consultar el resultado si
se pierde la respuesta. No escribir desde GET ni repetir comandos automáticamente.
Una redirección requiere además que sigan vigentes cuenta, ubicación e intento;
una confirmación tardía no desplaza al usuario ni reactiva el cuestionario.

### 4. Integrar el cuestionario con sesión, navegación y edición

Añadir `features/profile/` con cliente de API, coordinación del recorrido,
formularios por paso y revisión; registrar `/perfil` en `app/` y el acceso mínimo
desde el inicio actual. Mantener React Router declarativo y el fallback/proxy
existente, que ya admite la nueva ruta. Centralizar la secuencia de pasos para
derivar avance y reanudación sin duplicarla entre pantallas.

Extender la coordinación persistente de acceso con una interfaz acotada para
CSRF y bloqueo de escrituras de perfil y acceso. Extraer HTTP común a `shared/`
solo donde lo reutilicen ambos clientes; no acoplar salud al cliente `/api/auth/`.
Mantener borradores únicamente en memoria, asociados a cuenta, paso y generación.
Al revalidar, retirar el DOM privado y recuperar borradores solo tras comprobar
la misma cuenta; destruirlos al cerrar, cambiar cuenta o abandonar el documento.
Un fallo de lectura conserva incertidumbre y no inicializa un perfil vacío.

Implementar decisiones de guardar/descartar/seguir editando en los controles
de navegación ofrecidos por la aplicación. Durante el envío, bloquear otro
envío, cierre de sesión y navegación de la aplicación hasta resolverlo. El
historial del navegador puede abandonar la vista: invalidar efectos tardíos y
reconciliar antes de habilitar otra escritura. No prometer recuperación de texto
sin guardar tras cerrar o recargar; el aviso nativo de salida será complementario.
Conservar títulos, foco y controles semánticos usando las herramientas existentes.

### 5. Verificar y documentar el recorrido integrado

| Cobertura | Evidencia prevista |
|---|---|
| CA-01, CA-03, CA-10 | Ofrecimiento único con dos pestañas, respuesta perdida, abandono, reingreso y enlaces directos; dashboard ausente. |
| CA-02, CA-04, CA-13–CA-14 | Validaciones backend, estados ausentes y negativos, fechas y listas independientes; reflejo en revisión. |
| CA-05–CA-08 | PostgreSQL aislado: atomicidad, rollback, persistencia, versiones por paso y recuperación de operaciones. Frontend: cambios pendientes, reanudación y respuestas fuera de orden. |
| CA-09, CA-11–CA-12 | Dos cuentas, sesiones y CSRF reales, retirada de datos, teclado y 360/1280 px; controles, documentación y revisión independiente. |

Usar pytest/pytest-django y Vitest/Testing Library existentes; la concurrencia
de filas requiere pruebas transaccionales con conexiones independientes, no
solo mocks. Ejecutar los controles y comandos vigentes del README para ambos
componentes y migraciones. Comprobar desarrollo, preview y copia limpia macOS
con recursos ficticios aislados y lockfiles conservados; distinguir navegador
real, eventos simulados y restauración de caché observada. Mantener Windows y
la matriz real diferidos. Documentar API, datos, coordinación y evidencia al
implementar, sin presentar las propuestas como funcionamiento disponible.

## 3. Fundamento técnico consultado

- [Transacciones Django 5.2](https://docs.djangoproject.com/en/5.2/topics/db/transactions/),
  [bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
  y [restricciones](https://docs.djangoproject.com/en/5.2/ref/models/constraints/):
  soporte del guardado atómico y control de concurrencia previstos.
- [Permisos DRF](https://www.django-rest-framework.org/api-guide/permissions/#limitations-of-object-level-permissions)
  y [sesiones/CSRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication):
  filtros y autorización propios además de la autenticación existente.
- [React Router 8.5.1: aviso de salida](https://reactrouter.com/api/hooks/useBeforeUnload):
  complemento de navegador; las decisiones de cambios pendientes se gestionan
  en los controles de la aplicación, conservando el modo declarativo.

Consultas documentales compatibles con las versiones fijadas; no acreditan
instalación, ejecución, migraciones ni comportamiento implementado.

## 4. Revisión y siguiente etapa

Este plan describe responsabilidades, decisiones, secuencia y verificación;
la spec conserva preguntas, límites, reglas y criterios. No contiene el desglose
de tareas, el esquema exhaustivo de modelos ni un catálogo completo de contratos.

Plan y tareas aprobados por el usuario el 2026-11-02, con revisión del SDD
completo e implementación verificadas posteriormente. El usuario aprobó el
resultado y el cierre el 2026-11-03 (sección 15 de tareas). Los párrafos
siguientes conservan las revisiones de preparación y sus límites; no describen
el estado actual de implementación.

El 2026-11-02 el agente configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`, inspeccionó spec, plan, constitución, cambios
documentales y código/contratos/pruebas actuales relacionados. Informe: **sin
hallazgos demostrables ni bloqueos técnicos identificados**, sin decisiones
humanas adicionales necesarias. Confirmó nivel de hoja de ruta y ausencia de
redundancia sustancial con la spec o desglose anticipado de tareas. No hubo
correcciones necesarias. Inicialización concurrente, operaciones desactualizadas
y ciclo de borradores deberán concretarse en tareas conforme al enfoque previsto.

El principal verificó siete documentos UTF-8/LF, 92 enlaces locales/anclas,
catorce criterios conservados y únicamente spec y plan en la feature;
`git diff --check` sin incidencias. El revisor solo realizó inspecciones, sin
ejecutar pruebas, builds, migraciones ni escrituras. Sandbox heredado, restricción
de escritura de comportamiento y sin aislamiento independiente acreditado.
La revisión no aprueba el plan ni sustituye la futura revisión SDD completa;
no se ejecutaron controles de aplicación por esta preparación documental.

## 5. Aprobación del plan y preparación de tareas — 2026-11-02

El usuario indicó «Plan.md queda aprobado. Ahora crea tasks.md a partir
exclusivamente de spec.md y plan.md». Aprueba el plan completo y autoriza
preparar tareas pequeñas, ordenadas, verificables y con resultado observable,
sin introducir decisiones. Si falta una decisión necesaria, se detiene el
trabajo afectado y se consulta; no se implementa código. Se prepararon 47 tareas
pendientes con dependencias y cobertura de los catorce criterios, sin identificar
una decisión adicional necesaria para el desglose. Las tareas no se aprueban
por anticipación; la revisión del SDD completo se registra en la sección siguiente.

## 6. Revisión del diseño SDD completo — 2026-11-02

El agente configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`, inspeccionó spec y plan aprobados y las 47
tareas en borrador, contrastados con AGENTS, constitución, guía de revisión,
cambios documentales y código/contratos/pruebas pertinentes de la base existente.
Se revisó frente a `main` (`e8dccdd`); los tres documentos nuevos se leyeron
directamente porque todavía están sin seguimiento en Git.

Informe: **sin hallazgos demostrables ni bloqueos técnicos identificados**.
Confirmó derivación de las decisiones aprobadas, tareas ordenadas con resultados
observables, cobertura de los catorce criterios y ausencia de decisiones nuevas
o preguntas necesarias para completar el desglose. No hubo hallazgos que corregir.
Se incorporó su mejora opcional de explicitar solapamiento controlado en las
pruebas concurrentes T19–T20; no cambia requisitos ni herramientas del plan.

El principal verificó ocho documentos UTF-8/LF con salto final, 99 enlaces
locales/anclas, catorce criterios, 47 tareas consecutivas pendientes con resultados
y dependencias anteriores sin ciclos. Todas confluyen en T47; solo existen spec,
plan y tareas en la feature. Principal y revisor ejecutaron `git diff --check`
sin incidencias en cambios versionados; el principal comprobó también formato y
referencias de los documentos sin seguimiento. No se ejecutaron suites, builds,
instalaciones, migraciones ni servicios por esta preparación documental.

El revisor solo inspeccionó y no modificó archivos. Sandbox heredado, con
restricción de escritura de comportamiento y sin aislamiento independiente
acreditado. La revisión completa permite entregar el desglose para aprobación
humana; no aprueba tareas ni autoriza implementación, publicación o cierre.

## Aprobación de tareas e implementación — 2026-11-02

El usuario indicó «feat005 aprobada, marcala e implemntala». Se registra la
aprobación de las tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. El diseño SDD completo ya tiene revisión
independiente sin bloqueos (plan §6). No equivale a revisión final ni cierre,
ni autoriza publicar, integrar o desplegar.
