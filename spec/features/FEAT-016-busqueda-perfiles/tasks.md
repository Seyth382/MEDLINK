# FEAT-016 — Tareas de búsqueda y consulta de perfiles

Estado del documento: Aprobado; 50/50 tareas completadas, revisión final y cierre aprobados el 2026-11-12.
Fecha de preparación: 2026-11-12.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md),
aprobados por el usuario el 2026-11-12.
Autorización actual: Cierre aprobado y commits y publicación en GitHub autorizados por el usuario el 2026-11-12; sección 15.
Aprobación de las tareas: Usuario, 2026-11-12; sección 11.

## 1. Condiciones de ejecución

Las cincuenta tareas siguientes definen la ejecución autorizada. Sus casillas
registran resultados comprobados; preparar el documento por sí solo no acredita
su ejecución. Cada una deriva de las fuentes aprobadas;
las dependencias señalan tareas anteriores.
No se introducen herramientas, campos de producto, permisos o decisiones nuevos.
Si se descubre una decisión necesaria, se detiene el trabajo afectado y se
consulta al usuario antes de continuar su desglose o implementación.

La revisión independiente del SDD completo se registra en el plan antes de
solicitar la aprobación que habilite implementar. T48–T50 corresponden a la
revisión posterior de código y a la aceptación final; son hitos diferentes.

## 2. Persistencia y normalización

Fuentes: plan §2, etapa 1; spec §4 y decisiones técnicas de §11.

- [x] **T01 — Incorporar el registro de nombres y sus restricciones.**
  Dependencias: ninguna.
  Resultado observable: perfiles dispone de nombres canónicos con titular
  protegido y marca de vigente; PostgreSQL impide formato inválido, nombres
  repetidos en el registro y más de un vigente por titular. Las reservas
  conservan sus filas y no duplican nombres entre tablas.

- [x] **T02 — Incorporar el estado de revisión independiente por cuenta.**
  Dependencias: T01.
  Resultado observable: el segundo modelo de perfiles conserva versión,
  última operación, digest y fecha por cuenta, separado del modelo de acceso,
  del cuestionario y de `StepRevision`.

- [x] **T03 — Incorporar la copia del nombre y la normalización compartida.**
  Dependencias: ninguna.
  Resultado observable: `Profile` dispone del campo técnico derivado y una
  única rutina con biblioteca estándar aplica las equivalencias aprobadas tanto
  a la copia como al criterio, conservando el nombre original y su Unicode.

- [x] **T04 — Preparar migraciones aditivas y completar la copia existente.**
  Dependencias: T01, T02, T03.
  Resultado observable: migraciones crean las dos tablas y el campo y completan
  únicamente el valor derivado de perfiles existentes, sin asignar usuarios ni
  alterar originales, respuestas, preferencias o revisiones.

- [x] **T05 — Implementar la lectura propia sin inicialización.**
  Dependencias: T02.
  Resultado observable: la lectura devuelve vigente y revisión, o ausencia y
  versión cero sin crear filas cuando no hay registro; no devuelve un snapshot
  clínico ni modifica perfiles o reservas.

- [x] **T06 — Coordinar el guardado del nombre original y su copia.**
  Dependencias: T03.
  Resultado observable: el guardado existente de nombre actualiza original y
  copia técnica en la misma transacción, también al retirarlo; otros comandos
  conservan sus responsabilidades y el contrato privado vigente.

- [x] **T07 — Verificar migración, restricciones y normalización.**
  Dependencias: T04, T05, T06.
  Resultado observable: pruebas con PostgreSQL aislado contrastan datos antes
  y después de migrar, restricciones reales, lectura sin escrituras y guardados
  de nombre con sus equivalencias, incluido Unicode compuesto/descompuesto;
  no quedan copias obsoletas ni usuarios asignados automáticamente a cuentas
  nuevas o existentes.

## 3. Comandos de usuario y garantías de persistencia

Fuentes: plan §2, etapas 1–3; spec §4 y CA-02, CA-11–CA-13.

- [x] **T08 — Validar y normalizar el comando de usuario.**
  Dependencias: T01, T02.
  Resultado observable: el comando reconoce nombre deseado y retiro nulo,
  aplica formato y unicidad canónica aprobados y valida versión/operación;
  datos inválidos no producen efectos ni permiten elegir otro titular.

- [x] **T09 — Implementar elección, cambio, retiro y restauración atómicos.**
  Dependencias: T05, T08.
  Resultado observable: el servicio bloquea primero la cuenta y confirma juntos
  vigente, reservas y revisión; restaurar reutiliza un nombre propio reservado
  y retirar conserva los registros y recursos independientes.

- [x] **T10 — Incorporar repetición de operación y conflictos.**
  Dependencias: T09.
  Resultado observable: una repetición idéntica devuelve lo persistido sin
  repetir efectos; versión obsoleta o reutilización incompatible de operación
  produce conflicto sin sobrescribir una elección posterior.

- [x] **T11 — Tratar colisiones de nombres sin romper la transacción.**
  Dependencias: T09, T10.
  Resultado observable: colisiones de unicidad se traducen a indisponibilidad
  fuera del bloque atómico afectado; no dejan cambios parciales, no bloquean
  cuentas ajenas ni revelan la identidad de quien ocupa o reservó el nombre.

- [x] **T12 — Verificar comandos, rollback y conservación de recursos.**
  Dependencias: T10, T11.
  Resultado observable: pruebas cubren primera elección, cambio, retiro,
  restauración, reservas propias/ajenas, repetición, conflicto y fallos parciales;
  comparan vigente, revisión y reservas con perfil, cuestionario, salud,
  preferencias, documentos y confirmados antes y después.

- [x] **T13 — Verificar concurrencia con conexiones PostgreSQL independientes.**
  Dependencias: T10, T11.
  Resultado observable: dos cuentas que reclaman el mismo nombre, incluidas
  variantes de mayúsculas, no lo obtienen ambas; dos comandos desactualizados
  del mismo titular no se sobrescriben y un fallo conserva coherencia.

## 4. Búsqueda y proyección de perfiles

Fuentes: plan §2, etapa 2; spec §4–§5 y CA-03–CA-06, CA-10, CA-12.

- [x] **T14 — Implementar criterios y filtro de candidatos en el ORM.**
  Dependencias: T03, T06, T09.
  Resultado observable: solo cuentas activas con usuario vigente participan
  en búsqueda y conteos; usuario exacto admite @ y mayúsculas, y nombre usa
  subcadena literal de la copia normalizada. Modo, longitudes y criterio vacío
  tras normalizar se validan antes de consultar.

- [x] **T15 — Incorporar orden y paginación de candidatos.**
  Dependencias: T14.
  Resultado observable: el resultado se ordena por usuario canónico y se pagina
  en PostgreSQL de veinte en veinte, con página positiva y números de navegación;
  no se carga el directorio en Python ni se generan enlaces con el criterio.

- [x] **T16 — Extraer la proyección compartida de salud visible.**
  Dependencias: ninguna.
  Resultado observable: un constructor reutilizable bajo bloqueo de cuenta
  produce la proyección explícita con salud, preferencias y revisiones actuales;
  la vista previa propia mantiene su contrato y no usa el snapshot privado.

- [x] **T17 — Implementar el detalle coherente por usuario vigente.**
  Dependencias: T09, T16.
  Resultado observable: resolver nombre, bloquear la cuenta destino y revalidar
  actividad/vigencia precede a combinar identidad permitida y salud visible;
  nombre anterior o perfil no consultable no redirige ni devuelve identidad.

- [x] **T18 — Verificar equivalencias, elegibilidad y paginación.**
  Dependencias: T14, T15.
  Resultado observable: pruebas contrastan nombres ausentes y repetidos,
  tildes/mayúsculas, @, coincidencias parciales y exactas, reservas excluidas,
  cuentas inactivas/sin usuario, límites, páginas y ausencia de directorio vacío;
  Unicode compuesto/descompuesto y `%`/`_` contrastan equivalencias y subcadena literal.

- [x] **T19 — Verificar detalle, cambios concurrentes y regresión de vista previa.**
  Dependencias: T06, T10, T16, T17.
  Resultado observable: pruebas cubren cambio/retiro/restauración y actividad
  entre resolución y lectura, salud visible/oculta y sus metadatos; no siguen
  nombres anteriores ni mezclan guardados. La proyección propia conserva su
  contrato y las consultas no modifican recursos.

## 5. API y autorización

Fuentes: plan §2, etapa 3; spec §4–§5 y CA-03, CA-06, CA-07, CA-10–CA-13.

- [x] **T20 — Exponer lectura y comando propios de usuario.**
  Dependencias: T05, T10, T11.
  Resultado observable: GET/POST `/api/profile/username/` reutiliza sesión,
  validación estricta, CSRF y errores existentes; identifica al titular por
  sesión y devuelve vigente/revisión sin información clínica.

- [x] **T21 — Exponer búsqueda POST con candidatos explícitos.**
  Dependencias: T14, T15.
  Resultado observable: `/api/profiles/search/` recibe modo, criterio y página
  en JSON sin escribir; devuelve solo candidatos permitidos y paginación numérica,
  sin términos en URL o logs ni cuerpo/respuestas registrados.

- [x] **T22 — Exponer detalle limitado y errores uniformes.**
  Dependencias: T17.
  Resultado observable: GET `/api/profiles/by-username/<username>/` usa su
  serializer de identidad y proyección limitada; inexistente, inactivo o sin
  usuario vigente producen el mismo error 404 sin exponer la causa.

- [x] **T23 — Verificar contratos y aislamiento con sesión y CSRF reales.**
  Dependencias: T20, T21, T22.
  Resultado observable: pruebas API cubren visitante, dos cuentas, solicitudes
  manipuladas, privilegios técnicos, campos adicionales y `no-store`; candidatos
  y detalle no filtran correo, nacimiento, reservas, marcas internas o salud
  oculta ni habilitan edición, recursos privados o aportes ajenos.

## 6. Integración en React

Fuentes: plan §2, etapa 4; spec §4–§5 y CA-01–CA-08, CA-10–CA-13.

- [x] **T24 — Incorporar clientes y tipos de los tres recursos.**
  Dependencias: T20, T21, T22.
  Resultado observable: clientes HTTP validan respuestas de gestión, candidatos
  y detalle con tipos separados; transportan criterio/página en JSON y manejan
  errores sin reconstruir la consulta ajena desde datos propios.

- [x] **T25 — Registrar rutas protegidas y accesos.**
  Dependencias: T24.
  Resultado observable: `/perfil/usuario`, `/perfiles` y `/perfiles/:username`
  admiten enlace directo, recarga y navegación de sesión; Mi perfil y dashboard
  enlazan a sus destinos sin modificar registro ni cuestionario.

- [x] **T26 — Incorporar lectura y borrador propios del usuario.**
  Dependencias: T24, T25.
  Resultado observable: el coordinador de gestión conserva vigente, revisión
  y borrador en memoria por cuenta/ubicación; carga, ausencia y error se distinguen,
  y cancelar conserva el estado persistido.

- [x] **T27 — Componer gestión y explicación previa de exposición.**
  Dependencias: T26.
  Resultado observable: Mi perfil permite elegir, cambiar, retirar y restaurar
  usuario con acciones explícitas; antes de elegir/restaurar explica quién podrá
  consultar y enlaza a visibilidad, sin cambiar sus preferencias ni exigir
  nombre, profesión o cuestionario completo.

- [x] **T28 — Coordinar guardado, conflictos y reconciliación propia.**
  Dependencias: T26, T27.
  Resultado observable: gestión usa `privateWrite` y lectura de versión/operación
  para confirmar respuestas inciertas; si tampoco puede leer conserva bloqueo.
  Conflicto y recuperación no reenvían el comando ni ejecutan destinos obsoletos.

- [x] **T29 — Incorporar coordinador de búsqueda y paginación en memoria.**
  Dependencias: T24, T25.
  Resultado observable: búsqueda POST usa el canal CSRF y coordinación existente
  sin reconciliación de escrituras; fallo permite repetir explícitamente. Criterio
  y página pertenecen a cuenta/navegación; volver del detalle reconsulta y recargar
  búsqueda parte sin criterio.

- [x] **T30 — Componer búsqueda, candidatos y navegación entre páginas.**
  Dependencias: T29.
  Resultado observable: se distinguen los dos criterios, carga, validación,
  resultados, sin coincidencias y error; candidatos muestran solo identidad
  permitida y enlaces por usuario vigente, con navegación de páginas sin datos
  personales en URL o almacenamiento persistente.

- [x] **T31 — Incorporar coordinador de detalle por usuario.**
  Dependencias: T24, T25.
  Resultado observable: cada destino consulta su recurso limitado, retirando
  el detalle anterior antes de recuperar otro; ausencia uniforme y error no
  se confunden con falta de salud visible.

- [x] **T32 — Componer el perfil visible con su identidad y procedencia.**
  Dependencias: T31.
  Resultado observable: la vista distingue perfil ajeno y Mi perfil y presenta
  secciones permitidas completas, estados y fechas disponibles; todas ocultas
  no niega antecedentes. No ofrece edición, documentos, historial o aportes ajenos.

- [x] **T33 — Integrar limpieza de sesión, ubicación y respuestas tardías.**
  Dependencias: T28, T29, T31.
  Resultado observable: coordinadores se vinculan a sesión, ubicación, generación
  y `pagehide`; sesión incierta retira contenido y al abandonar cuenta se limpian
  borradores, criterios y detalles.
  Respuestas de otra cuenta, candidato o navegación no reponen datos ni destinos.

- [x] **T34 — Verificar gestión propia y recuperación en frontend.**
  Dependencias: T27, T28, T33.
  Resultado observable: Vitest/Testing Library cubre acciones, explicación de
  exposición, cancelación, reservas, conflictos, respuesta perdida, lectura de
  recuperación fallida y CSRF, sin éxito ficticio ni reenvíos automáticos.

- [x] **T35 — Verificar búsqueda, transporte y navegación en frontend.**
  Dependencias: T29, T30, T33.
  Resultado observable: pruebas cubren criterios, páginas, datos inválidos,
  fallos y reintento explícito, vuelta desde detalle y recarga vacía; comprueban
  JSON y ausencia de persistencia del criterio, candidatos y salud privada.

- [x] **T36 — Verificar detalle, rutas y retirada de contenido.**
  Dependencias: T25, T31, T32, T33.
  Resultado observable: pruebas cubren enlace directo, perfil no disponible,
  salud vacía visible/oculta, contenido completo, cambio de candidato y pérdida
  o cambio de sesión, incluidos resultados tardíos y regresiones pertinentes.

## 7. Controles y recorridos integrados

Fuentes: plan §2, etapa 5; spec §8, CA-01–CA-13.

- [x] **T37 — Ejecutar controles backend y comprobaciones de migraciones.**
  Dependencias: T07, T12, T13, T18, T19, T23.
  Resultado observable: se ejecutan análisis, formato, Django, pruebas y
  comprobaciones de migraciones vigentes del README en entorno aislado; quedan
  registrados comandos, resultados, fallos y límites, conservando versiones.

- [x] **T38 — Ejecutar controles frontend y build.**
  Dependencias: T34, T35, T36.
  Resultado observable: análisis, formato, tipos, pruebas y build vigentes del
  README quedan ejecutados con sus resultados y regresiones pertinentes de
  acceso, perfil, visibilidad y dashboard, sin cambiar herramientas ni lockfiles.

- [x] **T39 — Recorrer gestión y persistencia con API real y dos cuentas.**
  Dependencias: T37, T38.
  Resultado observable: cuentas ficticias nuevas y existentes eligen, cambian,
  retiran y restauran; se comprueban reservas ajenas, reingreso y recarga,
  conservación de datos propios y mantenimiento del ingreso por correo.

- [x] **T40 — Recorrer búsqueda y consulta ajena con cambios posteriores.**
  Dependencias: T39.
  Resultado observable: ambos criterios y paginación llevan al perfil correcto;
  un resultado anterior se contrasta tras cambio/retiro de usuario, actividad o
  visibilidad. Enlaces anteriores no redirigen y cambios de salud se reflejan
  sin exponer ocultos, correo, nacimiento o reservas.

- [x] **T41 — Contrastar dos pestañas, fallos y recuperación.**
  Dependencias: T39, T40.
  Resultado observable: dos pestañas comprueban conflicto sin sobrescritura;
  fallos y respuestas inciertas se contrastan con lo persistido y permiten
  recuperar sin reenvío o éxito ficticio. Se distingue evidencia real de los
  fallos simulados en pruebas, sin atribuirles un recorrido de navegador inexistente.

- [x] **T42 — Contrastar independencia del cuestionario y recursos privados.**
  Dependencias: T39, T40, T41.
  Resultado observable: consultar y gestionar usuario conserva recursos no
  afectados; cuentas sin nombre, sin usuario o con cuestionario en sus cuatro
  estados mantienen acceso propio. Poder buscar sin usuario no permite que
  otros abran ese perfil ni elimina las restricciones de documentos o aportes.

- [x] **T43 — Revisar teclado y presentación en desarrollo y preview.**
  Dependencias: T27, T30, T32, T40, T41.
  Resultado observable: gestión, búsqueda y detalle son legibles a 360 y
  1280 px, con entradas largas, listas completas, páginas, errores y estados;
  foco y acciones funcionan por teclado. Se conserva el diferimiento vigente
  y no se acredita compatibilidad en entornos no revisados.

## 8. Documentación, evidencia y revisión final

Fuentes: plan §2, etapa 5; spec §5 y CA-09.

- [x] **T44 — Documentar módulo de perfiles y contratos implementados.**
  Dependencias: T42, T43.
  Resultado observable: la documentación explica persistencia, copia normalizada,
  API, reservas, permisos y recuperación reales, con datos ficticios y límites;
  actualiza los textos que aún presentan la consulta ajena como futura.

- [x] **T45 — Documentar integración del dashboard y navegación.**
  Dependencias: T44.
  Resultado observable: dashboard y guía de navegación describen accesos,
  rutas, retorno, sesión y memoria de búsqueda, preservando la vista previa
  propia y los recorridos privados existentes.

- [x] **T46 — Actualizar índices y estado del proyecto.**
  Dependencias: T45.
  Resultado observable: README, índice documental, roadmap y changelog enlazan
  funcionamiento y evidencia y distinguen implementación disponible de revisión
  final y cierre, sin adelantar estados por la autorización inicial.

- [x] **T47 — Registrar evidencia por criterio de aceptación.**
  Dependencias: T37, T38, T39, T40, T41, T42, T43, T46.
  Resultado observable: este documento relaciona CA-01–CA-13 con resultados,
  comandos y límites obtenidos, separando pruebas, API, navegador y simulaciones;
  los artefactos usan solo datos ficticios y no incluyen credenciales o salud real.

- [x] **T48 — Obtener revisión independiente del código y evidencia.**
  Dependencias: T47.
  Resultado observable: `technical-reviewer` contrasta implementación, pruebas
  y evidencia con spec y plan aprobados, sin editar ni ejecutar controles que
  escriban; alcance, hallazgos y limitaciones quedan registrados.

- [x] **T49 — Tratar hallazgos y verificar las correcciones.**
  Dependencias: T48.
  Resultado observable: hallazgos reciben tratamiento dentro del alcance,
  verificación y seguimiento independiente cuando corresponda; decisiones o
  aceptación de riesgos se consultan al usuario y no quedan críticos o altos
  sin resolver. Si no hay hallazgos se registra, sin inventar correcciones.

- [x] **T50 — Entregar para revisión final del usuario.**
  Dependencias: T49.
  Resultado observable: funcionamiento, evidencia y límites se presentan para
  aceptación final; solo después de aprobación expresa se registra cierre y
  estados como completados, separados de la autorización para implementar.

## 9. Cobertura prevista de aceptación

| Criterio de la spec | Tareas que lo implementan o verifican |
|---|---|
| CA-01 — Acceso, navegación y distinción de perfiles. | T25, T30, T31, T32, T36, T39, T40. |
| CA-02 — Elección propia, formato y acceso por correo. | T01, T02, T03, T04, T05, T07, T08, T09, T20, T26, T27, T34, T39, T42. |
| CA-03 — Detalle con identidad y solo salud permitida. | T16, T17, T19, T22, T23, T24, T31, T32, T36, T40. |
| CA-04 — Estados, contenido completo y procedencia. | T16, T19, T32, T36, T40, T43. |
| CA-05 — Datos actuales y consultas sin efectos. | T05, T06, T07, T12, T16, T17, T19, T21, T40, T42. |
| CA-06 — Aislamiento, manipulación y recursos privados. | T11, T12, T14, T18, T20, T21, T22, T23, T30, T32, T40, T42. |
| CA-07 — Sesión, no-store y resultados tardíos. | T20, T21, T22, T23, T25, T28, T29, T31, T33, T34, T35, T36. |
| CA-08 — Estados de interfaz, errores, teclado y adaptación. | T26, T27, T28, T29, T30, T31, T32, T34, T35, T36, T41, T43. |
| CA-09 — Evidencia, documentación y revisiones. | T37, T38, T39, T40, T41, T42, T43, T44, T45, T46, T47, T48, T49, T50. |
| CA-10 — Datos de candidatos, criterios y paginación. | T03, T06, T14, T15, T18, T21, T23, T24, T29, T30, T35, T40. |
| CA-11 — Ciclo, reservas y concurrencia. | T01, T02, T08, T09, T10, T11, T12, T13, T17, T19, T20, T27, T34, T39, T41. |
| CA-12 — Elegibilidad, retiro y explicación de exposición. | T09, T12, T14, T17, T18, T19, T22, T23, T27, T31, T34, T36, T39, T40, T42. |
| CA-13 — Persistencia, atomicidad, cancelación y recuperación. | T02, T04, T05, T09, T10, T11, T12, T13, T20, T26, T28, T34, T39, T41, T42. |

La cobertura es prevista: no acredita ejecución de tareas ni cumplimiento de los
criterios. Los resultados se incorporarán al implementar, una vez autorizado.

## 10. Estado de preparación

El usuario aprobó spec y plan y autorizó exclusivamente este desglose el
2026-11-12. Se preparan cincuenta tareas sin decisiones nuevas identificadas.
La [revisión independiente del SDD completo](plan.md#5-revisión-del-diseño-sdd-completo--2026-11-12)
terminó sin hallazgos demostrables, bloqueos técnicos ni decisiones humanas
adicionales indispensables. Se precisaron en T07/T18 los ejemplos opcionales de
Unicode y subcadena literal, sin nuevas reglas. Las tareas permanecen en borrador
para aprobación humana y no habilitan implementación.

Comprobación documental final del principal del 2026-11-12: once Markdown UTF-8/LF,
322 enlaces locales y 64 anclas válidos; cincuenta tareas sin marcar, todas con
resultado observable y 106 dependencias anteriores sin ciclos, confluyendo en
T50. La matriz cubre los trece criterios y todas las tareas. Cuerpos aprobados
de spec §§1–8 y plan §§1–2 conservados por SHA-256; `git diff --check` correcto.
No se ejecutan controles de aplicación y no hay cambios de `src/` frente a la
base local `main` (`cf2733c`). Se conservan los cambios documentales previos.

## 11. Aprobación e inicio de implementación — 2026-11-12

El usuario indica «feat016 aprobada, amrcale e implementala». Se registra la
aprobación de las tareas y la autorización para implementar FEAT-016 según
spec y plan aprobados, después de la revisión independiente del diseño sin
hallazgos. No equivale a aceptación final ni cierre. Los estados de preparación
anteriores son históricos; la ejecución y sus resultados se registrarán debajo.

## 12. Implementación y evidencia — 2026-11-12

T01–T47 ejecutadas. El estado histórico de preparación permanece arriba;
la revisión técnica posterior y la aceptación final son hitos separados.
Cambios previos de FEAT-015 conservados; trabajo en
`codex/FEAT-016-busqueda-perfiles`, sin commits, publicación o integración.

### Resultado y persistencia

Dos modelos independientes de perfiles mantienen usuario canónico, reservas y
revisión. Restricciones PostgreSQL y bloqueo primero de cuenta garantizan
unicidad, un solo vigente y atomicidad. Cambio/retiro no modifican perfil,
cuestionario, preferencias, documentos o confirmados. La copia de nombre usa
casefold/NFD/marcas Unicode y se actualiza junto al original. Migraciones `0003`
y `0004` aditivas completan solo el derivado; lecturas no inicializan registros.
La prueba histórica de migración de FEAT-014 contrasta también el nuevo derivado;
la de FEAT-015 compara las columnas originales para conservar su alcance.

API propia y consulta autenticada entre cuentas separadas, con listas explícitas de campos,
CSRF y no-store. Consultas ORM filtran cuentas activas y usuario vigente antes de
contar y paginar veinte por página, orden canónico, sin directorio en Python.
Detalle revalida bajo bloqueo y comparte proyección con la vista previa propia;
ocultos nunca llegan al cliente. Búsqueda POST no persiste ni registra términos.
El cliente admite páginas acortadas por cambios entre conteo y consulta.

React añade gestión, búsqueda y detalle, con accesos desde Mi perfil e Inicio,
reconciliación por lectura, cancelación y conflictos explícitos, sin reenvíos.
Criterio/página viven solo en memoria durante búsqueda/detalle; retorno reconsulta,
recarga limpia, cambio de sesión/candidato y pagehide retiran contenido y
resultados obsoletos. La composición de salud visible se reutiliza en vista previa.
Sin paquetes, servicios o cambios de versiones/lockfiles del producto.

### Controles ejecutados

Desde la raíz, con el Docker del proyecto:

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && pytest -q'
docker compose run --rm backend sh -c 'python manage.py migrate --noinput && python manage.py makemigrations --check --dry-run && python manage.py migrate --check && uv sync --locked'
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test --maxWorkers 1 && pnpm build'
```

Resultados: **445 backend correctas** en 232,23 s; Ruff y formato de 111 Python,
Django sin incidencias. Comprobaciones de esquema sin diferencias ni migraciones
pendientes; `uv sync --locked` correcto, sin cambiar lockfile. Migraciones
`profiles.0003/0004` aplicadas en desarrollo. **217 frontend correctas** en
24,00 s; ESLint, Prettier, tipos y build correctos, 146 módulos transformados.
Entornos fijados: Python 3.13.18/Django 5.2.18/PostgreSQL 17.11 y
Node 24.22.1/pnpm 12.15.0, imágenes existentes del proyecto.

La primera pasada de lint detectó líneas largas antes de aplicar Ruff; se
corrigió el formato y un comentario. La primera suite de perfiles pasó 242/243:
el test de longitud excesiva esperaba IntegrityError, pero PostgreSQL usa
DataError para varchar(30). Se precisó esa expectativa, conservando el rechazo;
la suite completa posterior pasó. En la primera suite frontend paralela pasaron
214/215 con un timeout de Testing Library en procesamiento (sin cambios en ese
módulo). Repetida completa con un worker: 216/216, incluida una comprobación
adicional de página acortada. No se alteraron límites ni herramientas del proyecto.
Tras revisar capturas se aplicó `profile-input` a los dos campos nuevos y se
repitieron formato, build y ensayo real con sus capturas actualizadas.

### Cobertura obtenida

| Criterio | Evidencia principal |
|---|---|
| CA-01 | Rutas protegidas y enlaces Inicio/Mi perfil; Vitest de navegación, directo y retorno; navegador con dos cuentas. |
| CA-02 | Validación y restricciones reales, estados nuevos/existentes sin asignación; gestión independiente; nuevo ingreso real por correo. |
| CA-03 | 32 combinaciones de visibilidad en detalle, equivalencia con vista previa y listas de campos; API/navegador omiten sangre oculta. |
| CA-04 | Veinte entradas, estados y procedencia/fecha; estado vacío visible distinto de todas ocultas, DOM y navegador. |
| CA-05 | Snapshot y recursos conservados, migración derivada; lectura concurrente espera salud/visibilidad actuales y revalida usuario. |
| CA-06 | Sesión/CSRF reales, manipulación, campos adicionales, reservas no reveladas, aislamiento privado y profesiones sin privilegios. |
| CA-07 | no-store en API, rutas anónimas rechazadas; DOM retira datos y descarta respuestas tardías en otra sesión/candidato/ubicación. |
| CA-08 | Vacío inicial, validación, carga, sin coincidencias, error y no disponible; foco/teclado y 360/1280 px sin desbordamiento. |
| CA-09 | Suites, controles y ensayo reproducible aislado, documentación actualizada; T48–T50 conservan su secuencia y estado. |
| CA-10 | Exacto con @/mayúsculas, parcial literal, Unicode compuesto/descompuesto y %/_; 23 candidatos en páginas 20/3, sin correo/nacimiento/salud. |
| CA-11 | Ciclo, reservas propias/ajenas, operaciones repetidas y conflictos; conexiones PostgreSQL independientes y dos pestañas reales. |
| CA-12 | Inactivos y sin usuario excluidos, 404 uniforme bajo carreras; explicación previa y controles; retiro real invalida enlace anterior. |
| CA-13 | Rollback y conservación de documentos/confirmados; guardado, recarga, reingreso, cancelación y recuperación sin reenvíos. |

Pruebas directas en
[test_discovery.py](../../../src/backend/apps/profiles/tests/test_discovery.py),
regresiones de perfiles/visibilidad e identidad, y
[DiscoveryPage.test.tsx](../../../src/frontend/src/features/profile/DiscoveryPage.test.tsx).

### Recorridos reales, presentación y límites

[Ensayo integrado y capturas](../../../docs/evidence/FEAT-016/README.md) con
Compose `medlink-feat016`, base PostgreSQL tmpfs independiente de desarrollo,
cuentas nuevas/existentes ficticias y cuatro estados de cuestionario. Script
versionado con Playwright temporal preexistente, Chromium 158.0.8127.18 en macOS.
Desarrollo localhost:5180 y preview localhost:4180; 15 mediciones 360/1280 px con
ancho de documento igual al viewport, sin errores JavaScript. Principal inspecciona
capturas y corrige el estilo de entrada antes del ensayo final.

API HTTP usa cookies/sesiones y CSRF reales; gestiona ciclo y reserva, búsqueda
por ambos modos, páginas 20/3, salud limitada y todas ocultas, conservando perfil.
Navegador comprueba dos pestañas con conflicto y recuperación, cancelación,
guardado por teclado, recarga, reingreso por correo, visitante sin usuario,
retorno a página 2 y recarga de búsqueda vacía, detalle completo e invalidación
del enlace tras retiro. Preview repite composición y teclado con API real.

Respuestas perdidas, lecturas fallidas, validación, CSRF vencido y respuestas
tardías son simulaciones Vitest; no se atribuyen a cortes de servicio reales ni
al navegador. Las carreras y rollback son PostgreSQL real con conexiones y
fallos controlados. No se envían documentos a terceros. Windows y matriz real
de navegadores/teléfonos conservan el diferimiento; no hay despliegue.

## 13. Revisión técnica de implementación

Se seleccionó el agente configurado `technical-reviewer` en un contexto nuevo,
sin heredar razonamiento del implementador. Revisó directamente el SDD aprobado,
constitución, código seguido y nuevo sin seguimiento, pruebas, documentación,
script/Compose y quince capturas del ensayo, frente a `main` local `cf2733c`.
El cierre documental previo de FEAT-015 quedó fuera del encargo.

Informe inicial: **un hallazgo medio, R-016-01; sin otros hallazgos demostrables,
críticos, altos o decisiones humanas indispensables identificadas**. El backend
ordenaba por usuario con la collation PostgreSQL, mientras el parser imponía
además orden lexicográfico JavaScript. Con `ana_1` y `ana1` rechazaba una página
válida como invalid_response. El revisor solicitó evidencia al principal:
SELECT de solo lectura confirmó `en_US.utf8` en desarrollo, suite y ensayo y el
orden de seis usuarios mixtos, registrado en
[collation.json](../../../docs/evidence/FEAT-016/collation.json).

Tratamiento dentro del alcance: se retiró el comparador incompatible; el backend
conserva la autoridad del orden estable y el parser valida unicidad con Set.
Se añadió regresión frontend con los seis usuarios en su orden real y rechazo
de duplicados, y se amplió el ensayo HTTP/navegador a esos candidatos y páginas
mixtas. Verificación posterior: lint, formato, tipos, **217 pruebas frontend correctas**
en 24,00 s y build de 146 módulos. El ensayo HTTP/navegador completo vuelve a pasar,
con los seis usuarios en orden en_US.utf8 y páginas mixtas de 29 resultados en
20/9; conserva además el caso de 23 resultados en páginas de 20/3. Quince mediciones de 360/1280 sin overflow
y sin errores JavaScript. Backend no cambió después de su suite de 445 pruebas correcta.
Seguimiento independiente completado por el mismo revisor: **R-016-01
subsanado técnicamente, sin nuevos hallazgos demostrables ni pendientes en el
alcance afectado**. Inspeccionó parser, regresión frontend, script y artefactos,
confirmando conservación del orden y rechazo de duplicados, prueba de los seis
usuarios y páginas reales de 29 en 20/9. La evidencia backend anterior permanece
aplicable al código no modificado. No quedan hallazgos críticos, altos o medios
pendientes identificados.

El revisor leyó evidencia de suites y recorridos; no ejecutó suites, build,
migraciones ni servicios y no editó archivos. Comprobó git diff --check para los
seguidos y aclaró que no cubre archivos sin seguimiento. Hereda los permisos del
principal; no es un sandbox independiente de solo lectura. La revisión no aprueba
ni cierra la feature ni garantiza ausencia de defectos.

## 14. Entrega para revisión final — 2026-11-12

T01–T49 completadas con evidencia; T50 permanece pendiente de la revisión final
del usuario y del cierre expreso. Se entrega gestión propia de usuario y reservas,
búsqueda paginada y detalle visible, con documentación, migraciones y controles.
445 pruebas backend y 217 frontend correctas; revisión independiente y seguimiento
sin hallazgos pendientes. No se registran commits, publicación, integración ni
aprobación humana final por esta entrega.

Comprobación documental del principal: quince Markdown UTF-8/LF con salto final,
389 enlaces locales y 73 anclas válidos; git diff --check y sintaxis del ensayo
correctos. Las versiones y lockfiles se conservan. El entorno efímero del ensayo
se retira después de guardar evidencia; desarrollo conserva su base y servicios.
Windows y matriz real de navegadores/teléfonos siguen diferidos, sin afirmar
compatibilidad en equipos no comprobados.

## 15. Revisión final y cierre — 2026-11-12

El usuario indica «cierra la feat, ya esta revisada y haz los commit a github».
Se registra la revisión final aprobada y el cierre de FEAT-016: **50/50 tareas
completadas**, incluida T50. Se conserva la cobertura CA-01–CA-13, las 445 pruebas
backend y 217 frontend correctas, los controles y recorridos reales de la sección
12 y la revisión técnica independiente con seguimiento sin hallazgos pendientes
de la sección 13.

El cierre actualiza SDD, roadmap, índices y evidencia sin cambiar código ni
versiones. Se comprueban coherencia documental, enlaces, formato y diff; no se
repiten suites de aplicación por estos cambios documentales. Permanecen el
diferimiento de Windows y de la matriz de navegadores/teléfonos reales y los
límites de disponibilidad y validación clínica registrados.

La misma solicitud autoriza crear los commits y publicar la rama de trabajo en
el remoto GitHub configurado. Se conserva el cierre documental previo de
FEAT-015 en un commit separado. La publicación de esta rama no equivale a su
integración en `main` ni a un despliegue; esas acciones no se ejecutan por esta
solicitud. No se inicia otra feature.
