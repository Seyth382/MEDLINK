# FEAT-015 — Plan técnico de visibilidad del resumen de salud

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-11.
Última actualización: 2026-11-12.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-11.
Aprobación del plan completo: Usuario, 2026-11-11; sección 5.
Autorización actual: Implementar la feature, usuario, 2026-11-11.
Revisión final y cierre aprobados por el usuario el 2026-11-12;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-12).

## 1. Enfoque técnico

Añadir un registro de preferencias en `apps.health`, conforme a la
[decisión previa al plan](spec.md#13-decisión-técnica-confirmada-antes-del-plan--2026-11-11).
`apps.profiles` coordinará su API y la lectura de la vista previa con los datos
y metadatos existentes. En React, extender `features/profile` con configuración
y vista previa, utilizando la sesión y el bloqueo de escrituras de `useAccess`.

Mantener las versiones fijadas en [backend](../../../src/backend/pyproject.toml)
y [frontend](../../../src/frontend/package.json), PostgreSQL y Compose. Reutilizar
HTTP, estilos y recursos existentes; no se requieren dependencias ni servicios
nuevos. La spec conserva alcance, reglas de visibilidad, contenido y criterios;
este plan fija la integración y la secuencia técnica.

## 2. Hoja de ruta de implementación

### 1. Persistir y versionar la selección en salud

Crear `HealthSummaryVisibility` con relación única y protegida al titular,
cinco booleanos y metadatos de revisión conjunta: versión, identificador de la
última operación, digest de su contenido y fecha técnica. Una migración aditiva
creará la tabla; las cuentas sin registro se leerán con los valores iniciales
de spec §5, versión cero y metadatos ausentes. La primera escritura creará el
registro. Las lecturas no inicializarán filas ni modificarán perfiles existentes.

Implementar los servicios de lectura y guardado en salud con el patrón vigente:
transacción y bloqueo primero de la fila de cuenta mediante `select_for_update`,
también al inicializar. Comprobar versión y operación; confirmar juntos controles
y revisión. Repetir la última operación con el mismo contenido y versión original
devolverá lo persistido sin repetir efectos; una versión desactualizada o una
reutilización incompatible producirá conflicto. Las revisiones de datos y del
cuestionario mantendrán sus comandos y no escribirán preferencias.

### 2. Exponer configuración y proyección mediante perfiles

Incorporar estos recursos en las rutas y vistas de `apps.profiles`, reutilizando
`PrivateProfileView`, validación estricta, sesión, CSRF y `no-store`:

| Recurso | Integración prevista |
|---|---|
| `GET /api/profile/visibility/` | Preferencias efectivas y metadatos de revisión, distinguiendo estado inicial y registro guardado. |
| `POST /api/profile/visibility/` | Envoltura vigente `version`, `operation_id`, `data`; cinco booleanos obligatorios y respuesta de configuración confirmada. |
| `GET /api/profile/visibility/preview/` | Proyección de salud guardada filtrada en backend. |

Validar los booleanos como tales y rechazar campos adicionales, incluidos
identificadores de titular. Mantener el contrato de errores existente y conflicto
409. La API privada actual del perfil conserva su snapshot y sus consumidores.

Coordinar la consulta de vista previa desde perfiles: adquirir el mismo bloqueo
de cuenta dentro de una transacción antes de leer preferencias, salud y revisiones
de sección. Así la lectura se coordina con los guardados actuales y evita mezclar
una selección con datos o metadatos de otro guardado concurrente. Salud expone sus
preferencias y datos mediante servicios; perfiles aporta `StepRevision`, evitando
una dependencia de salud hacia perfiles o un ciclo de imports.

Construir una proyección explícita exclusivamente de las secciones visibles,
con sus estados, textos o grupo, procedencia y actualización disponibles. Para
medicamentos y terapias usar la revisión existente de `treatments`, sin inventar
fechas independientes. No serializar el snapshot privado como respuesta de vista
previa ni incluir identificadores de entradas, operaciones, revisiones internas o
metadatos de preferencias. La selección y la construcción de esa proyección
quedan en backend; React solo presenta su resultado.

### 3. Integrar las vistas y su coordinación en React

Registrar en `App` las rutas protegidas `/perfil/visibilidad` y
`/perfil/visibilidad/vista-previa`, con acceso desde Mi perfil y retorno a este.
Mantenerlas separadas del editor clínico y del cuestionario. Añadir cliente y
tipos propios para configuración y proyección, validando las respuestas en su
límite HTTP con las utilidades existentes.

Crear un coordinador de visibilidad junto a `useAccess`, con lecturas limitadas
a estas rutas y borradores/intentos en memoria asociados a cuenta, ubicación y
generación. Usar `privateWrite` para guardar y reconciliar mediante lectura de
configuración y comparación de versión/operación; conservar el bloqueo si tampoco
puede consultarse el resultado. La recuperación explícita resuelve conflictos
sin reenviar el comando ni ejecutar destinos de intentos obsoletos.

La entrada a vista previa consultará su recurso específico, sin derivar salud
del borrador o del snapshot privado del perfil. Reconsultar al volver o recuperar
sesión, descartando resultados anteriores. Vincular retirada de contenido,
limpieza de borradores y control de salida con cambios a los patrones actuales.
La navegación ofrecida por ambas vistas y el cierre de sesión respetarán el
bloqueo compartido durante escritura o reconciliación.

Componer las dos vistas dentro de `features/profile` con los estilos y recursos
vigentes. Ajustar el acceso desde `ProfilePage` y sus destinos de navegación sin
añadir modos o pasos de salud al cuestionario. Mantener `useProfile` para sus
consumidores actuales; la vista previa no lo utilizará como fuente de datos.

### 4. Verificar integración y documentar

Con pytest y PostgreSQL aislado, comprobar migración desde datos existentes,
lecturas sin inicialización, primer guardado, rollback, repetición, conflictos y
concurrencia. Comparar antes/después preferencias, antecedentes y recorrido;
verificar la coherencia de la proyección ante guardados concurrentes. Probar
contratos con sesión y CSRF reales, dos cuentas y manipulación de solicitudes;
comprobar directamente la ausencia de campos ocultos y privados en la respuesta.

Con Vitest/Testing Library, cubrir rutas, borradores, salida con cambios,
reconciliación, respuestas inválidas y tardías, pérdida o cambio de sesión y
separación entre configuración y vista previa. Completar recorridos con API real
en desarrollo/preview: cuentas nuevas y existentes, dos pestañas, persistencia
tras recarga/reingreso, edición posterior de salud y las combinaciones de spec.
Comprobar teclado, textos largos y 360/1280 px; ejecutar los controles vigentes
del README para backend, frontend y migraciones, con regresiones de acceso,
perfil, dashboard y separación del historial/documentos.

Registrar evidencia y límites en las futuras tareas y actualizar documentación
del perfil, dashboard y navegación al implementar. Antes de implementar se
revisará el SDD completo; después, código y evidencia, antes de la revisión final
del usuario. Esta preparación documental no ejecuta esos controles de producto.

## 3. Fundamento y estado de preparación

La lectura del código se contrastó el 2026-11-11 con documentación oficial de
Django 5.2: [migraciones](https://docs.djangoproject.com/en/5.2/topics/migrations/),
[transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/) y
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update).
Se aplica el patrón ya utilizado por el proyecto, cuya integración y comportamiento
deberán verificarse con las versiones fijadas durante la implementación.

El documento mantiene el nivel de hoja de ruta; no duplica el catálogo y las
reglas de la spec ni desglosa tareas. No se han identificado otras decisiones
técnicas relevantes que requirieran consulta para presentar el borrador. La
aprobación posterior y la autorización limitada de tareas constan en sección 5.

## 4. Revisión preliminar — 2026-11-11

El agente configurado `technical-reviewer` inspeccionó directamente spec
aprobada, plan, constitución, estados documentales y código, contratos y pruebas
pertinentes de salud, perfiles, acceso y navegación, frente a `main` (`05758fd`).
Resultado: **sin hallazgos demostrables, bloqueos técnicos ni decisiones humanas
adicionales indispensables para presentar el plan**.

Confirmó la viabilidad del registro propio, inicialización sin escrituras de
lectura, coordinación mediante bloqueo de cuenta, proyección en backend y
separación de rutas/cuestionario. No identificó redundancia sustancial con la
spec, desglose anticipado de tareas ni correcciones necesarias. Los contratos
detallados y la recuperación del coordinador deberán comprobarse al implementar.

El revisor no editó ni ejecutó pruebas, builds, servicios o migraciones. Permisos
heredados, sin sandbox independiente de solo lectura. Esta revisión preliminar
no aprueba el plan ni sustituye la del SDD completo cuando existan las tareas.

El principal comprobó seis Markdown UTF-8/LF sin espacios finales, 250 enlaces
locales y 50 anclas válidos; reglas de spec §4–§8, doce criterios y cuatro
decisiones de producto conservados frente a la entrega aprobada. Solo existen
spec y plan en la feature; `git diff --check` correcto. No se ejecutaron controles
de aplicación por este cambio exclusivamente documental.

## 5. Aprobación del plan y autorización de tareas — 2026-11-11

El usuario aprueba el plan completo y solicita preparar exclusivamente
[tasks.md](tasks.md) desde spec y plan aprobados, sin decisiones nuevas ni código.
El desglose contiene 42 tareas pendientes con dependencias y resultados
observables, en borrador para revisión y aprobación humana. La revisión técnica
del SDD completo corresponde antes de solicitar aprobación para implementar.

## 6. Revisión del diseño SDD completo — 2026-11-11

Se seleccionó el agente configurado `technical-reviewer` para una revisión nueva
de spec y plan aprobados y 42 tareas en borrador. Inspeccionó las tres fuentes,
constitución, estados y documentación pertinentes y código, contratos y pruebas
de salud, perfiles, acceso, navegación y dashboard, frente a `main` (`05758fd`).

Resultado: **sin hallazgos demostrables, bloqueos técnicos ni decisiones humanas
adicionales indispensables**. Confirmó derivación de las fuentes aprobadas, orden
de dependencias y cobertura prevista de CA-01–CA-12, separación respecto del
cuestionario, proyección en backend y verificación de persistencia, concurrencia,
permisos, recuperación y coordinación React. No requirió correcciones.

El revisor solo inspeccionó fuentes y pruebas existentes; no editó ni ejecutó
suites, builds, servicios o migraciones. Las comprobaciones documentales y del
grafo son evidencia ejecutada por el principal, distinguida de la inspección
del revisor. Permisos heredados, sin sandbox independiente de solo lectura.
En esa revisión todavía no había implementación ni evidencia de los criterios.

En esa etapa, las tareas permanecían pendientes de aprobación humana y la
implementación no estaba autorizada. La autorización posterior consta en §7.
Esta revisión no aprueba tareas ni cierra la feature; la ausencia de hallazgos
no garantiza ausencia de defectos.

## 7. Aprobación y autorización de implementación — 2026-11-11

El usuario indica «feat015 aprobada, marcala e implementala»: aprueba las tareas
y autoriza implementar el alcance de spec, plan y tareas, después de la revisión
independiente del SDD completo sin hallazgos. Se inicia la implementación;
esta autorización no representa revisión final ni cierre de la feature.
