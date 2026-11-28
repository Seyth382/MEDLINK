# FEAT-023 — Plan técnico de medicamentos y otros tratamientos por separado

Estado del documento: Plan técnico aprobado.
Fecha de preparación: 2026-11-28.
Aprobación del plan: Usuario, 2026-11-28. Véase sección 6.
Base: [especificación aprobada](spec.md#6-aprobación-de-la-especificación--2026-11-28).

## 1. Persistencia y datos anteriores

Reutilizar las secciones `medications` y `therapies` de `apps.health`. Sus
estados, listas ordenadas y UUID de las entradas ya se guardan por separado.
`apps.profiles` tendrá una revisión por cada categoría con `StepRevision`, como
en los demás pasos. Añadir después de `profiles.0005` una migración de esquema
transaccional que amplíe los valores de las restricciones `profile_valid_step`
y `profile_valid_last_step`. Incluir las dos claves nuevas y conservar
`treatments` como valor histórico admitido para ambos campos. Las tablas y
filas de datos existentes se conservan en su lugar. Tras los primeros guardados
separados, recuperar el servicio mediante una corrección que conserve el esquema
ampliado y el control del contrato. Así se admiten las claves nuevas escritas y
el guardado conjunto sigue bloqueado.

En la lectura del perfil y en la proyección visible, resolver la procedencia y
fecha de cada categoría desde su revisión propia. Si todavía no existe, usar
la procedencia y fecha de la revisión conjunta `treatments`, si existe. Una
categoría sin revisión propia empieza en versión `0` con `operation_id` nulo.
Así, la fecha histórica se conserva como metadato y un guardado antiguo de
las dos categorías nunca se atribuye a una operación individual. La primera
escritura individual crea su revisión bajo el bloqueo de la cuenta. La otra
categoría sigue leyendo la fecha histórica hasta tener revisión propia.

Conservar el marcador `treatments` de cuestionarios anteriores. Centralizar
su traducción al reanudar: equivale a haber pasado los dos pasos nuevos y el
destino siguiente es `blood`. El progreso se resuelve por identificador del
paso. Las cuentas sin último paso comienzan en el primero y las completadas
usan la revisión, conforme a las reglas de la especificación.

## 2. Escrituras privadas y concurrencia

- En la respuesta de perfil, exponer `steps.medications` y `steps.therapies`
  con el mismo formato de versión, operación y datos que alergias. Mantener
  `treatments` como marcador histórico de reanudación en `journey`.
- Usar `POST /api/profile/steps/<step>/` con `SectionSerializer` para guardar
  cualquiera de los pasos nuevos desde el cuestionario. Reutilizar el mismo
  sobre de versión, operación y datos en `POST /api/profile/sections/<section>/`
  para los dos editores de Mi perfil. El primer recorrido actualiza el avance
  y el segundo actualiza solo la categoría y su revisión. Ambos usan el servicio
  existente de guardado de secciones y derivan el titular de la sesión.
- En la transacción de guardado, conservar el orden de bloqueo por cuenta y
  revisión y comprobar la versión de la categoría elegida. Conservar la
  idempotencia por operación. Para las dos categorías nuevas, la huella incluye
  el propósito de la escritura, de modo que repetir un comando del editor
  por el endpoint del cuestionario se detecte como conflicto. `useProfile`
  confirma una respuesta incierta leyendo la versión y la operación de esa
  categoría antes de habilitar otro intento.
- Mantener sesión, CSRF y respuestas privadas sin caché. El cliente envía
  `X-Medlink-Profile-Contract: 2` en `readProfile` y `writeProfile`. Validar la
  cabecera después de autenticar y antes de la lectura o escritura de las
  vistas que devuelven el perfil privado completo: GET de perfil y POST de
  ofrecimiento, pasos, editores, profesión, avatar y avance. Una cabecera
  ausente o con valor distinto de `2` recibe HTTP 409 con código
  `profile_refresh_required` y mensaje para recargar. Un POST al guardado conjunto `steps/treatments/`
  devuelve ese error incluso si declara la versión nueva. El código permite
  a las pestañas anteriores mostrar el mensaje sin entrar en la recuperación
  reservada para `version_conflict`. La actualización integrada habilita el
  frontend nuevo cuando el backend ya aplica esta comprobación.
- La vista previa y el perfil visible reutilizan el mismo filtro actual por
  preferencias `medications` y `therapies`, con sus revisiones respectivas.
  La lectura y escritura de preferencias conservan sus claves y sus datos.

## 3. Integración de interfaz

Actualizar `api.ts` y `useProfile` para modelar los dos pasos, validar la
respuesta y dirigir cada escritura a su recorrido. Mantener una sola secuencia
de pasos para navegación, progreso y reanudación. Reutilizar el formulario de
listas para cada pregunta y el componente de lectura para cada fila en Mi
perfil y en la revisión. Conservar el manejo de cambios locales, foco y sesión.

Usar `/perfil/editar/medications` y `/perfil/editar/therapies`. El enlace
anterior `/perfil/editar/treatments` vuelve a Mi perfil, con las dos filas
disponibles. Usar las etiquetas «Medicamentos» y «Otros tratamientos» en Inicio,
perfil, visibilidad, vista previa y perfil visible. Mostrar Otros tratamientos
en el Resumen de salud con su icono de terapias. La cuadrícula superior tiene
cuatro tarjetas en escritorio y se adapta al ancho. La tarjeta de Medicamentos
abre su editor y usa el estilo de foco y cursor existente. Leer listas y recuento
del mismo perfil usado por Inicio. [Ajuste aprobado de Inicio](spec.md#7-ajuste-de-inicio--2026-11-28).

## 4. Verificación prevista

| Criterios | Evidencia prevista |
| --- | --- |
| CA-01 y CA-02 | Guardado, salto, reanudación y edición separada en las pruebas del cuestionario y Mi perfil. Guardar desde el editor conserva el avance del cuestionario. El segundo campo, su versión y sus metadatos coinciden con lo leído antes de la escritura. |
| CA-03 | Acceso a Medicamentos desde Inicio y vuelta al perfil. Otros tratamientos aparece solo en el Resumen de salud de Inicio. Recorrido en Chromium con datos ficticios a 360 y 1280 px, teclado, toque y ausencia de desbordamiento. |
| CA-04 | Migración en PostgreSQL aislado con perfiles ficticios del esquema anterior, incluidos un perfil a mitad del recorrido y otro completado. Comprobar UUID, orden, estados, fechas, preferencias, primer guardado separado y enlace anterior. Simular una pestaña previa que envía el formulario combinado y un paso conservado. Ambos reciben la indicación de recargar y las respuestas, revisiones y el avance se conservan. |
| CA-05 | Dos cuentas ficticias, sesión y CSRF. Vista previa y perfil visible con una sola categoría habilitada en cada combinación. Verificar que cada editor carga únicamente los datos de la cuenta activa. |
| CA-06 | Pruebas transaccionales con conexiones separadas: ambas categorías guardan desde la versión leída, dos escrituras de una categoría entran en conflicto y una repetición idempotente conserva datos y progreso. |

Ejecutar Check de Django, Ruff, verificación de migraciones y regresiones
de perfiles y visibilidad en PostgreSQL aislado. Ejecutar controles de formato,
lint, tipos, Vitest y build del frontend aprobados en el
[README](../../../README.md#comprobaciones-y-distribución). Registrar evidencia
y actualizar la documentación de perfil, visibilidad e Inicio al implementar.

## 5. Referencias técnicas

- [Modelo de perfil y revisiones](../../../src/backend/apps/profiles/models.py),
  [servicio de perfiles](../../../src/backend/apps/profiles/services.py) y
  [servicio de datos de salud](../../../src/backend/apps/health/services.py).
- [Contrato frontend](../../../src/frontend/src/features/profile/api.ts) y
  [coordinador de formularios](../../../src/frontend/src/features/profile/useProfile.ts).
- Django 5.2 documenta las operaciones que modifican las restricciones
  efectivas de la base y la duración de los bloqueos en una transacción.
  [Operaciones de migración](https://docs.djangoproject.com/en/5.2/ref/migration-operations/#addconstraint) ·
  [Bloqueos con `select_for_update`](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update).

## 6. Aprobación del plan — 2026-11-28

El usuario respondió «continua» tras recibir el plan técnico y la indicación
de que aprobarlo habilitaba preparar el desglose. Se registra la aprobación del
plan y el avance a la preparación de las [tareas](tasks.md). La aprobación
posterior consta en el [registro de tareas](tasks.md#5-aprobación-de-tareas-e-implementación--2026-11-28).

## 7. Revisión independiente del diseño SDD — 2026-11-28

`technical-reviewer` revisó la especificación, el plan y las 17 tareas con
base en `36703f1` y los cambios previos de FEAT-022 presentes en el directorio
de trabajo. Contrastó el diseño con los contratos vigentes de perfil, salud,
visibilidad e Inicio y comprobó la trazabilidad de los seis criterios.

**R-01 · Media.** Una pestaña abierta antes de la actualización podía guardar
un paso vigente, como Grupo sanguíneo, y recibir un perfil que su validador
anterior rechazaba. También podía fallar la consulta de reconciliación aunque
la escritura se hubiese guardado. El revisor señaló que indicar la recarga
solo en el guardado conjunto dejaba ese caso sin resolver.

Se precisó la transición en las secciones 2 y 4 y en T04, T05, T08 y T12.
Las peticiones de perfil completo con contrato incompatible reciben antes de
escribir un error propio que indica recargar. Las pruebas previstas cubren
un formulario conjunto anterior y un paso que sigue vigente, verificando que
ninguno produce cambios con el contrato previo. El seguimiento confirmó R-01
resuelta y sin hallazgos nuevos. La recuperación tras guardados nuevos conserva
el esquema ampliado y el control del contrato, como precisa la sección 1.

La revisión fue de lectura. La preparación de esta etapa verificó los enlaces,
la secuencia de dependencias y la cobertura documental de los criterios.
