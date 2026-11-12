# FEAT-016 — Plan técnico de búsqueda y consulta de perfiles

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-12.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-12.
Decisiones técnicas previas: [spec, sección 11](spec.md#11-decisiones-técnicas-confirmadas-antes-del-plan--2026-11-12).
Aprobación del plan completo: Usuario, 2026-11-12; sección 4.
Autorización actual: Implementación autorizada por el usuario el 2026-11-12; tasks.md §11.
Revisión final y cierre aprobados por el usuario el 2026-11-12;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-12).

## 1. Enfoque

Extender `apps.profiles` con el registro de usuarios, su búsqueda y la consulta
visible. Reutilizar la proyección de salud de FEAT-015 y la coordinación de
escrituras por cuenta. En React, integrar gestión propia y consulta ajena en
`features/profile`, junto al router, `useAccess`, HTTP y estilos existentes.

Conservar versiones y lockfiles de [backend](../../../src/backend/pyproject.toml)
y [frontend](../../../src/frontend/package.json), PostgreSQL y Docker Compose.
La normalización usará biblioteca estándar de Python; no se añaden extensiones,
paquetes ni servicios. La spec conserva reglas y criterios; este documento fija
componentes, integración y orden técnico, sin desglosar tareas.

## 2. Hoja de ruta técnica

### 1. Incorporar registro, revisión y soporte de búsqueda

Añadir en perfiles dos modelos: nombres canónicos con titular protegido y marca
de vigente; y estado por cuenta con versión, última operación, digest y fecha.
Restricciones de PostgreSQL garantizarán nombre único en todo el registro,
formato canónico en minúsculas y como máximo un nombre vigente por titular.
Las reservas se representan conservando filas, sin duplicar nombres entre tablas
ni modificar el modelo de acceso o `StepRevision`.

Añadir a `Profile` una copia técnica del nombre para búsqueda. Una única regla
con `unicodedata` y `casefold` normalizará consulta y copia; los guardados de
nombre actualizarán original y copia en la misma transacción. Migraciones
aditivas crearán las tablas y el campo, y una migración de datos completará solo
el valor derivado existente, sin asignar usuarios ni modificar respuestas o
revisiones. Leer cuentas sin registro devolverá ausencia y versión cero sin
crear filas.

### 2. Implementar comandos y consultas de perfiles

El comando de usuario reutilizará transacción y bloqueo primero de la cuenta,
versión y última operación del patrón vigente. Confirmará juntos nombre vigente,
reservas y revisión; capturará colisiones de unicidad fuera del bloque atómico
afectado para devolver indisponibilidad sin dejar la transacción inutilizable.
La repetición idéntica devolverá lo persistido; versión obsoleta o reutilización
incompatible de operación producirá conflicto. No se bloquearán cuentas ajenas
para intentar reclamar sus nombres.

Construir las consultas con el ORM: filtrar cuentas activas con usuario vigente
antes de buscar o contar, normalizar el criterio y paginar en PostgreSQL por
usuario canónico, veinte resultados por página, sin cargar un directorio en
Python. Validar modo, límites de longitud de los campos, criterio no vacío tras
normalizar y página positiva; usar coincidencia exacta de usuario o subcadena
literal de la copia del nombre según la spec.

Para el detalle, resolver el usuario vigente y adquirir el bloqueo de la cuenta
destino; después revalidar actividad y nombre solicitado. Extraer de la vista
previa existente un constructor compartido de proyección bajo ese bloqueo,
coordinado con salud, visibilidad y revisiones. Combinar identidad permitida y
proyección explícita sin usar el snapshot privado; mantener la respuesta de la
vista previa propia. Un cambio durante la resolución no permitirá seguir al
nuevo usuario a través de un nombre anterior.

### 3. Delimitar la API y los datos de transporte

Mantener los recursos privados actuales y añadir los siguientes en perfiles:

| Recurso | Responsabilidad técnica |
|---|---|
| `GET/POST /api/profile/username/` | Lectura propia y comando con `version`, `operation_id` y nombre deseado; valor nulo para retirar y nombre reservado propio para restaurar. Respuesta con vigente y revisión, sin snapshot clínico. |
| `POST /api/profiles/search/` | Consulta sin escrituras, con modo, criterio y página en JSON; respuesta paginada de candidatos permitidos. |
| `GET /api/profiles/by-username/<username>/` | Detalle por usuario vigente; identidad permitida y proyección de salud. |

Reutilizar `AccessView`, validadores estrictos, sesión, CSRF para POST,
`no-store` y contrato de errores. La búsqueda usa POST para evitar términos
personales en URL o logs de acceso; su cuerpo y respuestas tampoco se registran.
La paginación devolverá números de página en vez de enlaces que incorporen el
criterio. Separar serializers propios, candidatos y detalle con listas explícitas
de campos; la ausencia de un perfil consultable tendrá un único error 404.

### 4. Integrar gestión y consulta en React

Registrar `/perfil/usuario` para gestión propia, `/perfiles` para búsqueda y
`/perfiles/:username` para detalle. Conectar Mi perfil y el acceso del dashboard;
no cambiar cuestionario ni registro. Crear clientes tipados que validen las
respuestas y coordinadores separados para gestión propia y consultas ajenas.

La gestión usará `privateWrite` y reconciliación por lectura de versión y
operación, conservando bloqueo ante incertidumbre. La búsqueda POST reutilizará
ese canal para aportar CSRF y coordinación, pero sin tratamiento de escritura
persistente ni reconciliación de operaciones: un fallo permite repetir la
consulta explícitamente. Mantener criterio y página solo en memoria asociada a
cuenta y navegación; volver desde un detalle reconsultará lo vigente, y recargar
búsqueda partirá sin criterio. El detalle siempre leerá su recurso limitado.

Vincular ambos coordinadores a sesión, ubicación, generación y `pagehide`;
limpiar datos al abandonar cuenta y retirar detalle anterior antes de consultar
otro. Reutilizar componentes visuales donde exista composición común, sin
acoplar la consulta ajena al estado privado de `useProfile` o `useVisibility`.

### 5. Verificar integración y actualizar documentación

Con pytest y PostgreSQL aislado, verificar migración y copia derivada,
restricciones, reservas, rollback, recuperación y carreras entre cuentas y
pestañas. Contrastar API con sesión/CSRF reales, equivalencias de búsqueda,
paginación y cambio de nombre, actividad o visibilidad entre lista y detalle.
Comparar respuestas y persistencia para cubrir aislamiento y los criterios
CA-01–CA-13, incluidas regresiones de la proyección y recursos privados.

Con Vitest/Testing Library, comprobar coordinadores, rutas, reconciliación,
retirada de contenido y respuestas obsoletas. Completar recorridos con API real
en desarrollo y preview, dos cuentas, dos pestañas, recarga y reingreso; contrastar
teclado y 360/1280 px según la spec. Ejecutar controles vigentes del README,
registrar evidencia en las futuras tareas y actualizar perfil, dashboard,
navegación, índices, roadmap y changelog al implementar.

## 3. Fundamento y estado de preparación

Contrastado con documentación oficial de Django 5.2 sobre
[restricciones](https://docs.djangoproject.com/en/5.2/ref/models/constraints/),
[transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/) y
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update),
Python 3.13 sobre [Unicode](https://docs.python.org/3.13/library/unicodedata.html),
y DRF sobre [sesión/CSRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication)
y [paginación](https://www.django-rest-framework.org/api-guide/pagination/).
Se conserva el patrón ya utilizado y se comprobará su integración con las
versiones fijadas durante la implementación.

Revisión documental del principal: el plan referencia la spec para alcance,
contenido, estados y criterios; concentra la secuencia y las decisiones técnicas
sin reproducir su catálogo de reglas ni sus consultas. No hay decisiones técnicas
relevantes adicionales pendientes identificadas. No es revisión independiente:
el SDD completo se delegará a `technical-reviewer` cuando existan las tareas,
antes de solicitar autorización para implementar.

Plan pendiente de aprobación humana; no se crea `tasks.md`, no se ejecutan
migraciones o pruebas de aplicación y no se modifica código.

Comprobación documental del principal del 2026-11-12: diez Markdown en UTF-8/LF,
314 enlaces locales y 62 anclas válidos; `git diff --check` correcto. Cuerpo
aprobado de spec §§1–8 conservado mediante comparación SHA-256. Solo spec y plan
en la carpeta; se mantienen los cambios documentales previos de FEAT-015.

## 4. Aprobación del plan y autorización de tareas — 2026-11-12

El usuario aprueba este plan completo y autoriza preparar únicamente `tasks.md`
desde él y la especificación aprobada, sin decisiones nuevas ni código. La
sección 3 conserva el estado y las verificaciones de la entrega inicial.
El desglose quedará en borrador para revisión y aprobación humana; la revisión
independiente del SDD completo no sustituye esa aprobación ni autoriza implementar.

## 5. Revisión del diseño SDD completo — 2026-11-12

Se delegó una revisión nueva seleccionando el agente configurado
`technical-reviewer`, sin heredar el razonamiento del principal, con encargo
limitado a inspección. Examinó directamente spec, plan y las cincuenta tareas,
AGENTS.md, su definición y guía, constitución y código/contratos/pruebas
relevantes de cuentas, perfiles, salud, HTTP, coordinación React y navegación.
Abrió explícitamente los tres archivos nuevos sin seguimiento; comprobó ausencia
de diferencias de `src/` frente a `main` (`cf2733c`). El cierre documental previo
de FEAT-015 quedó fuera del encargo y se conserva.

Resultado: **sin hallazgos demostrables, bloqueos técnicos identificados ni
decisiones humanas adicionales indispensables**. Confirmó coherencia del
desglose con las decisiones aprobadas, cobertura de CA-01–CA-13, resultados
observables y dependencias anteriores. Consideró previsto el tratamiento de
unicidad, atomicidad, reservas, normalización, búsqueda/contadores filtrados,
detalle bajo bloqueo, proyección limitada, sesión, recuperación y resultados
tardíos, así como los controles, documentación y revisiones posteriores.

Como mejora opcional propuso explicitar Unicode compuesto/descompuesto y los
caracteres `%`/`_` en las comprobaciones de equivalencia y subcadena literal.
No identificó una brecha de cobertura, pues esas reglas ya eran exigidas.
Tratamiento del principal: se añadieron esos ejemplos a T07/T18 sin cambiar
requisitos, arquitectura, contratos ni fuentes aprobadas. No hubo hallazgos que
corregir ni seguimiento obligatorio requerido.

El revisor realizó lectura, búsquedas y consultas Git; confirmó cincuenta tareas
pendientes y `git diff --check` correcto, aclarando que este último no examina
los archivos sin seguimiento. Los controles del principal de UTF-8/LF, enlaces,
anclas, grafo de dependencias y SHA-256 fueron evidencia aportada, no reproducida
por el revisor. No ejecutó suites, builds, migraciones o servicios, ni modificó
archivos; no existe evidencia de ejecución de FEAT-016. Heredó los permisos de
la sesión, sin sandbox independiente de filesystem de solo lectura.

El informe no garantiza ausencia de defectos, no aprueba tareas ni autoriza
implementar. Las tareas permanecen en borrador para aprobación humana.
