# Exámenes personales

La pantalla `/examenes` reúne únicamente documentos propios guardados de
categoría `examen`, aunque no tengan extracción o resultados confirmados.
Se accede desde la tarjeta «Exámenes» de Inicio, el menú o enlace directo,
sin exigir completar el perfil. No incluye documentos recibidos de otras cuentas.

Cada examen aparece una vez, con título, fecha documental o ausencia explícita,
estado de procesamiento y todos sus tratamientos asociados. Los nombres enlazan
al detalle de Historial; «Sin tratamiento» significa que no existen vínculos
propios. Las asociaciones se administran en Historial y una nueva consulta
refleja sus cambios. No se duplican originales ni se confirman resultados por
organizar un documento.

«Ver documento y descarga» abre el detalle privado de Documentos. «Ver resultados»
aparece solo si hay un laboratorio confirmado. Una caída del almacenamiento
no oculta la lista; el error de descarga se informa al solicitar el original.

## Consulta y recuperación

`GET /api/history/exams/?page=N` exige sesión activa, devuelve JSON con
`Cache-Control: no-store` y solo admite GET, HEAD y OPTIONS. La respuesta
paginada contiene `count`, `next`, `previous`, `results` y veinte exámenes
como máximo, ordenados por fecha de carga e ID descendentes.

Cada entrada extiende el resumen documental de Historial con `treatments`,
una lista completa de objetos `{id, name}`. Se filtran por titular los documentos
y ambos extremos de cada asociación. Un permiso compartido no concede acceso
a los tratamientos ajenos. La proyección y el conteo se obtienen en una sentencia
SQL; los vínculos no multiplican filas ni generan consultas por examen.

La interfaz conserva la página en `?pagina=N`, cancela lecturas al salir y
retira datos ante carga, error o sesión no comprobada. Una respuesta tardía
no repuebla una vista abandonada. No hay caché médica persistente en el navegador.
Las páginas inválidas ofrecen volver a la primera; los errores ofrecen consultar
de nuevo y no se presentan como vacío o ausencia de tratamientos.

El alcance aprobado está en [FEAT-022](../../spec/features/FEAT-022-ventana-examenes/spec.md),
y la verificación y su estado en las [tareas](../../spec/features/FEAT-022-ventana-examenes/tasks.md).
