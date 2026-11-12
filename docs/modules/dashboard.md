# Dashboard de inicio

FEAT-006 presenta el inicio privado en `/inicio`. Usa el perfil propio de
FEAT-005 y conserva sus estados, procedencia y fechas de actualización. No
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
se calculan al renderizar. Incluyen nombre o saludo neutro; condiciones, alergias,
medicamentos, terapias y sangre; hasta tres entradas en orden por lista, cantidad
adicional y acceso al perfil completo. El indicador cuenta entradas declaradas,
sin deduplicarlas: cero exige declaración negativa; desconocido y sin responder
se distinguen. Las fechas mantienen el instante recibido y se formatean con la
configuración local del navegador. No son fechas de diagnóstico.

Pendiente ofrece completar; en curso y omitido ofrecen retomar. Un recorrido
completado conserva edición aun con campos sin responder. El ofrecimiento inicial
continúa en `useProfile`: no se añade otro ciclo ni se repite al volver al inicio.
FEAT-014 lleva los accesos habituales a `/perfil`, con vista general y editores
por sección. El recordatorio «Configurar o retomar perfil» abre
`/perfil/configuracion`; al volver se consulta lo guardado. Profesión no se
añade a las proyecciones ni cambia el recordatorio.

## Navegación y funciones futuras

Inicio, perfil, Documentos e Historial médico son destinos del dashboard. FEAT-009 habilita el
menú Documentos y «Ver documentos» en su tarjeta, sin contador nuevo. Exámenes,
medicamentos, consultas, calendario, alergias/condiciones y configuración
del menú permanecen identificados como «Próximamente», sin enlaces disponibles.
Ayuda, notificaciones y paneles futuros tampoco envían solicitudes,
aceptan texto o presentan cantidades, resultados o eventos inventados.

Por debajo de 1100 px, «Menú» abre un `dialog.showModal()` con nombre accesible,
cierre visible, Escape y ciclo de Tab/Mayús+Tab entre los controles disponibles.
Bloquea el desplazamiento de fondo y devuelve el foco al disparador. Al cambiar
a escritorio, cierra y enfoca el título visible; navegar o invalidar la sesión
desmonta y limpia el panel. La navegación mantiene enlaces normales, sin roles
de menú de comandos. Desde 600 px hay dos columnas de indicadores/resumen; en
escritorio hay cuatro indicadores y paneles en dos columnas. El contenido largo
se ajusta sin truncarlo ni exigir desplazamiento horizontal.

## Referencia y recursos

Contexto de alta fidelidad y captura obtenidos por el conector de Figma tras
resolver el acceso el 2026-11-03. Referencia: archivo
`ZtrY86i5XJSVOcBGZxWzWC`, frame `1:3`, 1280 × 1170 px. Se conservan cabecera de
128 px, lateral de 260 px, separación de 44 px, azul `#023c77`, fondo `#edefef`,
bordes `#dfdddd`, radio de paneles de 39 px y jerarquía K2D.

El resumen aumenta su altura para incluir los campos y estados aprobados. Los
paneles futuros sustituyen los ejemplos del diseño por disponibilidad explícita.
La cabecera adapta las acciones existentes; en móvil se distribuye en dos columnas
y la búsqueda ocupa una fila completa. No se modificó el archivo Figma.

La marca y K2D se sirven desde
[shared/assets](../../src/frontend/src/shared/assets/); los 21 SVG restantes e
Inter, desde [assets](../../src/frontend/src/features/dashboard/assets/), con importación por
Vite y sin URLs temporales en ejecución. Los fondos de indicadores se referencian
desde CSS para permitir la integración de recursos inline de Vite; sus iconos
conservan las dimensiones originales. El detalle de procedencia y uso está en el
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
