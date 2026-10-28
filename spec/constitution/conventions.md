# MEDLINK — Convenciones de desarrollo

Estado: Aprobado como convenciones de desarrollo.
Fecha de preparación: 2026-10-22.
Última revisión técnica: 2026-10-22.
Aprobación del documento completo: Usuario, 2026-10-22.
Ajuste del flujo de ramas aprobado por el usuario: 2026-10-28 (sección 10).

## 1. Propósito

Establecer convenciones para escribir, revisar y verificar código consistente.
Complementan las reglas de [`AGENTS.md`](../../AGENTS.md), la
[`arquitectura aprobada`](architecture.md) y el [`stack aprobado`](tech-stack.md).
El funcionamiento del producto permanece en [`mission.md`](mission.md).

Este documento no inicializa herramientas ni determina contratos o reglas de
negocio de features futuras.

## 2. Idioma y nombres

- Código, identificadores, nombres de archivos y rutas de API en inglés.
- Interfaz, documentación del proyecto y mensajes al usuario en español.
- Usar nombres del dominio consistentes; mantener un mismo término para la
  misma responsabilidad y explicar las distinciones relevantes en la feature.
- Los comentarios explican motivos, restricciones o decisiones que no sean
  evidentes en el código; evitar repetir literalmente la operación.

| Elemento | Convención | Ejemplo |
|---|---|---|
| Variables y funciones TypeScript | `camelCase` | `documentId`, `acceptReport` |
| Componentes, tipos y clases | `PascalCase` | `HealthSummaryCard`, `ReportProposal` |
| Archivo de componente React | `PascalCase.tsx` | `HealthSummaryCard.tsx` |
| Hook React | Prefijo `use`, archivo `.ts` | `useSharedDocuments.ts` |
| Archivo de utilidad frontend | Nombre descriptivo en `camelCase`, `.ts` | `formatEventDate.ts` |
| Variables, funciones y módulos Python | `snake_case` | `accept_report`, `permissions.py` |
| Clases y modelos Django | `PascalCase` | `MedicalDocument`, `ReportProposal` |
| Constantes | `UPPER_SNAKE_CASE` | `MAX_UPLOAD_BYTES` |

Son ejemplos de nombres, no componentes o modelos que deban crearse ahora.
`UPPER_SNAKE_CASE` corresponde a constantes semánticas; declarar una variable
con `const` en TypeScript no exige ese formato. Los campos de transporte
respetan los nombres del contrato de API conforme a la sección 6.

## 3. Organización y responsabilidades

Mantener frontend en `src/frontend/` y backend en `src/backend/`, con la
organización modular de arquitectura. Crear únicamente las carpetas necesarias.

En frontend, el código específico permanece en su feature. Mover a `shared/`
solo elementos con reutilización real. Usar el alias `@/` para la raíz
`src/` del frontend, a configurar y verificar durante su inicialización;
permitir imports relativos cortos dentro de una misma feature.

`shared/` no depende de `features/` ni de `app/`. Las dependencias entre features
deben ser explícitas y usar las funciones, componentes o tipos que la feature
exponga para ese propósito, evitando acoplarse a sus detalles internos.
Esto no exige archivos de reexportación ni interfaces adicionales.

En backend, views y serializers delimitan la API; los servicios coordinan casos
de uso, y las consultas ORM aplican filtros de acceso. Usar módulos como
`services.py`, `selectors.py` o `permissions.py` cuando haya responsabilidad
suficiente, sin exigir archivos vacíos o clases de servicio para cada operación.

Los serializers validan la forma, los tipos y las reglas de entrada del contrato
de API. Los casos de uso garantizan la autorización y las reglas de negocio
independientemente del punto de entrada. Los modelos y las restricciones de
base de datos refuerzan la integridad persistente. Ubicar cada regla en su
responsabilidad correspondiente y reutilizarla, evitando duplicar su implementación.
Los cambios que involucren otros módulos se coordinan mediante los casos de
uso que estos exponen, respetando la responsabilidad de cada módulo.

Evitar dependencias circulares, consultas a PostgreSQL desde la interfaz,
señales que oculten flujos críticos y refactors ajenos a la tarea. Dividir código
por responsabilidad, sin límites arbitrarios de líneas ni abstracciones para
eliminar duplicaciones pequeñas.

## 4. TypeScript y React

- Mantener TypeScript estricto. Definir tipos claros en contratos de API y límites
  de componentes; no resolver errores mediante `any`, casts o supresiones injustificadas.
- Tratar los datos externos como valores que deben validarse o interpretarse,
  sin asumir que un tipo TypeScript comprueba su contenido en ejecución.
- Separar presentación y acceso a API dentro de cada feature cuando lo justifique
  la complejidad. El servidor mantiene la autoridad sobre permisos y datos guardados.
- Respetar las reglas oficiales de React sobre Hooks, pureza del renderizado e
  inmutabilidad. Usar efectos para sincronizar con sistemas externos y evitar
  estado redundante que pueda derivarse durante el renderizado.
- Distinguir carga, éxito, vacío y error. Confirmar un guardado o una aceptación
  solo con respuesta satisfactoria del servidor; una respuesta incierta requiere
  recuperación del estado según el contrato de la feature.
- Asociar el estado de cada consulta al recurso solicitado. Al cambiar de recurso,
  impedir que respuestas anteriores actualicen su estado o que datos previos se
  presenten como pertenecientes a la selección actual. Cancelar o ignorar respuestas
  obsoletas según corresponda.
- Usar controles semánticos, etiquetas, navegación con teclado y mensajes claros.
  La información importante no depende únicamente de colores.
- Usar Tailwind según el stack; evitar librerías de componentes o estado no
  aprobadas y componentes compartidos especulativos.

## 5. Python, Django y persistencia

- Seguir las convenciones habituales de Python y el formato configurado en Ruff.
  Añadir type hints en servicios, interfaces y funciones donde aclaren el contrato.
- Definir nombres y relaciones de modelos en inglés; dejar los nombres físicos
  de tablas a Django salvo necesidad documentada.
- No asumir que `save()` ejecuta automáticamente `full_clean()` o las reglas de
  negocio. Definir la validación necesaria en su responsabilidad correspondiente,
  sin exigir una llamada indiscriminada a `full_clean()` en cada guardado.
- Versionar migraciones y revisar sus operaciones. No modificar el esquema a mano
  para omitirlas ni regenerar migraciones ya compartidas sin coordinación.
- Mantener los cambios relacionados en transacciones cuando corresponda. Archivos,
  base de datos y llamadas externas requieren el manejo de fallos acordado en arquitectura.
- Capturar los errores de base de datos alrededor del bloque `atomic` afectado,
  permitiendo su rollback antes de recuperar o continuar. No seguir consultando
  dentro de una transacción rota ni ocultar el error dentro de ese bloque.
- Obtener titularidad, autoría y actor de aceptación del contexto autorizado;
  no confiar en identificadores o estados enviados por el cliente para conceder permisos.
- No sobrescribir originales, datos confirmados o informes aceptados sin la regla
  y trazabilidad definidas en la feature.

## 6. Contratos de API, tipos y fechas

- Agrupar endpoints bajo `/api/`, en inglés, con nombres de recursos consistentes.
  Usar recursos en plural cuando corresponda y acciones explícitas para comandos
  como aceptar o revocar. Cada feature documenta sus rutas; los ejemplos no son API existente.
- Usar `snake_case` en los campos JSON como convención del proyecto; DRF no convierte
  automáticamente los nombres a ese formato. Los tipos de transporte TypeScript
  deben reflejar el contrato real. Si una feature convierte a `camelCase` para su
  estado interno, hacerlo de forma explícita en su límite de API.
- Serializar fechas sin hora como `YYYY-MM-DD`. Para instantes técnicos, usar
  ISO 8601 con zona horaria y normalizar su almacenamiento a UTC.
  No convertir una fecha de evento sin hora como si fuera un instante UTC.
- Mantener separados dato ausente, valor negativo, cero y cadena vacía conforme
  al contrato. No inventar fechas o datos médicos para completar campos.
- Especificar por feature los campos editables, validaciones, respuestas, errores
  y reintentos. No devolver automáticamente todos los campos de un modelo.
- Comprobar el estado HTTP de las respuestas de `fetch` y procesar su contenido
  según el contrato, contemplando respuestas vacías y archivos. Distinguir errores
  HTTP, de transporte y de interpretación; una promesa resuelta no acredita éxito HTTP.
- No reintentar escrituras automáticamente sin una garantía definida por el
  contrato que evite duplicar sus efectos. Ante un resultado incierto, recuperar
  el estado de la operación conforme a ese contrato.
- Mantener compatibilidad con consumidores existentes; documentar y revisar los
  cambios incompatibles antes de aplicarlos.

## 7. Errores, visibilidad y datos de prueba

- Reutilizar las políticas de permiso y verificar cada operación en el backend,
  incluidas listas, búsquedas, creación y entrega de archivos.
- Distinguir errores esperados de validación, permisos o estado de los fallos
  inesperados. Capturar excepciones donde exista una respuesta o recuperación
  definida; las capturas generales deben justificarse y no ocultar el fallo ni
  convertirlo en éxito. Traducir los errores esperados al contrato de API en su
  límite correspondiente, aprovechando los mecanismos de DRF.
- Los errores al usuario deben ser comprensibles y permitir actuar. Las trazas,
  consultas, rutas internas y detalles sensibles no se entregan como respuesta pública.
- Los logs técnicos pueden incluir códigos de error e identificadores de seguimiento
  mínimos. Evitar cuerpos de solicitudes, texto extraído, contenido clínico,
  nombres de archivos personales, cookies y secretos.
- Usar datos ficticios, bases y almacenamiento aislados en desarrollo y pruebas.
  No versionar originales privados, bases operacionales, dumps ni respaldos personales.
- Documentar variables en `.env.example` con valores ficticios. Las variables
  destinadas al navegador son visibles al cliente y no deben contener secretos.

## 8. Pruebas y evidencia

| Área | Ubicación y nombres previstos |
|---|---|
| Backend | Pruebas junto al módulo Django, en `tests/test_*.py`, con funciones descriptivas como `test_report_requires_owner_approval`. |
| Frontend | Archivos `ComponentName.test.tsx` o `utilityName.test.ts` junto al código correspondiente. |
| Recorridos completos | Carpeta dedicada cuando se incorpore Playwright; casos ficticios y entornos aislados. |

Los tests verifican comportamiento observable y reglas relevantes, especialmente
permisos, persistencia, recuperación, visibilidad y aceptación de informes.
Incluir errores y límites significativos; no reproducir la implementación ni
probar bibliotecas de terceros como si fueran lógica propia.

Las pruebas de autorización pueden utilizar una identidad forzada. Las pruebas
que acrediten autenticación y protección CSRF deben recorrer los mecanismos
reales correspondientes, con las comprobaciones activadas, incluido el inicio
de sesión. No presentar autenticación forzada o clientes con CSRF desactivado
como evidencia de esas protecciones.

En operaciones sensibles, comprobar tanto la respuesta como la ausencia de
cambios o entrega de datos no autorizados. Las garantías de persistencia,
restricciones y recuperación se verifican mediante integración con PostgreSQL
y almacenamiento aislado, según corresponda. Los mocks se reservan para las
responsabilidades que permitan comprobar adecuadamente y no sustituyen esa evidencia.

Al corregir un defecto reproducible, incorporar una prueba de regresión cuando
aporte una protección proporcionada al riesgo. Los casos concretos y las pruebas
de concurrencia se definen en la feature que implemente el comportamiento.

Relacionar los criterios de aceptación con pruebas o comprobaciones manuales
reproducibles en las tareas de la feature. No imponer un porcentaje de cobertura
sin una necesidad acordada. Para cambios solo documentales, revisar coherencia,
referencias y estados; no crear pruebas de aplicación artificiales.

Para declarar un cambio verificado, deben pasar los controles aplicables al
componente y comportamiento afectados: análisis estático, formato, comprobación
de tipos, build y pruebas relevantes, según corresponda. Registrar los chequeos
ejecutados, sus resultados y limitaciones; identificar los fallidos, no ejecutados
o no aplicables. Un caso no comprobado no se marca como verificado.

## 9. Formato, dependencias y entorno

Usar ESLint, Prettier y TypeScript en frontend, y Ruff en Python, conforme al
stack aprobado. La configuración versionada será la referencia de formato;
no duplicar reglas de formato entre herramientas ni reformatear código ajeno
sin relación con el cambio.

El build de Vite no sustituye la comprobación de tipos de TypeScript. Mantener
ambos controles diferenciados y registrar sus comandos cuando se configuren.

Usar pnpm y uv, versionar sus lockfiles y conservar las versiones fijadas para
el equipo y Docker Compose. Las nuevas dependencias deben tener una necesidad
concreta dentro del plan. Los comandos y requisitos se documentan en `README.md`
cuando estén configurados y comprobados; este documento no inventa scripts operativos.

Los archivos se guardarán como UTF-8, con finales de línea LF y salto final.
Excluir caches, entornos virtuales, builds, dependencias descargadas, secretos y
artefactos temporales del control de versiones. Conservar las migraciones y lockfiles.

## 10. Git y revisión de cambios

- Mantener `main` como rama principal y predeterminada del repositorio, con el
  trabajo integrado. Crear las ramas de trabajo a partir de `main` actualizada.
- Usar ramas `codex/FEAT-XXX-nombre` para features; un nombre descriptivo con el
  mismo prefijo puede servir para documentación o mantenimiento. Implementar
  los cambios en esas ramas.
- Tras implementar, ejecutar los controles pertinentes y completar las revisiones
  aplicables, integrar el trabajo en `main` mediante un pull request con la
  autorización correspondiente. Eliminar la rama de trabajo remota y local
  después de verificar la integración; no eliminar ramas con cambios pendientes
  de integrar. En GitHub, habilitar la eliminación automática de ramas tras
  integrar pull requests; la limpieza local se realiza por separado.
- Los commits deben ser pequeños, con una intención coherente, y seguir
  Conventional Commits, por ejemplo `feat: add report approval` o
  `docs: define development conventions`.
- Revisar el diff y conservar trabajo ajeno. No incluir datos sensibles ni
  archivos generados que no formen parte de la entrega.
- La revisión debe explicar el problema, el comportamiento resultante, evidencia
  de validación y limitaciones.

Las autorizaciones y restricciones de actuación del agente para commits,
publicación, integración y despliegue se rigen por [`AGENTS.md`](../../AGENTS.md).

## 11. Documentación y estado SDD

Cada fuente conserva su responsabilidad: misión para producto; stack para
tecnologías y versiones; arquitectura para límites técnicos; convenciones para
estilo y verificación; roadmap para orden y estado global de features.

El procedimiento SDD, sus autorizaciones y el cierre de features se rigen por
[`AGENTS.md`](../../AGENTS.md). Como convención documental, registrar revisión
y aprobaciones con fecha en su fuente. En `spec.md`, `plan.md` y `tasks.md`,
indicar la revisión documental sin duplicar el estado global de implementación
que corresponde al roadmap. Las tareas usan checkboxes y se completan con evidencia.

Los cambios relevantes se reflejan en `docs/changelog.md`; las decisiones que
afecten al trabajo posterior se explican en `docs/decisions/` cuando corresponda.
No es necesario generar actas por cada cambio menor.

### Documentación del funcionamiento implementado

`docs/` permite recuperar el contexto del proyecto y comprender cómo funciona
lo desarrollado. `docs/README.md` es el índice de lectura y enlaza las fuentes
de producto, arquitectura, planificación y funcionamiento implementado.

| Ubicación | Contenido |
|---|---|
| `docs/modules/` | Funcionamiento actual de los módulos desarrollados y sus relaciones. |
| `docs/development/` | Guías reproducibles de desarrollo, pruebas, configuración y diagnóstico que complementen el README del proyecto. |
| `docs/decisions/` | Contexto, decisión y consecuencias de elecciones técnicas relevantes. |
| `docs/sessions/` | Notas breves de continuidad cuando sean útiles: avances, verificaciones y pendientes. |
| `docs/changelog.md` | Cambios significativos del proyecto. |

Crear cada carpeta y documento cuando exista contenido real. En los documentos
de módulos, explicar según corresponda:

- Qué hace el módulo y cuáles son sus responsabilidades y límites.
- Cómo transcurre su flujo principal y cómo se relaciona con otros módulos.
- Qué partes del código, datos y contratos intervienen, con enlaces a las fuentes.
- Qué permisos, estados y errores son relevantes para entender su funcionamiento.
- Cómo se ha verificado y qué limitaciones conocidas tiene.

Actualizar la documentación afectada en el mismo cambio que modifique el
funcionamiento descrito y mantener su entrada en el índice. Enlazar las
especificaciones y evidencias correspondientes, evitando duplicar su contenido
o reproducir un catálogo de todas las clases y funciones. Los comentarios y
docstrings explican los contratos y motivos no evidentes cerca del código.

Las propuestas futuras permanecen en `spec/`; la documentación de módulos
describe lo implementado y distingue lo comprobado de lo pendiente. Las notas
de sesión son un apoyo de continuidad, no la fuente del funcionamiento vigente
ni un registro completo de conversaciones. El estado global y los pendientes
se mantienen en el roadmap y en las tareas de cada feature, respectivamente.

Un `TODO` debe explicar el pendiente y referenciar una tarea cuando exista.
El trabajo futuro real se registra en SDD; un comentario no sustituye una tarea
ni autoriza a ampliar alcance.

## 12. Revisión y evolución

El usuario autorizó incorporar los ajustes de la auditoría técnica el 2026-10-22.
Esta revisión precisa validaciones, dependencias, errores, consultas asíncronas
y evidencia de pruebas, y reduce duplicaciones de reglas operativas. El documento
completo fue aprobado por el usuario el 2026-10-22 como convenciones de desarrollo.
La aprobación mantiene las tecnologías y reglas de producto acordadas; la
implementación de features conserva su revisión SDD correspondiente.

El usuario confirmó el 2026-10-22 que la documentación técnica debe permitir
recuperar el contexto y conocer el funcionamiento de la aplicación registrando
lo desarrollado. Este propósito se concreta en la sección 11; no implica la
existencia de módulos implementados.

El usuario aprobó el 2026-10-28 utilizar `main` como rama principal, desarrollar
en ramas de trabajo y eliminarlas después de integrar sus cambios. Esta
aclaración se incorpora en la sección 10 y autoriza reorganizar las ramas de
la publicación inicial. No sustituye las aprobaciones SDD ni la revisión final
de FEAT-001.

Las configuraciones concretas se verificarán durante las features de inicialización.
Los controles de comportamiento se incorporarán en las features correspondientes,
sin anticipar funcionalidades de negocio ni dependencias ajenas al alcance
aprobado de cada inicialización.
Los ajustes locales de bajo impacto pueden resolverse dentro del alcance aprobado;
los cambios generales de convención deben documentarse y revisarse antes de
aplicarlos a todo el proyecto.
