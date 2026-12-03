# Dashboard de inicio

FEAT-006 presenta el inicio privado en `/inicio`. Usa el perfil propio de
FEAT-005 y conserva sus estados. Las tarjetas omiten las líneas de procedencia
y fecha de actualización por solicitud del usuario del 2026-11-17; esos
metadatos siguen conservados en el contrato privado. El perfil también omite
sus líneas repetidas por solicitud posterior del mismo día. No
incorpora datos del mockup ni una segunda copia editable de antecedentes.

## Datos y recorrido

[App](../../src/frontend/src/app/App.tsx) mantiene `useAccess` y `useProfile`
fuera de los layouts. Inicio, perfil, documentos e historial autenticados usan sus composiciones
amplias; FEAT-014 añade la del perfil y conserva los coordinadores existentes. FEAT-007 y FEAT-008
usan un [contenedor compartido para ingreso y registro](../development/frontend-navigation.md#presentación-del-login).
FEAT-009 añade el [recorrido documental](documents.md) con su composición amplia.

[DashboardPage](../../src/frontend/src/features/dashboard/DashboardPage.tsx)
recibe el controlador vigente. No tiene cliente HTTP ni almacenamiento propio.
`useProfile` asocia la vista a cuenta, ubicación y sesión confirmada; una nueva
sesión necesita una lectura confirmada antes de volver a presentar antecedentes.
La carga y el error ocultan las proyecciones médicas y no equivalen a un perfil
vacío. La recuperación y el eventual reintento del ofrecimiento son explícitos.
El cierre usa la operación de acceso existente y conserva bloqueo y errores.

[Las proyecciones](../../src/frontend/src/features/dashboard/presentation.ts)
se calculan al renderizar. Incluyen el saludo, condiciones, alergias, terapias y
grupo sanguíneo. Cada lista muestra hasta tres entradas y el recuento adicional.
La tarjeta y la sección de Medicamentos usan un
[resumen privado común](medications.md#contrato-privado) que combina las fichas
registradas y las declaraciones del perfil por nombre. Al volver a Inicio,
ambas vistas se actualizan con la lectura confirmada. Cuando la combinación
está vacía, Inicio conserva el estado de la respuesta del cuestionario.
Los indicadores usan iconos compactos de 48 × 48 px, con símbolos ajustados
sin deformación. El recuento de medicamentos usa el morado de su icono en reposo.
El título del resumen y sus cinco tarjetas incorporan iconos SVG decorativos
con colores suaves. Los rótulos conservan sus nombres accesibles y los iconos
no representan diagnósticos o estados clínicos.
Una tarjeta «Tu bienestar, paso a paso» ocupa la sexta celda junto al grupo
sanguíneo, o aparece debajo en móvil. Combina un mensaje general de organización
con una ilustración local decorativa de una persona, sin recomendaciones clínicas
o controles nuevos. La imagen se carga de forma diferida.

Pendiente ofrece completar; en curso y omitido ofrecen retomar. Un recorrido
completado conserva edición aun con campos sin responder. El ofrecimiento inicial
continúa en `useProfile`: no se añade otro ciclo ni se repite al volver al inicio.
FEAT-014 lleva los accesos habituales a `/perfil`, con vista general y editores
por sección. El recordatorio «Configurar o retomar perfil» abre
`/perfil/configuracion`; al volver se consulta lo guardado. Profesión no se
añade a las proyecciones ni cambia el recordatorio.

## Navegación y funciones futuras

La cabecera separa botón hamburguesa y marca, buscador y acciones. «Mi perfil» se presenta como icono
circular con enlace a `/perfil`, nombre accesible y correo como descripción
solo para tecnologías de asistencia; el correo y «Mi cuenta» dejan de mostrarse
visualmente. «Cerrar sesión» permanece visible con su bloqueo y manejo de errores.
FEAT-020 sustituye la silueta fija por la elección privada confirmada desde
Mi perfil: Hombre, Mujer, Doctor o Doctora, con opción de restablecer el icono
predeterminado. Usa SVG locales compartidos, sin consulta adicional, modificación
de profesión o permisos. El enlace conserva «Mi perfil» como nombre accesible;
el dibujo es decorativo. [Funcionamiento](profiles.md#avatar-privado-de-la-cuenta)
y [evidencia](../evidence/FEAT-020/README.md).
En escritorio, Ayuda, Notificaciones y Perfil forman un grupo espaciado. En
móvil, marca, campana y perfil comparten fila y el buscador ocupa todo el ancho.

FEAT-019 integra [HeaderSearch](../../src/frontend/src/features/dashboard/HeaderSearch.tsx)
en la cabecera: un único campo busca partes del usuario desde dos caracteres,
con o sin `@`. Consulta tras 300 ms sin cambios o mediante Enter/lupa; resultados
con usuario, nombre y profesión disponibles aparecen en un desplegable paginado.
Consultar no abandona Inicio. Elegir un candidato abre su perfil visible; regresar
recupera temporalmente criterio/página y vuelve a consultar, sin guardar la búsqueda
en URL, historial persistente o almacenamiento web. Recargar inicia vacío.

Escape, clic fuera, salida de foco o limpieza retiran el panel; la consulta no
bloquea el resto del header. La lista usa enlaces y botones nativos, scroll
interno y anuncios de estado, sin mover foco al llegar respuestas. La memoria
pertenece a la cuenta vigente; sesión incierta oculta datos y respuestas
abandonadas no reabren el panel. Los permisos del detalle siguen en backend.
La [evidencia de FEAT-019](../evidence/FEAT-019/README.md) documenta controles y límites.

Las tarjetas completas de Documentos, Exámenes, Medicamentos y Próxima consulta
son enlaces.
Al pasar el cursor o recibir foco por teclado, el fondo toma el color del icono.
Documentos abre el listado. Exámenes abre la [consulta propia y tratamientos](exams.md).
Medicamentos abre el [listado de fichas](medications.md) desde su tarjeta y
desde el menú. El indicador cuenta nombres únicos y el Resumen de salud
muestra hasta tres, con prioridad para los registros más recientes. Las
respuestas de Medicamentos y Otros tratamientos se editan desde Mi perfil.
Las tarjetas respetan el bloqueo de navegación vigente. Próxima consulta abre
la [agenda privada](appointments.md). La tarjeta muestra la primera consulta y
el panel las primeras tres de una misma respuesta del servidor. El menú también
abre Consultas y [Calendario](calendar.md). Ayuda, Alergias y condiciones y
Configuración se identifican como «Próximamente».

El botón hamburguesa «Menú», junto al logo y disponible en todos los tamaños,
abre un `dialog.showModal()` con nombre accesible, cierre visible, Escape,
clic fuera y ciclo de Tab/Mayús+Tab entre los controles disponibles. Empieza
cerrado; el dashboard ocupa el ancho disponible sin una barra lateral fija.
Al abrir, el panel se desliza desde el borde izquierdo durante 240 ms; con
preferencia de movimiento reducido aparece directamente, sin animación.
Bloquea el desplazamiento de fondo y devuelve el foco al disparador al cerrar.
Cambiar de tamaño conserva el panel abierto; elegir un destino lo cierra y
navegar o invalidar la sesión limpia el panel. La navegación mantiene enlaces
normales, sin roles de menú de comandos. Desde 600 px hay dos columnas de indicadores/resumen; en
escritorio hay cuatro indicadores y paneles en dos columnas. El contenido largo
se ajusta sin truncarlo ni exigir desplazamiento horizontal.

## Notificaciones

La campana de Inicio cuenta los avisos sin ver y alterna un panel debajo de
ella con «Consultas próximas» y «Medicamentos de hoy». Se puede cerrar con la
misma campana, Escape o pulsando fuera. Inicio sigue disponible con el panel
abierto. La campana funciona también con el perfil incompleto. Al abrirla se
oculta el número y se consideran vistos los avisos que se muestran. La lista
mantiene los avisos vigentes. El estado de visto se conserva al navegar dentro
de la misma pestaña y se reinicia al recargar o cambiar de cuenta. Cada
consulta enlaza a Consultas. Al abrir un aviso de medicamento en la pestaña
actual, Calendario muestra el día de la toma.

- Las citas aparecen desde dos fechas antes en la zona guardada. El aviso
  termina al vencer la anotación en Consultas. Las citas «Sin hora» permanecen
  hasta el fin de la fecha anotada.
- Cada toma aparece al llegar su hora en la zona correspondiente. Una toma
  «Sin hora» aparece desde que empieza su día. Marcar «Tomado» en Calendario
  retira ese aviso. Si se corrige la marca y la toma sigue vigente, reaparece.
- Inicio actualiza los avisos mientras está visible, aunque la campana esté
  cerrada. La interfaz distingue carga, lista vacía y fallo con reintento. Al
  volver a Inicio o recuperar la pestaña se consulta la sesión y la lista
  vigentes. Los cambios de sesión se comunican entre ventanas del mismo
  origen para retirar los avisos de la cuenta anterior.

`GET /api/notifications/?time_zone=…` requiere sesión activa y el encabezado
`X-Notifications-Account` con el identificador de la cuenta comprobada. La
respuesta contiene `appointments`, `medications` y `refresh_after_ms`. El
plazo señala cuándo volver a consultar, con un máximo de 60 segundos. Las
respuestas llevan `Cache-Control: no-store`. El servidor usa las citas,
periodos y marcas existentes de la cuenta autenticada y calcula los avisos
con su reloj. [Verificación](../evidence/FEAT-029/README.md).

## Exámenes y actividad reciente

«Exámenes recientes» muestra los tres primeros exámenes propios guardados
según el orden de Exámenes, del más nuevo por fecha de carga al más antiguo.
El título abre el detalle del documento. «Ver todos los exámenes» abre
`/examenes` y el estado vacío ofrece ir a Documentos para cargar uno.

«Actividad reciente» muestra hasta cinco documentos guardados, confirmaciones
de laboratorio e informes aceptados, ordenados por el instante de la acción.
Cada entrada enlaza al detalle del documento, a sus resultados confirmados o al
informe recibido, según corresponda. La fecha de confirmación o aceptación
proviene del registro persistido. Una carga guardada y la confirmación de
sus resultados pueden aparecer como dos entradas.

| Lectura privada | Contenido de `results` |
| --- | --- |
| `GET /api/history/exams/summary/` | Hasta tres elementos con `id`, `title` y `uploaded_at`. |
| `GET /api/history/activity/summary/` | Hasta cinco elementos con `kind`, `id`, `title` y `occurred_at`. |

Ambas lecturas usan la titularidad de la sesión y `Cache-Control: no-store`.
Están disponibles con el perfil incompleto. Los cuadros cargan y reintentan
por separado y formatean la fecha en la zona del navegador. Volver a Inicio
consulta los últimos registros. Invalidar la sesión retira los cuadros y
descarta respuestas pendientes de la cuenta anterior.
[Verificación de FEAT-027](../evidence/FEAT-027/README.md).

## Referencia y recursos

Contexto de alta fidelidad y captura obtenidos por el conector de Figma tras
resolver el acceso el 2026-11-03. Referencia: archivo
`ZtrY86i5XJSVOcBGZxWzWC`, frame `1:3`, 1280 × 1170 px. Se conservan cabecera de
128 px, azul `#023c77`, fondo `#edefef`,
bordes `#dfdddd`, radio de paneles de 39 px y jerarquía K2D.
El pulido solicitado el 2026-11-17 sustituye el lateral fijo original de 260 px
y su separación de 44 px por el panel desplegable desde la cabecera.

El resumen aumenta su altura para incluir los campos y estados aprobados. Los
paneles futuros sustituyen los ejemplos del diseño por disponibilidad explícita.
La cabecera adapta las acciones existentes; en móvil se distribuye en dos columnas
y la búsqueda ocupa una fila completa. No se modificó el archivo Figma.

La marca y K2D se sirven desde
[shared/assets](../../src/frontend/src/shared/assets/); los 21 SVG restantes e
Inter, desde [assets](../../src/frontend/src/features/dashboard/assets/), con importación por
Vite y sin URLs temporales en ejecución. Los indicadores usan fondos CSS y sus
iconos conservan las dimensiones originales. El detalle de procedencia está en el
[inventario](../../src/frontend/src/features/dashboard/assets/README.md).

## Verificación y límites

El desglose por criterio, comandos, resultados, capturas, revisión independiente
y límites está en [las tareas](../../spec/features/FEAT-006-dashboard-inicio/tasks.md).
Se distinguen las pruebas DOM de la modalidad y el teclado observados en el
navegador integrado de macOS. Windows, navegadores y teléfonos reales conservan
su validación diferida. El usuario aprobó la revisión final y el cierre el
2026-11-03; registro en la sección 15 de tareas. No constituye despliegue de
producción.

## Relación con la visibilidad del resumen

FEAT-015 añade controles y vista previa desde Mi perfil. El dashboard conserva
la lectura privada completa del titular, aunque este oculte una sección en la
proyección. La visibilidad no cambia el indicador de medicamentos ni el
cuestionario. FEAT-016 habilita el enlace «Buscar perfiles» en cabecera hacia
`/perfiles`, con el bloqueo de navegación durante operaciones pendientes. La
consulta ajena usa su propio recurso limitado y composición; no reutiliza el
snapshot privado del dashboard.
Ver [perfil y contrato de visibilidad](profiles.md#visibilidad-del-resumen-de-salud--feat-015).

La búsqueda por usuario o nombre, su paginación y el detalle visible se describen
en [perfiles](profiles.md#usuarios-y-consulta-entre-cuentas--feat-016).
Recorridos y capturas en [evidencia FEAT-016](../evidence/FEAT-016/README.md).
