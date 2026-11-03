# FEAT-006 — Tareas del dashboard de inicio

Estado del documento: Aprobado; implementación verificada y revisión final humana aprobada.
Fecha de preparación: 2026-11-03.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados el 2026-11-03.
Autorización de implementación: Implementar y verificar desde spec y plan aprobados.
Aprobación de las tareas y autorización de implementación: Usuario, 2026-11-03.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Fuentes y uso

Desglose exclusivo de la especificación y el plan aprobados. No añade campos,
reglas, dependencias de software ni decisiones de arquitectura. Cada tarea tiene
resultado observable y dependencias anteriores. Las tareas están aprobadas;
marcarlas realizadas requiere evidencia de su ejecución.

El acceso detallado a Figma se obtuvo durante la implementación, según la
sección 12. T01 conserva su condición de prerrequisito y su ejecución acreditada;
las tareas se marcan realizadas conforme a su evidencia, sin inferir el cierre
humano de la feature.
Si aparece una decisión necesaria no resuelta, detener el trabajo afectado y
consultar al usuario, sin resolverla desde este documento.

El roadmap conserva el estado global; este documento mantiene el avance de las
tareas y su evidencia futura. CA remite a los doce criterios de la spec.

## 2. Referencia y recursos visuales

Fuentes: plan §2, etapa 1; spec §2 y CA-09.

- [x] **T01 — Obtener el contexto detallado del frame de Figma.**
  Resultado observable: contexto de alta fidelidad, captura y acceso a recursos
  del frame identificado en la spec disponibles como referencia. Si el acceso
  sigue limitado, queda registrado el impedimento sin acreditar la extracción.
  Dependencias: ninguna.

- [x] **T02 — Identificar fundamentos y recursos necesarios.**
  Resultado observable: tipografía, colores, espaciados, geometría e iconos
  identificados y contrastados con los recursos existentes, con procedencia
  y condiciones de uso registradas para los originales que se incorporarán.
  Dependencias: T01.

- [x] **T03 — Incorporar los recursos originales locales.**
  Resultado observable: imágenes, iconos y fuentes necesarias importables por
  Vite desde archivos locales; fuentes servidas localmente cuando corresponda
  y su licencia lo permita. Sin URLs temporales ni capturas usadas como pantalla.
  Dependencias: T02.

- [x] **T04 — Centralizar los valores visuales del dashboard.**
  Resultado observable: valores repetidos de la referencia expresados mediante
  variables CSS/Tailwind limitadas al dashboard, sin modificar el tema de las
  pantallas de acceso y perfil.
  Dependencias: T02, T03.

## 3. Layout y coordinación existente

Fuentes: plan §1 y §2, etapa 2; spec §5 y CA-01, CA-06, CA-08.

- [x] **T05 — Incorporar el módulo de presentación del dashboard.**
  Resultado observable: `features/dashboard/` contiene la página y límites
  tipados de presentación, sin otro cliente HTTP, persistencia ni biblioteca.
  Dependencias: T01.

- [x] **T06 — Separar el layout de inicio de las demás pantallas.**
  Resultado observable: `/inicio` admite el layout amplio; el resto conserva
  su contenedor actual. Hay un catálogo de rutas y los coordinadores permanecen
  montados fuera de los layouts al navegar entre inicio y perfil.
  Dependencias: T05.

- [x] **T07 — Conectar datos y acciones vigentes al dashboard.**
  Resultado observable: el adaptador consume el estado de `useAccess` y
  `useProfile`, sin otro ciclo de consultas. Solo expone datos asociados a la
  cuenta y ubicación actuales, respetando carga e invalidación existente.
  Dependencias: T06.

- [x] **T08 — Presentar carga, error y recuperación del perfil.**
  Resultado observable: carga e incertidumbre no se convierten en antecedentes
  vacíos o negativos. La lectura fallida ofrece recuperación explícita sin
  mostrar datos de otra cuenta ni aceptar respuestas antiguas.
  Dependencias: T07.

- [x] **T09 — Conservar la coordinación del ofrecimiento inicial.**
  Resultado observable: el dashboard utiliza el ofrecimiento y los reintentos
  explícitos existentes; no abre otro ciclo ni reenvía escrituras automáticamente.
  Omisión, finalización y ofrecimiento previo conservan sus efectos aprobados.
  Dependencias: T07, T08.

- [x] **T10 — Integrar el cierre de sesión y sus estados.**
  Resultado observable: la acción de cuenta utiliza el flujo de acceso actual,
  con bloqueo de operaciones vigentes, avisos, errores y retirada de datos privados.
  Dependencias: T07, T08.

## 4. Proyecciones y composición

Fuentes: plan §2, etapa 3; spec §§3–4 y CA-02–CA-05, CA-07.

- [x] **T11 — Derivar la identidad de presentación.**
  Resultado observable: función pura tipada obtiene el nombre guardado o saludo
  neutro; no usa el correo ni identidades del mockup como sustituto y no crea
  otra copia persistida del perfil.
  Dependencias: T07.

- [x] **T12 — Derivar las secciones del resumen.**
  Resultado observable: alergias, condiciones, medicamentos, otras terapias y
  grupo sanguíneo conservan estados y orden. Las listas muestran hasta tres
  entradas legibles y la cantidad adicional, sin inferencias clínicas.
  Dependencias: T07.

- [x] **T13 — Derivar el indicador de medicamentos.**
  Resultado observable: recuento de entradas declaradas con cero solo ante
  declaración negativa; desconocido y sin responder siguen distintos. No hay
  deduplicación ni cálculo de dosis, frecuencia o duración.
  Dependencias: T12.

- [x] **T14 — Derivar procedencia y actualización.**
  Resultado observable: los pasos muestran su origen declarado y actualización
  disponible mediante formateo de la plataforma, conservando los instantes
  recibidos sin presentarlos como fecha de diagnóstico ni añadir nacimiento/edad.
  Dependencias: T12.

- [x] **T15 — Derivar el recordatorio y el acceso al perfil.**
  Resultado observable: pendiente, en curso y omitido permiten completar o
  retomar; completado conserva edición sin imponer el recorrido de nuevo.
  Los valores se derivan del snapshot confirmado, sin estado paralelo.
  Dependencias: T07.

- [x] **T16 — Definir una navegación común para escritorio y móvil.**
  Resultado observable: una definición distingue destinos disponibles y
  elementos futuros; solo los primeros generan enlaces a las rutas existentes.
  Dependencias: T05.

- [x] **T17 — Componer cabecera y navegación de escritorio.**
  Resultado observable: cabecera, marca, saludo, acciones de cuenta y menú
  lateral presentan el estilo y los recursos originales. Búsqueda, ayuda y
  notificaciones futuras indican «Próximamente», sin interacción ficticia.
  Dependencias: T04, T10, T11, T16.

- [x] **T18 — Componer indicadores y paneles del dashboard.**
  Resultado observable: resumen, indicador de medicamentos y recordatorio
  consumen las proyecciones. Documentos, exámenes, consultas y actividad conservan
  las posiciones de referencia con «Próximamente», sin registros ni contadores
  ficticios, clientes adicionales o solicitudes a módulos inexistentes.
  Dependencias: T04, T12, T13, T14, T15.

- [x] **T19 — Conectar los accesos a consulta y edición del perfil.**
  Resultado observable: «Ver perfil completo» y acciones de completar/editar
  abren `/perfil` con el recorrido existente; navegación y cierre mantienen los
  bloqueos vigentes. No se añade edición clínica directa en las tarjetas.
  Dependencias: T09, T10, T15, T17, T18.

## 5. Adaptación y accesibilidad

Fuentes: plan §2, etapa 4; spec §6 y CA-09–CA-10.

- [x] **T20 — Adaptar la composición mediante Grid/Flex y Tailwind.**
  Resultado observable: una columna móvil evoluciona hasta la composición de
  escritorio, con puntos de cambio ajustados al contenido, anchos mínimos y
  alturas flexibles; sin posicionar toda la página por coordenadas del frame.
  Dependencias: T17, T18.

- [x] **T21 — Incorporar el panel lateral móvil modal.**
  Resultado observable: «Menú» abre un `dialog` nativo con la navegación de T16,
  nombre accesible, foco inicial, cierre visible y Escape, contención del foco
  y retorno al disparador disponible. React coordina apertura y cierre.
  Dependencias: T16, T20.

- [x] **T22 — Limpiar el panel al cambiar de contexto.**
  Resultado observable: navegar, invalidar sesión o pasar a escritorio cierra
  el panel y libera bloqueos de desplazamiento; el foco queda en un destino
  visible cuando el disparador desaparece. No se remonta ningún coordinador.
  Dependencias: T06, T21.

- [x] **T23 — Completar semántica, foco y lectura del contenido.**
  Resultado observable: títulos, regiones, enlaces, botones y estados tienen
  nombres y foco visibles; la navegación conserva semántica de enlaces. Textos
  largos, estados y acciones no dependen solo de iconos o color, y los elementos
  futuros comunican indisponibilidad sin enlaces activos.
  Dependencias: T19, T20, T21, T22.

## 6. Pruebas y controles

Fuentes: plan §2, etapa 5; spec CA-01–CA-11.

- [x] **T24 — Probar proyecciones y reglas de presentación.**
  Resultado observable: Vitest/Testing Library cubren identidad ausente,
  estados, listas de hasta tres y con excedentes, indicador, procedencia,
  actualización y recordatorio, con fixtures ficticios y límites del perfil.
  Dependencias: T11, T12, T13, T14, T15, T23.

- [x] **T25 — Probar la indisponibilidad de funciones futuras.**
  Resultado observable: pruebas comprueban etiquetas y semántica, ausencia
  de enlaces, cambios de ruta y solicitudes al interactuar con funciones
  pendientes, incluida la búsqueda que no admite entrada de texto.
  Dependencias: T16, T17, T18, T23.

- [x] **T26 — Probar navegación y ofrecimiento con App.**
  Resultado observable: router de memoria cubre entrada, inicio/perfil,
  omisión/finalización y ofrecimiento único sin reapertura o reenvío automático;
  se conservan las regresiones de acceso y perfil relacionadas.
  Dependencias: T09, T19, T23.

- [x] **T27 — Probar errores, respuestas tardías y aislamiento de la vista.**
  Resultado observable: pruebas de carga, fallo/reintento, vencimiento, cierre,
  cambio de cuenta y respuestas fuera de orden no muestran antecedentes ajenos
  ni convierten un fallo en ausencia de datos. El panel se limpia al invalidarse.
  Dependencias: T08, T10, T22, T23.

- [x] **T28 — Probar los límites del layout y del menú.**
  Resultado observable: pruebas DOM de apertura/cierre y nombres accesibles,
  conservación de las pantallas fuera del dashboard y permanencia de los
  coordinadores al navegar o abrir el panel. La modalidad real se reserva a T32.
  Dependencias: T06, T07, T21, T22, T23.

- [x] **T29 — Ejecutar controles y regresiones del frontend.**
  Resultado observable: lint, formato, tipos, pruebas y build de los comandos
  vigentes del README pasan; resultados y lockfile conservado registrados,
  incluidas las regresiones de acceso/perfil anteriores.
  Dependencias: T24, T25, T26, T27, T28.

- [x] **T30 — Ejecutar la regresión backend aislada.**
  Resultado observable: controles backend y regresiones vigentes del README
  comprobados en el entorno aislado, incluidos permisos sobre el perfil propio,
  sin cambios de contrato, endpoint, esquema o dependencias para el dashboard.
  Dependencias: T07, T09, T10.

## 7. Recorridos reales, evidencia y entrega

Fuentes: plan §2, etapa 5; spec CA-01, CA-06, CA-08–CA-12.

- [x] **T31 — Recorrer el dashboard integrado en desarrollo y preview.**
  Resultado observable: con cuentas ficticias se comprueban apertura directa,
  recarga, Atrás/Adelante, ofrecimiento, acceso al perfil, datos guardados,
  recordatorio, errores/recuperación y cierre en ambos modos. Se distingue lo
  observado en navegador de los casos controlados de las pruebas.
  Dependencias: T29, T30.

- [x] **T32 — Comprobar adaptación, teclado y modalidad en navegador real.**
  Resultado observable: capturas a 360 y 1280 px con contenido largo y listas
  máximas; sin desbordamiento horizontal. Comprobados apertura/cierre, Escape,
  recorrido y retorno del foco, navegación, cambio de ancho y limpieza del panel.
  La evidencia no se infiere de las simulaciones DOM de T28.
  Dependencias: T23, T31.

- [x] **T33 — Contrastar fidelidad y recursos con la referencia.**
  Resultado observable: comparación visual documentada de composición,
  tipografía, colores, iconos y geometría, con adaptaciones aprobadas de contenido.
  Archivos originales, posiciones y renderizado comprobados; sin sustituciones
  ni URLs temporales. Las discrepancias dentro del alcance se corrigen y verifican.
  Dependencias: T01, T03, T04, T20, T32.

- [x] **T34 — Repetir desde copia limpia en macOS.**
  Resultado observable: instalación fijada, controles, desarrollo y preview
  desde fuentes limpias y recursos ficticios aislados, con lockfiles conservados.
  Se registra el entorno y los recorridos repetidos sin acreditar Windows ni la
  matriz de navegadores/teléfonos diferida.
  Dependencias: T29, T30, T31, T32, T33.

- [x] **T35 — Documentar el dashboard y actualizar las referencias.**
  Resultado observable: `docs/modules/dashboard.md` explica el funcionamiento,
  integración, navegación y límites realmente comprobados. README, índice,
  roadmap y changelog reflejan el resultado sin anticipar aprobación final.
  Dependencias: T34.

- [x] **T36 — Consolidar la evidencia por criterio de aceptación.**
  Resultado observable: CA-01–CA-12 trazados a resultados, comandos, capturas
  y limitaciones; fallos, correcciones y verificaciones no ejecutadas quedan
  diferenciados. Las aprobaciones y revisiones se registran por separado.
  Dependencias: T35.

- [x] **T37 — Obtener revisión técnica independiente de implementación.**
  Resultado observable: informe de `technical-reviewer` sobre código, pruebas
  y evidencia, con hallazgos tratados dentro del alcance y nuevas comprobaciones
  y revisión de las correcciones afectadas. Sin bloqueos críticos/altos pendientes;
  decisiones importantes y aceptación de riesgos corresponden al usuario.
  Dependencias: T36.

- [x] **T38 — Entregar para revisión final del usuario.**
  Resultado observable: resultado, documentación, evidencia y límites entregados
  con revisión técnica registrada. La feature solo se cierra tras aprobación
  final humana; esta tarea no autoriza publicar, integrar ni desplegar.
  Dependencias: T37.

## 8. Cobertura de aceptación prevista

| Criterio | Tareas |
|---|---|
| CA-01 | T06–T10, T17–T19, T26, T28, T31, T34. |
| CA-02 | T11, T17, T24, T31. |
| CA-03 | T12, T14, T18–T19, T24, T31–T34. |
| CA-04 | T13, T18, T24, T31. |
| CA-05 | T15, T19, T24, T26, T31. |
| CA-06 | T09, T26, T31, T34. |
| CA-07 | T16–T18, T23, T25, T31, T33. |
| CA-08 | T07–T10, T22, T27, T30–T31, T34. |
| CA-09 | T01–T04, T17–T18, T20, T33–T34. |
| CA-10 | T20–T23, T28, T32–T34. |
| CA-11 | T24–T34, T36. |
| CA-12 | T35–T38. |

La matriz es planificación, no evidencia de cumplimiento. La documentación y
revisión técnica de diseño no sustituyen la ejecución ni el cierre humano.

## 9. Autorización de preparación — 2026-11-03

El usuario aprobó el plan completo y solicitó este desglose exclusivamente desde
spec y plan, con tareas pequeñas, ordenadas y verificables, sin decisiones nuevas
ni código. Se preparan 38 tareas pendientes y su cobertura de los doce criterios.
No se identificó una decisión adicional necesaria para redactarlas; el
prerrequisito de Figma sigue como T01, sin afirmar que esté resuelto.

## 10. Verificación y revisión de preparación — 2026-11-03

Revisión independiente del SDD completo sin hallazgos ni decisiones adicionales
necesarias; informe y límites en el
[plan, sección 7](plan.md#7-revisión-del-diseño-sdd-completo--2026-11-03).
No hubo correcciones necesarias. La revisión no aprueba estas tareas ni autoriza
implementación; T01–T38 permanecen pendientes para revisión humana.

El principal comprobó formato, enlaces, secuencia de tareas, resultados
observables, dependencias anteriores sin ciclos y cobertura de los doce criterios.
Todas las tareas confluyen en T38. No se ejecutaron pruebas de aplicación,
builds, migraciones, instalaciones ni servicios por este cambio documental.

## 11. Aprobación e intento de inicio — 2026-11-03

El usuario indicó «feat006 aprobada, marcala e implementala». Se registra la
aprobación de estas 38 tareas y la autorización para implementar y verificar
la feature. La revisión de diseño ya realizada no dejó hallazgos pendientes;
no se requiere una nueva aprobación para continuar dentro del alcance vigente.
La revisión final humana y el cierre permanecen pendientes.

### T01: impedimento confirmado

Se cargó la skill `figma-design-to-code` y se solicitó contexto detallado con
captura del archivo `ZtrY86i5XJSVOcBGZxWzWC`, frame `1:3`, mediante
`get_design_context`. El conector respondió que la cuenta no tiene acceso de
edición. Se comprobó la identidad con `whoami` y se intentó `get_screenshot`,
que devolvió el mismo rechazo. Identificadores de diagnóstico:

- Contexto: `efedde91-c09d-41b2-bc7e-d80e263ae5b1`.
- Captura: `03e337bf-2b77-4818-81ea-d9c78d080be5`.

Acción externa necesaria: conceder acceso de editor a la cuenta conectada en
ese archivo y volver a solicitar el contexto. El permiso lo exige el conector
para la lectura solicitada; no se autorizaron ni intentaron escrituras en Figma.
Se solicitó al usuario resolver el acceso. T01 permanece pendiente, con intento
real documentado; T02–T38 conservan sus dependencias y no se marcan ejecutadas.
No se implementó una aproximación de la pantalla.

### Estado del trabajo y comprobaciones

Se creó `codex/FEAT-006-dashboard-inicio` desde el mismo commit que `main`
(`a1336a5`), conservando todos los cambios documentales previos del workspace.
La creación de la rama requirió permiso del sandbox para escribir en `.git`.
Actualizados aprobación vigente, roadmap, README, índice y changelog.
Este avance es documental y de acceso: no se ejecutaron suites, builds,
instalaciones, migraciones ni servicios. El dashboard aún no está implementado.

Comprobación documental de este avance: siete documentos UTF-8/LF con salto
final y 110 enlaces locales a destinos existentes; 38 tareas conservadas como
pendientes y `git diff --check` sin incidencias. Comprobado también el espacio
final de líneas de los tres documentos nuevos, no cubiertos por ese diff.


## 12. Implementación y controles — 2026-11-03

### Acceso resuelto y alcance implementado

El usuario informó que el acceso de Figma ya estaba disponible. Nueva sesión
`45e6c226-c58e-46a5-be84-55041847ba20`: `get_design_context` del frame `1:3`
devolvió contexto de alta fidelidad, captura y recursos. El impedimento de la
sección 11 quedó resuelto. Se inspeccionaron los componentes del header y sus
vectores internos para conservar originales sin instalar otra biblioteca.

Implementados `features/dashboard/`, layout amplio de inicio, proyecciones puras,
secciones y estados declarados, edición mediante perfil y navegación adaptable
con diálogo modal. `useProfile` exige además que el snapshot corresponda a la
sesión confirmada vigente antes de exponer la vista. Sin endpoints, contratos,
esquema, dependencias ni lockfiles nuevos. La base de comparación de código es
`a1336a5`; se conservan los cambios documentales ajenos que ya estaban presentes.

Los 22 SVG y cinco archivos de fuentes originales tienen procedencia, slots y
condiciones de uso en el [inventario de recursos](../../../src/frontend/src/features/dashboard/assets/README.md).
El [funcionamiento](../../../docs/modules/dashboard.md) explica integración,
estados y límites. Las capturas solo contienen cuentas y antecedentes ficticios.

### Controles ejecutados

- Frontend, `docker compose run --rm frontend sh -c "pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build"`:
  todos pasan; **83 pruebas**, distribuidas en 34 de acceso/rutas, 29 de perfil,
  13 de proyecciones y siete de dashboard integrado. Se incluyen límites de
  listas, estados, errores, cambio de cuenta, respuestas tardías, limpieza del
  panel y ciclo de foco. Las pruebas DOM adaptan `showModal`/`close` ausentes en
  jsdom; no se presentan como evidencia de modalidad real.
- Backend, `docker compose --profile test run --rm tests sh -c "ruff check . && ruff format --check . && python manage.py check --database default && pytest -v"`:
  Ruff, formato, check y **114 pruebas** pasan, con PostgreSQL temporal aislado.
  Incluyen permisos, CSRF, titularidad, ausencia de mutaciones en consultas y
  concurrencia de perfiles. No hubo cambios backend.
- Copia limpia `/private/tmp/medlink-feat006-clean-oik5v6oh`, sin `.git`, `.env`,
  dependencias, caches ni builds del workspace; configuración ficticia nueva.
  Proyecto Compose `medlink-feat006-clean`, frontend 5186 y backend 8016,
  bases y volúmenes propios. Build de ambas imágenes, migraciones iniciales,
  `pnpm install --frozen-lockfile`, controles frontend (**83 pruebas**), controles
  backend (**114 pruebas**), `makemigrations --check --dry-run` (sin cambios),
  `migrate --check` y `uv sync --locked`: todos pasan. Se reutilizaron capas
  Docker de dependencias fijadas; no se afirma descarga completa sin caché.

Entorno: macOS, Docker Linux ARM64; Node 24.22.1, pnpm 12.15.0, Python 3.13.18,
Django 5.2.18, PostgreSQL 17.11, versiones de herramientas del proyecto.

### Fallos y correcciones durante la verificación

- La hoja CSS separada necesitó `@reference 'tailwindcss'` para usar `@apply`;
  corregido conforme a la documentación oficial. El primer intento de pruebas
  no llegó a ejecutar casos por ese error de transformación.
- Corregidos tipos de opciones/eventos y el adaptador del diálogo de las pruebas
  (jsdom no implementa esos métodos). Una edición intermedia produjo un error
  de sintaxis, corregido antes de la pasada completa satisfactoria.
- La limpieza de cinco SVG no utilizados coincidió con una ejecución de Prettier
  que ya los había enumerado: falló por archivos retirados. Se repitieron todos
  los controles después, sin incidencias; los recursos utilizados se conservan.
- Navegador: fondos SVG de indicadores ausentes con el estilo dinámico inicial;
  pasados a referencias CSS locales y verificados cargados en sus cuatro slots.
  La cabecera móvil encogía la búsqueda: se adaptó a dos columnas y fila completa.
- El recorrido nativo de Tab podía salir a la interfaz del navegador; añadido
  ciclo explícito entre controles del diálogo y comprobado con Tab/Mayús+Tab,
  Escape y foco de retorno. `showModal()` sigue proporcionando modalidad nativa.

### Navegador y recursos comprobados

Navegador integrado de macOS, 1280 × 1170 y 360 × 800. Comparación visual con la
captura de Figma: composición, colores, tipografías y geometría conservados con
adaptación del contenido real. Cabecera, sidebar, iconos y fondos originales
cargados; medidas efectivas de iconos corresponden a las originales, con el
redondeo fraccional del navegador. Textos completos y listas de 20 entradas de
200 caracteres: tres visibles por sección y 17 adicionales, sin desbordamiento;
`scrollWidth === innerWidth` en ambos anchos y ningún elemento visible fuera
del ancho. Nombre máximo de 80 caracteres comprobado.

Verificados en desarrollo: ingreso, ofrecimiento inicial, omisión, recordatorio,
recarga sin reapertura, reanudación voluntaria, finalización opcional sin respuestas,
edición y guardado del nombre reflejados tras recarga, perfil, Atrás/Adelante y
cierre. Menú real modal, foco inicial, ciclo de teclado, Escape, cierre visible,
retorno de foco y limpieza al navegar o ampliar a escritorio. Las regresiones
controladas cubren pérdida de sesión y respuestas obsoletas; no se simulan como
observaciones de reloj de vencimiento en navegador.

Copia limpia: inicio directo, ingreso, perfil, Atrás y recarga repetidos en
puerto 5186 con su base nueva. Preview del build en 4186 repitió inicio directo,
recarga, perfil, Atrás/Adelante, edición/guardado de nombre y su reflejo persistido,
cierre, ofrecimiento inicial, omisión, recordatorio sin reapertura, reanudación
voluntaria y finalización sin respuestas. Con cuenta máxima, repetidas medidas a
1280/360 px (`scrollWidth` igual al viewport), fuentes cargadas, imágenes cargadas
y teclado del menú modal (Mayús+Tab/Tab/Escape) en preview.

Para el fallo real se detuvo exclusivamente el backend de la copia limpia:
recargar preview retiró saludo y resumen privados y mostró incertidumbre con
«Comprobar de nuevo». Tras reanudar ese backend, el reintento explícito recuperó
los datos guardados. La captura de error acredita sesión/transporte, no un fallo
selectivo de `GET /api/profile/`; este último y las respuestas tardías/cambio de
cuenta se comprueban en las pruebas controladas. Se comprobó por SHA-256 que los
49 archivos de código/recursos del frontend y ambos lockfiles coinciden entre
workspace y copia limpia; la documentación añadida después no altera esa comparación.

Capturas disponibles en [evidencia](../../../docs/evidence/FEAT-006/):
`dashboard-desktop-1280.png`, `dashboard-mobile-360.png`,
`maximum-desktop-1280.png`, `maximum-mobile-360.png`, `mobile-menu-360.png` y
`omitted-mobile-360.png`, `preview-clean-1280.png`,
`preview-maximum-mobile-360.png`, `preview-session-error.png` y
`figma-reference-1280.png` (referencia original descargada, 1280 × 1170 px).
Las capturas máximas pueden exceder la altura del frame
por el contenido aprobado; no son pantallas de coordenadas fijas.

Windows y la matriz real de navegadores/teléfonos permanecen diferidos. No se
acreditan publicación, despliegue, restauración bfcache ni cierre humano por estas
pruebas. La revisión técnica de implementación se registra en la sección 13.

### Matriz de evidencia por criterio

| Criterio | Evidencia comprobada | Estado |
|---|---|---|
| CA-01 | Layout propio, rutas y coordinadores en App; regresiones App/perfil; inicio directo, perfil, recarga, Atrás/Adelante en desarrollo y preview. | Verificado técnicamente. |
| CA-02 | Pruebas de proyección e integración: nombre guardado/saludo neutro; edición persistida observada en ambos modos. | Verificado. |
| CA-03 | Cinco secciones, cuatro estados, tres entradas, excedentes, procedencia e instante original; pruebas y capturas normal/máxima. | Verificado. |
| CA-04 | Estados de medicamentos parametrizados: 20 entradas sin deduplicación, cero solo `none`, unknown/unanswered separados; indicador observado con 3 y 20. | Verificado. |
| CA-05 | Cuatro estados del recorrido parametrizados; recordatorio omitido y edición de completado observados. | Verificado. |
| CA-06 | Regresiones de ofrecimiento único; cuentas nuevas en desarrollo y preview: ofrecimiento, omisión/finalización, recarga sin reapertura y acceso voluntario. | Verificado. |
| CA-07 | Pruebas de semántica y ausencia de solicitudes/destinos/campos futuros; revisión de captura e inventario. | Verificado. |
| CA-08 | Pruebas de error/reintento, respuestas tardías, sesión/cuenta, cierre y permisos backend; fallo real de backend limpio y recuperación sin datos privados durante incertidumbre. | Verificado dentro del entorno y casos declarados. |
| CA-09 | Contexto y captura Figma completos; inventario de 22 SVG/cinco fuentes locales, slots y geometría efectivos; comparación visual y originales cargados. | Verificado con adaptaciones de contenido aprobadas. |
| CA-10 | Capturas normal/máxima a 360/1280; mediciones sin desbordamiento; modalidad nativa, teclado, Escape, foco y limpieza al navegar/ampliar, repetidos en preview. | Verificado en navegador integrado de macOS. |
| CA-11 | Controles83/114 y build; repetición limpia con instalación frozen, migraciones y uv locked; desarrollo/preview; compatibilidad diferida explícita. | Verificado en el entorno declarado. |
| CA-12 | Funcionamiento e índices actualizados, revisión técnica independiente sin hallazgos (sección 13), aprobación final y cierre humanos registrados (sección 15). | Completado con aprobación final del usuario, 2026-11-03. |

La entrega técnica no declara completada la feature ni sustituye la aprobación
final del usuario. No se realizaron commits, integración, publicación o despliegue.


## 13. Revisión técnica independiente de implementación — 2026-11-03

Delegación nueva al agente configurado mediante `agent_type="technical-reviewer"`,
con contexto independiente y encargo de solo inspección. Contrastó directamente
el SDD aprobado y la constitución con el código desde `a1336a5`: dashboard,
proyecciones, CSS, recursos/inventario, App, coordinadores y pruebas pertinentes.
Consultó contratos/autorización backend y documentación. Los cambios documentales
previos ajenos quedaron fuera de atribución.

**Informe: sin hallazgos confirmados ni bloqueos técnicos identificados.**
No identificó decisiones humanas adicionales necesarias ni correcciones o
mejoras opcionales requeridas dentro del alcance. Confirmó separación de layouts
con coordinadores persistentes, datos derivados sin persistencia paralela,
estados, listas, funciones futuras inactivas y asociación del perfil a cuenta,
ubicación y sesión confirmada; revisó modalidad, foco y limpieza del menú.

Inspeccionó directamente la referencia original Figma y capturas de escritorio,
móvil, máximo, omitido, menú, preview y error. Consideró el resultado visual
coherente con las adaptaciones aprobadas. Leyó las pruebas y recibió resultados
de 83 frontend/114 backend y copia limpia registrados por el principal; no
se atribuye sus ejecuciones ni infiere interacción real solo desde capturas.

El revisor no editó ni ejecutó suites, builds, instalaciones, migraciones o
servicios ni produjo efectos externos. Restricción de solo lectura de
comportamiento sobre sandbox heredado, sin aislamiento independiente acreditado.
No fue una auditoría integral del backend preexistente ni una medición de
rendimiento. Compatibilidad externa y bfcache conservan los límites declarados.
No hubo hallazgos que requirieran corrección o nueva revisión.

## 14. Entrega para revisión final — 2026-11-03

T01–T38 ejecutadas con evidencia y revisión técnica registradas. Implementación
entregada para revisión del usuario, con documentación y capturas disponibles.
Esto completa la tarea de entrega, no la aprobación final ni el cierre: FEAT-006
permanece en progreso hasta que el usuario acepte el resultado.

Rama `codex/FEAT-006-dashboard-inicio`, sin commits, publicación, integración o
despliegue. Los cambios documentales previos del workspace se conservaron.
Las cuentas usadas son ficticias; no se leyeron historiales personales ni se
enviaron documentos a terceros. El entorno habitual de desarrollo conserva sus
servicios; los servicios de la copia limpia se detienen sin borrar volúmenes.

Comprobación final documental: 11 documentos UTF-8/LF con salto final, 146 enlaces
y anclas locales válidos, 38 tareas con evidencia, 22 SVG no vacíos y diez PNG.
Sin URLs temporales en código ejecutable; `git diff --check` y comparación de
ambos lockfiles con Git sin cambios. La copia limpia y su preview se detuvieron
mediante Compose sin eliminar volúmenes; la salida 137 del proceso preview
corresponde a esa parada deliberada. La base de pruebas temporal también quedó
detenida. El navegador se devolvió al dashboard habitual con cuenta ficticia y
se restableció su tamaño normal.

## 15. Revisión final y cierre — 2026-11-03

El usuario indicó «me gusta como se ve, marcala como completada y hagamos los
commit correspondientes agithub». Se registra su aprobación final del resultado
y el cierre de FEAT-006 en el alcance implementado. Los estados pendientes de
las secciones anteriores son antecedentes de la entrega previa a esta aprobación.

T01–T38 realizadas, doce criterios con evidencia, documentación actualizada y
revisión técnica independiente sin hallazgos ni bloqueos. Se conservan los
resultados y límites de las secciones 12 y 13: 83 pruebas frontend, 114 backend,
controles, build, copia limpia y recorridos integrados de desarrollo/preview.
No se repiten suites por este cierre documental, que no cambia código.

Windows, navegadores y teléfonos reales mantienen su verificación diferida;
la restauración bfcache real no se acredita. El cierre no amplía esas pruebas
ni constituye despliegue de producción.

La misma instrucción autoriza preparar commits Conventional Commits y publicar
la rama `codex/FEAT-006-dashboard-inicio` en el remoto GitHub existente. Se
conservan los cambios documentales previos de roadmap y cierres de FEAT-004/005,
con una agrupación de commits que los distingue del código del dashboard y su
SDD/cierre. No se infiere autorización de integración en `main` ni de despliegue.

Verificación del cierre documental: ocho documentos UTF-8/LF con salto final,
135 enlaces y anclas locales válidos, 38 tareas conservadas con su evidencia y
`git diff --check` sin incidencias. No se ejecutaron pruebas de aplicación ni
builds porque este cierre no modifica código.

La comprobación del índice completo antes del commit detectó espacios finales
en dos textos de licencia originales de las fuentes, fuera del diff de archivos
ya seguidos que se había comprobado. Se normalizaron únicamente esos espacios;
contenido y autoría conservados, sin cambios a fuentes, SVG o código ejecutable.
Se repite la comprobación del índice antes de publicar.
