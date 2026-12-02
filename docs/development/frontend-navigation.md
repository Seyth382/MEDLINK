# Navegación y coordinación de sesión

[FEAT-026](../../spec/features/FEAT-026-landing-publica/spec.md) establece `/`
como la portada pública de MEDLINK. Se muestra con una cuenta activa, sin
sesión y durante una comprobación de acceso. Los enlaces de registro e ingreso
abren `/registro` y `/ingresar`. Estas rutas llevan a `/inicio` cuando
confirman la sesión. La portada tiene anclas a funcionalidades y primeros
pasos, y mantiene su selección y foco al cambiar el estado de sesión.

FEAT-020 habilita `/perfil/editar/avatar` dentro del editor de secciones.
La tarjeta «Avatar» de `/perfil` ofrece cambiar el icono; guardar/cancelar vuelve
al perfil, con decisiones explícitas al salir con cambios. `useProfile` usa la
ruta de API `avatar/`, revisión independiente y la recuperación existente,
sin nuevo coordinador o paso del cuestionario. El header de Inicio muestra el
snapshot confirmado mediante `ProfileAvatar`, sin reflejar borradores ni
persistir preferencias en almacenamiento del navegador.

Implementación de [FEAT-004](../../spec/features/FEAT-004-navegacion-rutas/spec.md),
autorizada el 2026-11-01. El [README](../../README.md#navegación-y-sesión) describe
las rutas disponibles y comandos; las [tareas](../../spec/features/FEAT-004-navegacion-rutas/tasks.md)
conservan evidencia y limitaciones. Revisión final y cierre aprobados por el
usuario el 2026-11-03 (sección 15 de tareas).

## Pantallas y responsabilidades

[`main.tsx`](../../src/frontend/src/main.tsx) monta `BrowserRouter` con
`useTransitions={false}`. [`App.tsx`](../../src/frontend/src/app/App.tsx) mantiene
un único catálogo `Routes`/`Route` para entrada, ingreso, registro, inicio, perfil, documentos, historial
y página desconocida. FEAT-006 separa el layout amplio del
[dashboard](../modules/dashboard.md) y conserva los coordinadores en `App`, fuera
de los layouts. Las pruebas montan ese mismo App dentro de `MemoryRouter`.
Las redirecciones usan `replace` y destinos constantes. Los enlaces ordinarios
conservan historial. El título y foco identifican la pantalla resuelta; los
errores enfocan el resumen. Las rutas no conceden permisos de backend.

[`useAccess.ts`](../../src/frontend/src/features/auth/useAccess.ts) permanece
montado por encima de las pantallas. Conserva sesión comprobada, token CSRF solo
en memoria y bloqueo de escritura. Una respuesta de sesión se asocia a la
ubicación concreta, generación de consulta y época de navegación/visibilidad.
El render exige la ubicación vigente: al navegar no reutiliza la identidad de
la pantalla anterior mientras comienza la nueva consulta. Cada comprobación
prepara CSRF y lee sesión/cuenta mediante el [cliente HTTP](../../src/frontend/src/features/auth/api.ts).

[`AccessForm.tsx`](../../src/frontend/src/features/auth/AccessForm.tsx) mantiene
contraseña y errores locales. Cambiar de ubicación desmonta el formulario;
los resultados de instancias desmontadas no actualizan ni enfocan otra pantalla.
Los avisos de registro y cierre se transfieren una sola vez en memoria al destino
inmediato, sin datos privados en URL, estado del historial o almacenamiento web.

## Escrituras y recuperación

FEAT-019 añade `useAccess.privateQuery` para la consulta POST sin efectos del
header. Comparte CSRF y comprueba snapshot de sesión, ubicación, época y generación,
sin ocupar el bloqueo de escritura; comenzar una escritura o revalidar sesión
invalida las lecturas anteriores. Una función capturada desde un snapshot antiguo
no inicia otra consulta. Solo errores vigentes pueden comprobar sesión o preparar
CSRF; renovar vuelve a validar el ámbito antes de modificar el token, sin reenvío.

[useHeaderSearch](../../src/frontend/src/features/profile/useHeaderSearch.ts)
permanece en `App`, independiente de `useDiscovery`. Temporizador, aborto y
generación local retiran trabajo abandonado, incluidos sus errores. La memoria
de retorno contiene criterio/página/perfil elegido y cuenta, sin candidatos o
`location.state`; sobrevive oculta a `checking` entre Inicio y ese detalle.
Regresar reconstruye el estado para la ubicación actual y reconsulta una vez,
también con Atrás/Adelante. Otra cuenta, otro recorrido o `pagehide` la descartan.
El detalle directo conserva el regreso a `/perfiles` y recargar pierde la memoria.
La extensión opcional de `http` con `AbortSignal` se usa en esta consulta; las
escrituras existentes conservan su recuperación y no se cancelan por navegar.

El bloqueo impide dos envíos simultáneos y sustituye enlaces por texto inactivo
mientras se espera. Atrás/Adelante permanece disponible. Una escritura enviada
continúa aunque se abandone la pantalla: no se aborta ni reenvía automáticamente.
Al terminar, se descarta su aviso/redirección y se consulta la sesión para la
ubicación vigente. Si esta cambia durante la reconciliación, se consulta la nueva
antes de habilitar escritura o identidad. Las redirecciones normales de sesión
siguen aplicándose según ese resultado vigente.

Ingreso o cierre inciertos se recuperan por consulta; registro incierto informa
que se intente ingresar antes de volver a registrarse. Un rechazo CSRF prepara
protección nueva y espera envío explícito. Cuotas, validación y fallos no producen
reintentos de escritura. El contrato, cookies HttpOnly y autorización siguen en
Django; el router no añade endpoints, modelos o migraciones.

`pagehide` y visibilidad oculta invalidan consultas y retiran la vista con
`flushSync`, antes de una posible instantánea. La retirada desmonta también los
formularios y sus campos sensibles. Foco, visibilidad y `pageshow` revalidan la
sesión; eventos coincidentes comparten recuperación vigente por época y esperan
la escritura si la hubiera. Una recuperación obsoleta termina sin consultar otra
ubicación ni limpiar el indicador de una recuperación posterior. Un error mantiene estado incierto con acción explícita. No se lee
la cookie HttpOnly ni se usa la política de caché como única defensa.

## Resolución HTTP local

[`vite.config.ts`](../../src/frontend/vite.config.ts) usa `appType: 'mpa'` para
conservar los middlewares HTML sin el fallback SPA global. Un plugin pequeño
compartido por desarrollo y preview reescribe a `/index.html` exclusivamente
GET/HEAD de documentos HTML de interfaz. Usa `Sec-Fetch-Dest` cuando existe o
`Accept: text/html` en su ausencia, pathname decodificado y un destino fijo;
no construye rutas de filesystem con datos enviados por el usuario.

Reserva `/api` y subrutas para el proxy compartido, con el Host original y
`API_PROXY_TARGET` existentes. `/assets`, `/src`, `/node_modules`, espacios de
herramientas y rutas con extensión quedan para Vite. Un archivo ausente conserva
404 y una escritura a una ruta de interfaz no recibe la SPA. La API puede responder
406 si se solicita HTML; health se comprueba con `Accept: application/json`.

La transformación HTML y HMR siguen funcionando en desarrollo. Preview sirve el
build y su proxy, sin HMR. Un alojamiento de producción deberá reproducir la
separación entre rutas de interfaz, API y archivos, además de HTTPS y las políticas
de datos correspondientes; no se elige ni despliega ese servidor en esta feature.

## Comprobaciones y límites

34 pruebas frontend cubren rutas, errores, escrituras abandonadas, resultados
obsoletos, limpieza y eventos controlados, además de las regresiones de acceso.
68 pruebas backend pasan con PostgreSQL aislado, incluido acceso real, CSRF,
cuotas y concurrencia. Los comandos y resultados detallados están en las tareas.

Se comprobaron desarrollo/preview con API real, apertura directa, recarga,
historial, un ingreso abandonado pendiente y copia limpia con recursos separados
en macOS. Las cuatro pantallas y mensajes largos se inspeccionaron a 360 y
1280 px en el navegador integrado. Windows y matriz real continúan diferidos.
El abandono y regreso real no permitió acreditar `pageshow.persisted`: las
simulaciones de eventos no se presentan como restauración real desde caché.

## Presentación del login

[FEAT-007](../../spec/features/FEAT-007-diseno-login/spec.md) introdujo la presentación
del login. [FEAT-008](../../spec/features/FEAT-008-diseno-registro/spec.md) la generaliza
en `AccessLayout` y `access.css`, dentro de `features/auth/`, para `/ingresar` y
`/registro`, incluyendo comprobación, error y recuperación de sesión. `matchPath`
mantiene las variantes de URL ya reconocidas. El contenedor conserva su identidad
entre estados de la misma ruta.
Los hooks `useAccess` y `useProfile` permanecen en `App`; las claves de ubicación
de `AccessForm` siguen descartando contraseñas y errores al navegar.

`AccessForm` conserva su marcado, campos, autocompletado y envío. Los estilos
se aplican mediante el contenedor explícito `.access-card`, incluidos avisos,
errores, bloqueo y foco visible. El formulario mantiene su encabezado de nivel 2
bajo el título de presentación de nivel 1. La ayuda de contraseña del registro
conserva su asociación con el campo; un estilo acotado aplica el color de texto
secundario. El formulario no cambia sus operaciones ni su marcado. Perfil y
página desconocida conservan el contenedor anterior; el dashboard conserva sus
valores visuales.

La marca original, K2D y su licencia se comparten desde
[shared/assets](../../src/frontend/src/shared/assets/README.md); las fuentes y
variables comunes se declaran en `shared/visual.css`. `.medlink-visual` limita
los valores a ingreso, registro y dashboard; no sustituye la tipografía global. La composición
usa una columna y presentación breve en móvil; desde 900 px usa panel azul y
formulario en dos columnas. La altura se adapta a avisos y errores completos.
El motivo decorativo de escritorio se oculta a tecnologías de asistencia.

No se añaden funciones de acceso, almacenamiento, dependencias ni contratos.
Los resultados y límites de [FEAT-007](../../spec/features/FEAT-007-diseno-login/tasks.md)
y [FEAT-008](../../spec/features/FEAT-008-diseno-registro/tasks.md) distinguen pruebas
DOM, navegador, respuestas controladas y API real.

## Documentos personales

FEAT-009 incorpora `/documentos`, `/documentos/nuevo` y
`/documentos/:documentId` bajo la misma política de sesión, historial y enlaces
directos. Sus vistas se identifican por cuenta y ubicación y se desmontan al
comprobar sesión. Usan `privateWrite` para multipart con CSRF, sin alterar el
cliente JSON. Lecturas y descargas se abortan o descartan al abandonar la vista;
un envío ya recibido puede terminar, y su resultado se recupera por listado.
El [módulo](../modules/documents.md) documenta los contratos y estados.

## Historial cronológico

FEAT-013 activa `/historial` y el enlace del dashboard en escritorio y móvil.
`page` vive en la URL; cada ubicación y cuenta monta una consulta nueva dentro
del control de sesión. Los enlaces a revisión y documento conservan el regreso
con Atrás. Contrato y privacidad en [historial](../modules/history.md).

## Vistas del perfil

FEAT-014 mantiene `useProfile` junto a `useAccess`, fuera del layout, con un solo
snapshot remoto. `/perfil` consulta lo guardado; `/perfil/editar/:section` identifica
la sección del borrador y `/perfil/configuracion` deriva el índice de reanudación.
Las rutas admiten entrada directa y recarga, también con barra final. Una sección
inválida presenta página no encontrada. Los destinos no llevan información privada.

Solo inicio y cuestionario coordinan el ofrecimiento; una concesión vigente desde
inicio navega a `/perfil/configuracion` con `replace`. Guardar desde un editor
confirma la sección y vuelve a la vista general. Cada intento conserva sección,
operación, versión y destino; la recuperación manual consulta sin repetir POST
ni ejecutar un destino antiguo. Las salidas ofrecidas por la aplicación resuelven
cambios pendientes antes de navegar. Atrás/Adelante conserva las garantías vigentes
de invalidación y sesión, sin prometer recuperar borradores después de recargar.

El [módulo de perfiles](../modules/profiles.md) describe datos, comandos y errores;
las [tareas de FEAT-014](../../spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md)
registran comprobaciones de rutas, teclado, dos pestañas y desarrollo/preview.

## Configuración de visibilidad y vista previa

FEAT-015 registra `/perfil/visibilidad` y `/perfil/visibilidad/vista-previa` con
la misma comprobación de sesión y retirada de contenido. Son rutas propias,
separadas de `profileMode`, el editor clínico y los seis pasos del cuestionario.
Mi perfil ofrece accesos directos y retornos. `useVisibility`, montado junto a
`useAccess`, limita lecturas a estas rutas y distingue configuración de proyección.

El borrador solo vive en memoria; salir mediante los controles de la aplicación
ofrece guardar, descartar o seguir editando. `beforeunload` advierte sobre borrador
u operación pendiente; no promete recuperación después de recargar/cerrar.
Durante escritura o reconciliación se bloquean navegación ofrecida y cierre de
sesión de ambas vistas. Atrás/Adelante puede abandonar una solicitud ya enviada;
la generación y ámbito de cuenta/ubicación impiden restaurar su vista o ejecutar
su destino antiguo. Consultar estado guardado reconcilia sin reenviar.

La vista previa consulta `/api/profile/visibility/preview/`, sin leer el snapshot
privado del perfil ni reconstruir datos ocultos en React. No hay identidad ajena
en URL ni datos de salud en almacenamiento persistente. Ver
[funcionamiento del perfil](../modules/profiles.md#visibilidad-del-resumen-de-salud--feat-015)
y [evidencia](../evidence/FEAT-015/README.md).

## Usuario propio, búsqueda y perfil visible

FEAT-016 añade `/perfil/usuario`, `/perfiles` y `/perfiles/:username`, protegidas
por `useAccess` e integradas en la composición amplia. Inicio enlaza a búsqueda;
Mi perfil a la gestión del usuario. El detalle muestra explícitamente «Perfil
visible», identidad declarada y salud permitida, separado de «Mi perfil».
Los enlaces directos y las vueltas revalidan sesión y recurso actual. Sin sesión
se dirige al ingreso; una sesión incierta retira todos los datos anteriores.

`useUsername` permanece montado para conservar un intento incierto en memoria,
con versión/operación/valor y recuperación por lectura sin reenvío. La decisión de
salida y el destino dependen de cuenta, sesión y ubicación vigentes; Atrás/Adelante
puede abandonar un envío y nunca ejecuta después su destino antiguo.
`useDiscovery` conserva criterio/página únicamente en memoria asociada a cuenta
y recorrido búsqueda/detalle. Volver desde detalle reconsulta la página vigente;
recargar búsqueda o abandonar ese recorrido descarta el criterio. Los POST de
búsqueda usan CSRF y coordinación global, pero no operaciones de persistencia ni
reconciliación; ante fallo el reintento es explícito. Cada detalle GET usa solo
el recurso limitado por usuario y retira el anterior antes de leer otro.

Ningún coordinador persiste consultas o salud en almacenamiento del navegador.
`pagehide` limpia la vista y sus borradores; generación, ubicación y sesión
impiden que resultados tardíos repongan otro candidato o cuenta. Ver
[contratos](../modules/profiles.md#usuarios-y-consulta-entre-cuentas--feat-016)
y [evidencia](../evidence/FEAT-016/README.md).

## Compartición selectiva — FEAT-017

Las rutas protegidas `/documentos/:documentId/compartir`, `/documentos/recibidos`
y `/documentos/recibidos/:accessId` montan `SharingPage` por cuenta y ubicación.
El router resuelve «recibidos» como ruta estática, antes del detalle propio.
Cada pantalla distingue su API y no monta controles del titular en recibidos.
Confirmaciones y errores enfocan su contenido; enlaces ordinarios conservan
Atrás/Adelante. Escrituras usan `privateWrite`; incertidumbre/conflicto exigen
recuperación explícita, sin reenvíos. Las lecturas y descargas tardías se invalidan
al desmontar o con `pagehide`. [Funcionamiento y contratos](../modules/sharing.md).

## Informes — FEAT-018

Las rutas protegidas `/informes/propios`, `/informes/recibidos`, sus detalles
`/:reportId` y `/informes/nuevo` mantienen el control de sesión existente.
`page` y `documento` conservan lista/contexto; `acceso` y `correccion` identifican
redacción nueva sin escribir al navegar. Cada pantalla se monta por clave de
ubicación y cuenta; elimina respuestas obsoletas y datos ante identidad incierta.
El guard existente para cambios locales se comparte desde
[`shared/unsavedNavigation.ts`](../../src/frontend/src/shared/unsavedNavigation.ts)
con el editor de laboratorio. No guarda contenido médico en URL ni navegador.
Contratos, permisos y recuperación en [Informes](../modules/reports.md).
