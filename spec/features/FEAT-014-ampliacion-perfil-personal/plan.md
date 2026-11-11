# FEAT-014 — Plan técnico de ampliación del perfil personal

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-11.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-11.
Aprobación del plan completo: Usuario, 2026-11-11; sección 5.
Autorización actual: Implementación autorizada por el usuario el 2026-11-11.

## 1. Enfoque técnico

Extender `apps.profiles` y reorganizar `features/profile` para separar consulta,
edición y cuestionario. Mantener el modelo `Profile` y reutilizar `StepRevision`
para la profesión, según la
[decisión técnica confirmada](spec.md#12-decisión-técnica-confirmada-antes-del-plan--2026-11-11).
Las secciones editables y la secuencia del cuestionario tendrán conjuntos
distintos; la profesión pertenece únicamente al primero.

Conservar las versiones y herramientas fijadas en
[frontend](../../../src/frontend/package.json) y
[backend](../../../src/backend/pyproject.toml), PostgreSQL y Compose. Reutilizar
sesión, HTTP, estilos y recursos existentes; no se requieren dependencias o
servicios nuevos. La spec conserva campos, validaciones y comportamiento visible.

## 2. Hoja de ruta de implementación

### 1. Ampliar persistencia y API del módulo de perfiles

Añadir profesión a `Profile` y ampliar los valores admitidos en `StepRevision`
para versionarla como sección. Mantener separada y sin cambios la restricción
de `last_saved_step`, limitada al cuestionario. Preparar una migración de esquema
que conserve filas y revisiones existentes, con profesión inicialmente vacía;
no reescribir migraciones previas ni reconstruir datos de perfiles.

Añadir un servicio de guardado de profesión con el patrón existente: bloqueo
por cuenta, transacción, revisión de sección e identificador/digest de operación.
Confirmar valor y metadatos juntos sin modificar el avance. Reutilizar los
servicios actuales para las otras secciones y sus efectos sobre el cuestionario.

Extender el snapshot de `GET /api/profile/` con un bloque `profession`, paralelo
a `steps`, con el mismo patrón de datos y metadatos de revisión. Añadir
`POST /api/profile/profession/` con la envoltura de comando vigente; conservar los
contratos de los seis pasos, ofrecimiento y recorrido. Reutilizar serializers
estrictos, `PrivateProfileView`, conflicto 409 y respuestas `no-store`. La lectura
de una cuenta sin perfil sigue devolviendo ausencia sin crear filas.

### 2. Separar rutas y coordinación de estado en React

Mantener React Router declarativo y registrar las vistas protegidas en `App`:

| Ruta | Responsabilidad |
|---|---|
| `/perfil` | Vista general. |
| `/perfil/editar/:section` | Editor de una sección válida, incluida profesión. |
| `/perfil/configuracion` | Cuestionario existente y su revisión. |

Usar identificadores estáticos de sección, sin datos personales en URL, y
rechazar secciones desconocidas como página no encontrada. Ajustar el contenedor
de `App` para que estas rutas utilicen la composición visual del perfil.

Mantener `useProfile` junto a `useAccess` como coordinador persistente. Separar
el modo de vista derivado de la ruta del índice de reanudación del cuestionario.
Identificar borradores e intentos por sección y destino, en vez de deducirlos
siempre de `STEPS[index]`; adaptar el cliente tipado al nuevo bloque y comando.
Compartir `privateWrite`, comprobación de versión/operación y recuperación,
manteniendo el aislamiento por cuenta, ubicación y generación.

Limitar el ofrecimiento a `/inicio` y al acceso al cuestionario; conservar su
registro explícito y el control de reintentos existente. La concesión automática
desde inicio dirigirá a `/perfil/configuracion` sustituyendo historial, solo si
siguen vigentes cuenta y ubicación. La vista general y los editores harán
lecturas sin registrar ofrecimientos. Una consulta de recuperación no repetirá
escrituras ni ejecutará destinos de intentos obsoletos.

### 3. Componer las vistas y conectar el dashboard

Separar los formularios y la presentación de respuestas actuales de la navegación
secuencial, para reutilizarlos en cuestionario, vista general y editor. Dentro de
`features/profile`, componer las tres vistas y sus destinos de guardado/salida,
incluido el formulario de profesión; mantener un único estado de datos remotos.

Usar `shared/visual.css`, marca y tipografías disponibles, con estilos de perfil
y los controles semánticos existentes. Adaptar el contenedor del cuestionario y
el de los editores sin refactorizar las pantallas documentales o de historial.
Actualizar los enlaces habituales y de configuración del dashboard y las
lecturas al volver para reflejar guardados. Las proyecciones del resumen siguen
consumiendo los mismos datos del perfil.

### 4. Verificar la integración y documentar

Con pytest y PostgreSQL aislado, verificar migración desde perfiles con avance,
guardado/rollback de profesión, revisiones independientes, concurrencia y
reconciliación. Comparar respuestas, avance y ofrecimiento antes/después;
comprobar el nuevo comando con sesión y CSRF reales y dos cuentas.

Con Vitest/Testing Library, cubrir modos por URL, ediciones, reanudación,
ofrecimiento, navegación con cambios pendientes y respuestas tardías. Completar
recorridos con API real en desarrollo/preview: cuentas nuevas y existentes,
dos pestañas, persistencia tras recarga/reingreso, fallos y recuperación; revisar
teclado, textos largos y 360/1280 px. Ejecutar los controles vigentes del README
para frontend, backend y migraciones, con regresiones de acceso y dashboard.

Registrar evidencia y límites en las futuras tareas y actualizar los módulos
de perfil, dashboard y guía de navegación al implementar. El SDD completo debe
recibir revisión independiente antes de implementar; código y evidencia tendrán
otra revisión antes de la revisión final del usuario. Esta preparación documental
no ejecuta esos controles.

## 3. Fundamento y estado de preparación

La lectura del código se contrastó el 2026-11-11 con documentación oficial:

- Django 5.2: [migraciones](https://docs.djangoproject.com/en/5.2/topics/migrations/),
  [restricciones](https://docs.djangoproject.com/en/5.2/ref/models/constraints/)
  y [transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/).
- React Router 8.5.1: [rutas declarativas](https://reactrouter.com/start/declarative/routing),
  en el modo ya utilizado por el proyecto.

El documento fija responsabilidades, integración, secuencia y verificación.
Las reglas y CA-01–CA-12 permanecen en la spec; el desglose verificable corresponde
a tareas posteriores. No hay decisiones técnicas relevantes pendientes
identificadas para presentar este plan. La aprobación posterior del usuario y
la autorización para preparar tareas constan en sección 5; la revisión del SDD
completo requiere los tres documentos.

## 4. Revisión preliminar — 2026-11-11

`technical-reviewer` inspeccionó directamente spec aprobada, plan, constitución,
registros de estado y código/contratos/pruebas pertinentes frente a `a404a75`.
Resultado: **sin hallazgos demostrables, bloqueos técnicos ni decisiones humanas
indispensables pendientes**. Confirmó la viabilidad de separar secciones y pasos,
reutilizar revisiones y coordinar API/rutas/sesión. No encontró redundancia
sustancial con la spec ni desglose anticipado de tareas; no señaló correcciones
o mejoras necesarias.

El revisor no editó ni ejecutó pruebas, builds, servicios o migraciones. Permisos
heredados, sin sandbox independiente de solo lectura. Esta revisión es preliminar:
no aprueba el plan ni sustituye la del SDD completo cuando existan las tareas.

El principal comprobó seis Markdown UTF-8/LF sin espacios finales, enlaces y
anclas locales, conservación exacta de CA-01–CA-12 y únicamente spec y plan en
la feature; `git diff --check` correcto. No se ejecutaron controles de producto
por este cambio documental.

## 5. Aprobación y preparación de tareas — 2026-11-11

El usuario aprueba el plan completo y solicita exclusivamente [tasks.md](tasks.md)
desde spec y plan aprobados, sin decisiones nuevas ni código. El desglose queda
en borrador para revisión; su preparación no lo aprueba ni inicia implementación.

## 6. Revisión del diseño SDD completo — 2026-11-11

Se seleccionó el agente configurado `technical-reviewer` para una nueva revisión
del diseño completo: spec y plan aprobados y 44 tareas en borrador. Inspeccionó
directamente las tres fuentes, constitución, estados documentales y código,
contratos y pruebas pertinentes de perfiles, acceso, navegación y dashboard,
frente a `a404a75`.

Resultado: **sin hallazgos demostrables, bloqueos técnicos ni decisiones
indispensables pendientes**. Confirmó derivación exclusiva de las fuentes
aprobadas, separación de profesión y cuestionario, integridad, recuperación y
cobertura de los doce criterios. Comprobó por inspección documental las 44 tareas
pendientes con resultado observable y las 109 dependencias anteriores válidas,
todas confluyendo en T44. No señaló correcciones ni mejoras necesarias.

El revisor no editó ni ejecutó pruebas de aplicación, builds, instalaciones,
servicios o migraciones. Permisos heredados, sin sandbox independiente de solo
lectura. La conservación de los cuerpos aprobados y las comprobaciones de
enlaces/formato fueron verificadas por el principal; el revisor distinguió esa
evidencia de sus comprobaciones propias. La revisión no concede aprobación de
tareas ni autorización para implementar o cerrar la feature.

## 7. Ejecución autorizada — 2026-11-11

El usuario aprueba FEAT-014 y solicita marcarla e implementarla. Se registra la
aprobación del desglose y autorización para ejecutar este plan y sus tareas.
Se mantienen alcance, versiones y dependencias aprobados; resultados y revisión
de código quedan en [tasks.md](tasks.md). La revisión final corresponde al usuario.

## Cierre aprobado — 2026-11-11

El usuario solicita marcar la feature y crear los commits después de su entrega.
Revisión final y cierre de FEAT-014 aprobados; 44/44 tareas completadas, con
verificación y revisión independiente registradas en [tasks.md](tasks.md#15-revisión-final-y-cierre--2026-11-11).
Se autoriza crear commits locales; publicación e integración requieren su autorización.
