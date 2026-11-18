# FEAT-020 — Plan técnico de avatar de perfil elegible

Estado: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-17.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-17.
Aprobación del plan completo: Usuario, 2026-11-17; sección 6.
Autorización actual: Implementación y verificación autorizadas el 2026-11-17;
tasks.md §7. Las secciones de preparación conservan su contexto histórico.

## 1. Enfoque y límites técnicos

Ampliar Perfiles con una sección de preferencia visual independiente del
cuestionario. Reutilizar su snapshot privado, revisión por sección y coordinador
de edición, sin crear un subsistema de avatares o almacenamiento de archivos.
La [spec](spec.md) conserva las reglas y criterios; este plan establece las
responsabilidades y la secuencia de implementación y verificación.

Mantener las versiones fijadas en
[package.json](../../../src/frontend/package.json),
[pyproject.toml](../../../src/backend/pyproject.toml) y sus lockfiles:
React 19.3.1, TypeScript 6.0.3, React Router 8.5.1, Vite 8.3.3,
Tailwind 4.3.3, Python 3.13.18, Django 5.2.18 y DRF 3.18.3,
con PostgreSQL 17 y los gestores existentes pnpm 12.15.0 y uv.
No añadir dependencias ni cambiar lockfiles. Sí se requiere una migración
aditiva de Perfiles, sin recalcular ni modificar información médica.

## 2. Hoja de ruta técnica

### 1. Persistir la preferencia con revisión independiente

En [models.py](../../../src/backend/apps/profiles/models.py), añadir a `Profile`
el campo `avatar` de catálogo cerrado: `default`, `man`, `woman`, `doctor_man`
y `doctor_woman`; valor inicial `default`. Aplicar una restricción de catálogo
en base de datos. Añadir `avatar` a `SECTIONS` y a la restricción de
`StepRevision`, conservando `STEPS` y sus seis pasos sin cambios.

La migración añade el campo con el valor neutro a perfiles existentes y amplía
la restricción de revisiones. No crea perfiles o revisiones para cuentas que
todavía no los tienen, ni modifica profesión, avance, ofrecimiento o datos de
salud. Lecturas sin perfil devuelven la preferencia neutra sin escribir.

En [services.py](../../../src/backend/apps/profiles/services.py), incorporar
`avatar` al snapshot como bloque paralelo a `profession`, con
`data: {avatar: opción}`, `version`, `operation_id`, `updated_at` y `source`.
Reutilizar `source: self_declared` tras guardar y `null` sin revisión;
el frontend lo presenta como elección visual, sin etiquetas clínicas.

Añadir `save_avatar` apoyado en `_save_section`: validación de catálogo también
en el caso de uso, bloqueo inicial de la cuenta, revisión de la sección,
digest del comando e identificación de operación dentro de la transacción.
Repetir la última operación con el mismo contenido y versión original devuelve
el snapshot sin otro efecto; otra versión o reutilización incompatible produce
`version_conflict` 409. Cambiar avatar no actualiza `journey` ni `offered_at`.
No extender la retención de operaciones más allá del mecanismo actual.

### 2. Exponer el contrato privado compatible

Extender [serializers.py](../../../src/backend/apps/profiles/serializers.py),
[views.py](../../../src/backend/apps/profiles/views.py) y
[urls.py](../../../src/backend/apps/profiles/urls.py):

| Operación | Contrato |
|---|---|
| `GET /api/profile/` y snapshots de comandos existentes | Añaden `avatar` al snapshot completo, sin eliminar campos actuales. |
| `POST /api/profile/avatar/` | `{version: entero no negativo, operation_id: UUID, data: {avatar: opción}}` → snapshot confirmado. |

Usar serializers estrictos con entero real para versión y texto del catálogo
exacto para avatar. Rechazar campos extra, cuerpos sin datos obligatorios,
valores nulos, booleanos, números, URL y opciones desconocidas; no interpretar
vacío como restablecimiento. `default` es el restablecimiento explícito.
Obtener siempre el titular de `request.user`, sin identificadores de cuenta
en el cuerpo. `/steps/avatar/` sigue siendo una ruta de paso inválida.

Reutilizar `PrivateProfileView`, sesión, CSRF, JSON, errores en español y
`Cache-Control: no-store`. La preferencia no se añade a candidatos, perfiles
ajenos, vistas previas de salud ni consultas de Compartición. No cambiar sus
serializers o permisos. La lectura no inicializa ni ofrece el cuestionario.

### 3. Integrar edición y recuperación en el coordinador de perfil

En [api.ts](../../../src/frontend/src/features/profile/api.ts), extender
`EditableSection`, `Data`, `Profile`, `savedSection` y el parser con el bloque
`avatar`, validando catálogo y metadatos. Una respuesta inválida produce fallo
de lectura; no convertir un bloque ausente o desconocido en elección neutra.
Actualizar fixtures del snapshot y consumidores afectados junto al contrato.

En [useProfile.ts](../../../src/frontend/src/features/profile/useProfile.ts),
habilitar `/perfil/editar/avatar` mediante el reconocimiento de secciones
existente y enviar a `avatar/`, sin incorporarlo al cuestionario. Reutilizar
borrador en memoria, `baseVersion`, UUID, `privateWrite` y confirmación por
operación/revisión. Guardar o cancelar vuelve a `/perfil`; salir con cambios
mantiene la decisión de guardar, descartar o seguir editando.

Reutilizar reconciliación por lectura ante conexión o respuesta inciertas y
409: un resultado confirmado adopta el snapshot; otro resultado conserva
borrador y exige recuperar la versión vigente; una lectura fallida mantiene
el bloqueo hasta consulta explícita. No hacer reenvíos automáticos ni confirmar
por la coincidencia del dibujo solamente. Conservar renovación CSRF, bloqueo
de operaciones, descarte por generación/ubicación y filtrado de render por
cuenta y sesión. Cambio de cuenta, logout y `pagehide` eliminan el estado que
corresponda; respuestas tardías no restauran un avatar o navegan en otra cuenta.

### 4. Dibujar el catálogo y componer selector y header

Crear en `features/profile` un componente `ProfileAvatar` con SVG locales y
tipado del catálogo. Compartir sus dibujos entre perfil y dashboard; conservar
la silueta actual para `default`. Diseñar bustos coherentes con cabeza, cabello
y ropa; las dos variantes médicas añaden bata y estetoscopio, reconocibles en
el tamaño del header. No utilizar emojis que dependan del sistema ni recursos
remotos. Los SVG no contienen scripts, referencias externas o datos personales.

En [ProfilePage.tsx](../../../src/frontend/src/features/profile/ProfilePage.tsx),
añadir la tarjeta «Avatar» con elección confirmada y acción de cambiarla hacia
`/perfil/editar/avatar`. En ese editor, presentar vista previa ampliada y
`fieldset` con radios nativos para las cuatro variantes y
«Usar icono predeterminado». Añadir ayuda sobre elección visual, guardar y
cancelar. Tratar el avatar por separado de la presentación de antecedentes
declarados y fechas clínicas. No mostrarlo entre los pasos del cuestionario.

En [DashboardPage.tsx](../../../src/frontend/src/features/dashboard/DashboardPage.tsx),
sustituir `ProfileIcon` por el dibujo confirmado del snapshot vigente que ya
provee `useProfile`. No crear otra lectura de avatar ni actualizar el header
con el borrador del selector. Durante carga o error puede mantenerse el dibujo
neutro como presentación del acceso, sin afirmar que sea la elección guardada;
el estado de lectura existente sigue visible. Tras regresar al inicio se
reconsulta el perfil con el recorrido existente. No se promete actualización
en vivo entre pestañas: un guardado concurrente se detecta por revisión.

Conservar enlace, nombre accesible «Mi perfil», descripción de cuenta, bloqueos
y resto del header. SVG decorativos con `aria-hidden`; selección y etiquetas
pertenecen a los controles. Adaptar tamaños y cuadrícula en `profile.css`, con
ajustes puntuales de `dashboard.css` si hacen falta, usando estilos existentes.

### 5. Verificar y documentar el recorrido completo

- Backend con pytest y PostgreSQL aislado: catálogo, contratos estrictos,
  sesión/CSRF, aislamiento entre cuentas, lectura sin escrituras, guardado,
  restablecimiento, repetición compatible/incompatible y conflicto de versiones.
  Probar migración desde el estado anterior con cuentas con/sin perfil,
  conservando revisiones, profesión, salud y avance. Verificar que proyecciones
  ajenas y permisos no incorporan la preferencia. Comprobar guardados de avatar
  y otra sección con sus propias versiones, sin conflictos cruzados.
- Frontend con Vitest/Testing Library: elección y vista previa, guardado y
  cancelación, retorno al header, neutro inicial/restablecido, fallos de lectura
  y guardado, respuesta perdida con/sin confirmación, fallo de reconciliación,
  conflicto entre vistas, CSRF y respuestas tardías tras cambiar cuenta o salir.
  Cubrir teclado, etiquetas, cambios pendientes y cuestionario sin nuevo paso.
  Rechazar avatar ausente/inválido tanto en lectura como en snapshots de
  comandos existentes, incluido el ofrecimiento del cuestionario.
- Ensayo con cuentas ficticias y recursos aislados: recorrer cuatro variantes,
  recarga, logout/login, segunda sesión del mismo titular, cambio a otra cuenta
  y conflicto entre dos pestañas. Verificar persistencia al recrear el entorno
  aislado sin borrar sus volúmenes. No usar datos o bases personales.
- Inspección visual en desarrollo y preview a 360 y 1280 px: dibujos pequeños
  reconocibles, selector, foco, bloqueos y navegación de búsqueda/menú/logout
  sin desbordamiento. Registrar capturas y resultados en evidencia de FEAT-020.
- Ejecutar los controles existentes de README: Ruff, comprobación Django,
  migraciones sin cambios pendientes y pytest en PostgreSQL aislado; lint,
  formato, tipos, Vitest y build del frontend. Registrar comandos reales,
  fallos, correcciones y límites; no dar por ejecutadas estas comprobaciones
  al preparar el plan.
- Actualizar funcionamiento de Perfiles y Dashboard, guía de navegación,
  roadmap, índices y changelog. Tras controles, revisión independiente de
  código y tratamiento de hallazgos antes de la revisión final del usuario.

## 3. Cobertura de criterios

| Criterios de la spec | Etapas y evidencia prevista |
|---|---|
| CA-01 | 3–5: selector, vista previa, guardar/cancelar y restablecimiento. |
| CA-02 | 1–5: neutro inicial, snapshot confirmado y persistencia entre sesiones. |
| CA-03 | 1, 2, 4 y 5: preferencia separada, ayuda visual y permisos conservados. |
| CA-04 | 1, 2 y 5: validación, autorización, CSRF y consultas sin efectos. |
| CA-05 | 1, 3 y 5: revisión, idempotencia, decisiones y reconciliación. |
| CA-06 | 3–5: aislamiento de estado por cuenta/sesión y respuestas obsoletas. |
| CA-07 | 4 y 5: semántica, teclado y evidencia visual de ambos anchos. |

## 4. Fuentes técnicas y siguiente etapa

Base inspeccionada: modelos, servicios, serializers y vistas de Perfiles;
`api.ts`, `useProfile.ts`, `ProfilePage.tsx`, `DashboardPage.tsx` y `App.tsx`;
manifiestos, constitución y comandos documentados en README.
Documentación oficial consultada el 2026-11-17:
[restricciones de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/constraints/#checkconstraint),
[bloqueos del ORM](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
y [campos de elección DRF](https://www.django-rest-framework.org/api-guide/fields/#choicefield).

En la preparación inicial no se identificó una decisión de alcance adicional
necesaria para preparar las tareas una vez aprobado el plan. Los detalles locales
se resolverán dentro del enfoque descrito. En esa etapa `tasks.md` aún no existía:
la revisión preliminar no sustituye la revisión independiente del SDD completo
ni aprueba la implementación. No se ejecutaron pruebas de aplicación por este
cambio documental.

## 5. Revisión técnica preliminar — 2026-11-17

Delegada al agente configurado `technical-reviewer`, seleccionado mediante su
tipo, en un contexto nuevo y con encargo de inspección sin modificaciones.
Examinó spec y plan completos, constitución, guía de revisión, contratos,
servicios, migración de profesión, coordinador, pantallas, rutas, fixtures y
pruebas relacionadas. La falta de tareas corresponde a la etapa autorizada.

Informe: sin hallazgos confirmados, bloqueos técnicos ni decisiones necesarias
pendientes. Consideró viable reutilizar revisiones por sección, transacciones,
contrato privado, recuperación y snapshot del header, sin alterar el cuestionario
o proyecciones ajenas. Como precisiones opcionales sugirió comprobar versiones
independientes entre avatar y otras secciones y rechazar bloques inválidos en
todos los snapshots; incorporadas a la verificación de la etapa 5, sin ampliar
alcance ni crear tareas.

No ejecutó pruebas, builds o migraciones. El sandbox es heredado y permite
escritura; la revisión de inspección no constituye aislamiento técnico propio.
Las comprobaciones documentales del principal pasaron: `git diff --check`,
UTF-8/LF/salto final y enlaces locales sin roturas. Sin pruebas de aplicación,
cambios de código o migraciones ejecutadas. El informe no aprueba el plan ni
sustituye la futura revisión del SDD completo; en esa entrega la aprobación
humana del plan seguía pendiente.

## 6. Aprobación del plan y autorización de tareas — 2026-11-17

El usuario responde «apruebo» a la pregunta «¿Apruebas el plan para preparar
las tareas?», después de recibir el enlace al documento, su resumen y resultado
de la revisión preliminar. Se registra aprobación completa de este plan y
autorización exclusiva para preparar [tasks.md](tasks.md) desde spec y plan
aprobados. No se aprueban por inferencia el desglose posterior ni la
implementación.

## 7. Revisión técnica del SDD completo — 2026-11-17

Delegada una revisión nueva al agente configurado `technical-reviewer`,
seleccionado por su tipo y con encargo exclusivo de inspección. Examinó los
tres documentos completos, constitución, guía de revisión y código/contratos
relacionados de Perfiles, coordinador, pantallas, rutas y pruebas existentes
de profesión, migración, recuperación, conflictos y sesión.

Informe: sin hallazgos confirmados, bloqueos técnicos, decisiones necesarias
pendientes o mejoras opcionales necesarias. Confirmó fidelidad del desglose,
dependencias ordenadas, resultados verificables y cobertura de CA-01–CA-07.
Consideró viable reutilizar secciones/revisiones, API privada, recuperación y
snapshot del dashboard; las tareas contemplan migración conservadora, contratos
estrictos, aislamiento, concurrencia y accesibilidad. La reconocibilidad real
de los dibujos sigue reservada a T13, cuando existan SVG y evidencia visual.

No hubo hallazgos que corregir ni nueva decisión de alcance. El revisor no
modificó archivos ni ejecutó pruebas, builds o migraciones. Su sandbox heredado
permite escritura; las operaciones de inspección no acreditan aislamiento
técnico propio. Comprobaciones documentales ejecutadas por el principal:
`git diff --check`, siete documentos UTF-8/LF con salto final, 327 enlaces
locales correctos, dieciséis tareas consecutivas y pendientes, dependencias
anteriores y matriz de los siete criterios. Sin nuevas suites de aplicación.

La revisión no aprueba tareas, implementación o cierre. Las 16 tareas siguen
pendientes de aprobación humana y ejecución.
