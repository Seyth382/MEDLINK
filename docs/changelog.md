# MEDLINK — Registro de cambios

## 2026-12-03

- El usuario aprobó el [alcance inicial de FEAT-030](../spec/features/FEAT-030-panel-administracion/spec.md)
  para el panel de administración y el [plan técnico](../spec/features/FEAT-030-panel-administracion/plan.md).
  Aprobó las [15 tareas](../spec/features/FEAT-030-panel-administracion/tasks.md)
  y autorizó implementar y verificar con cuentas ficticias. Se habilitaron
  [Cuentas, Personal y Auditoría](modules/administration.md). La suspensión
  invalida sesiones anteriores y cada cambio guarda un evento en la misma
  transacción. La revisión técnica confirmó resueltas dos observaciones de
  interfaz. [Verificación](evidence/FEAT-030/README.md).

- En «Cargar documento», se puede arrastrar un archivo al recuadro o usar el
  selector. El recuadro muestra el nombre elegido antes de guardar y recupera
  la selección si la ventana vuelve a tomar el foco durante el arrastre.
  [Documentos personales](modules/documents.md#coordinación-de-interfaz-y-evidencia).

- La campana de Inicio muestra avisos de citas desde dos días antes y de
  cada toma de medicamento al llegar su hora. Los avisos siguen los cambios
  de Consultas y Calendario. La campana despliega y pliega los avisos desde el
  encabezado y cuenta los avisos sin ver. Desde el panel se puede abrir el día
  de una toma y registrarla en Calendario. [Funcionamiento](modules/dashboard.md#notificaciones).

## 2026-12-02

- Calendario admite una o varias horas fijas o un intervalo de horas desde
  la primera toma. Cada toma se marca y corrige por separado. Las marcas
  anteriores conservan su fecha como «Sin hora».
  [Verificación de horarios](evidence/FEAT-028/horarios.md).

- El [Calendario privado](modules/calendar.md) muestra las citas anotadas en
  Consultas y permite programar medicamentos permanentes o con término,
  marcar tomas diarias y corregirlas. Al eliminar la ficha del medicamento
  se retira su programación y se conservan las tomas registradas.
  [Verificación](evidence/FEAT-028/README.md).

- Inicio muestra hasta tres exámenes propios por fecha de carga y hasta
  cinco acciones entre documentos guardados, resultados confirmados e
  informes aceptados. Cada cuadro tiene enlaces privados, sus propios estados
  y reintento independiente. [Verificación](evidence/FEAT-027/README.md).

- Las tarjetas del carrusel se deslizan horizontalmente en el sentido de la
  navegación. Con movimiento reducido, el cambio es inmediato.
  [Verificación](evidence/FEAT-026/README.md#transición-horizontal-del-carrusel).

- Los controles del carrusel se integraron como flechas laterales y cuatro
  barras de posición al pie. Las flechas mantienen su ubicación al cambiar
  de tarjeta. [Capturas](evidence/FEAT-026/README.md#disposición-visual-del-carrusel).

- El carrusel conserva la tarjeta al detectar un segundo contacto táctil,
  incluso cuando comienza en el margen. Pasaron 411 pruebas de frontend
  y la revisión técnica confirmó resuelta la observación.
  [Evidencia](evidence/FEAT-026/README.md#ajuste-de-carrusel-y-mascota).

## 2026-12-01

- «¿Qué puedes hacer con MEDLINK?» se recorre como carrusel manual con teclado,
  botones o deslizamiento táctil. La mascota presenta la aplicación y acompaña
  la tarjeta de documentos. [Verificación y capturas](evidence/FEAT-026/README.md#ajuste-de-carrusel-y-mascota).

- La [landing pública de MEDLINK](../spec/features/FEAT-026-landing-publica/spec.md)
  abre en `/` con la foto y el diseño aprobados, accesos a registro e ingreso
  y cuatro demostraciones que se pueden recorrer con teclado. La portada está
  disponible con o sin sesión. Los formularios llevan a Inicio cuando la
  cuenta ya tiene una sesión válida.
  Pasaron 407 pruebas de frontend y la revisión técnica confirmó resueltas
  dos observaciones de accesibilidad. [Evidencia](evidence/FEAT-026/README.md).
- El usuario aprobó la [especificación de FEAT-025](../spec/features/FEAT-025-ventana-consultas/spec.md)
  para una agenda privada de próximas consultas anotadas por el titular. Se
  registró la ampliación en la misión y se preparó el
  [plan técnico](../spec/features/FEAT-025-ventana-consultas/plan.md), que el
  usuario aprobó el mismo día. Se prepararon las
  [14 tareas](../spec/features/FEAT-025-ventana-consultas/tasks.md). La revisión
  independiente del diseño confirmó resueltas tres observaciones de orden,
  recuperación y reintentos. El usuario aprobó las tareas y autorizó implementar.
- Se habilitó la [agenda privada de Consultas](modules/appointments.md) en
  desarrollo, con alta, edición, retiro y resumen en Inicio. Se comprobó la
  migración aditiva, el aislamiento entre cuentas y la recuperación de un envío
  con respuesta perdida. La revisión de código cerró dos hallazgos sobre
  reenvíos. La suite final de frontend pasó 394 pruebas. Queda pendiente la
  revisión final del usuario. [Evidencia](evidence/FEAT-025/README.md).
- El usuario solicitó borrar medicamentos desde su ficha y aprobó el
  [alcance del ajuste](../spec/features/FEAT-024-medicamentos-por-tratamiento/spec.md#9-eliminación-de-una-ficha-de-medicamentos--2026-12-01)
  con confirmación, actualización del listado y de Inicio y comprobación del
  resultado ante un fallo. Se prepararon el
  [plan](../spec/features/FEAT-024-medicamentos-por-tratamiento/plan.md#11-plan-de-eliminación--2026-12-01)
  y las [nueve tareas](../spec/features/FEAT-024-medicamentos-por-tratamiento/tasks.md#12-tareas-de-eliminación--2026-12-01).
  La revisión técnica confirmó resueltas las observaciones de recuperación de
  altas, recarga de página y espera de red. El usuario aprobó el plan y las
  tareas y autorizó implementar.
- Cada ficha de [Medicamentos](modules/medications.md) ofrece «Eliminar
  medicamento». Tras confirmar, se actualizan el total de fichas y los nombres
  de Inicio. La migración aditiva `health.0009` aplica el comprobante técnico
  que permite recuperar el resultado si se pierde la respuesta.
  [Evidencia de eliminación](evidence/FEAT-024/README.md#eliminación-de-fichas--2026-12-01).
- El usuario aprobó el [cierre de FEAT-024](../spec/features/FEAT-024-medicamentos-por-tratamiento/tasks.md#16-revisión-final-y-cierre--2026-12-01)
  y autorizó publicar los commits en la rama de trabajo. Se completaron las
  35 tareas con las verificaciones y la revisión técnica independiente.

## 2026-11-30

- Aprobada la [especificación de FEAT-024](../spec/features/FEAT-024-medicamentos-por-tratamiento/spec.md)
  para que Medicamentos siga el formato de Exámenes y muestre el tratamiento
  asociado a cada registro. Aprobado el [plan técnico](../spec/features/FEAT-024-medicamentos-por-tratamiento/plan.md)
  con persistencia privada, validación de titularidad y recuperación de
  guardados. Preparadas las [16 tareas](../spec/features/FEAT-024-medicamentos-por-tratamiento/tasks.md)
  de implementación, verificación y entrega. La revisión independiente de
  diseño confirmó resuelta su observación sobre la lectura y el guardado de
  nombres. El usuario aprobó las tareas y autorizó la implementación.

- Implementada la [pantalla de Medicamentos](modules/medications.md), con
  alta y edición de fichas enlazadas a Historial y acceso desde Inicio y el
  menú. El indicador de Inicio conserva las respuestas declaradas del perfil.
  Migración aplicada en desarrollo local, 653 pruebas de backend y 371 de
  frontend aprobadas. Las tres observaciones de la revisión técnica quedaron
  resueltas. Pendiente de revisión final del usuario.
  [Evidencia](evidence/FEAT-024/README.md).

- En revisión final, el usuario pidió permitir el registro de medicamentos
  sin tratamiento y que el alta se refleje en el contador y en Inicio. El
  [ajuste de especificación](../spec/features/FEAT-024-medicamentos-por-tratamiento/spec.md#7-ajuste-solicitado-en-la-revisión-final--2026-11-30)
  fue aprobado. Se prepararon el
  [plan](../spec/features/FEAT-024-medicamentos-por-tratamiento/plan.md#9-plan-del-ajuste-de-revisión-final--2026-11-30)
  y las [10 tareas del ajuste](../spec/features/FEAT-024-medicamentos-por-tratamiento/tasks.md#8-tareas-del-ajuste-de-revisión-final--2026-11-30).
  La revisión independiente confirmó resueltas las observaciones de
  compatibilidad entre versiones y lectura de declaraciones anteriores. El
  usuario aprobó el plan, las tareas y la implementación del ajuste.

- Disponible el ajuste de Medicamentos en desarrollo local. Las fichas se
  pueden guardar con o sin tratamiento y su contador incluye ambas. Inicio
  combina las fichas y las respuestas del cuestionario por nombre único.
  Migración `health.0008` aplicada. Pasaron 658 pruebas de backend, 376 de
  frontend y los recorridos en Chromium. Las diez tareas se completaron con
  revisión independiente. Queda la revisión final del usuario.
  [Evidencia del ajuste](evidence/FEAT-024/README.md#ajuste-de-revisión-final--2026-11-30).

## 2026-11-28

- El usuario aprobó el cierre de [FEAT-022](../spec/features/FEAT-022-ventana-examenes/tasks.md#10-revisión-final-y-cierre--2026-11-28)
  y [FEAT-023](../spec/features/FEAT-023-medicamentos-otros-tratamientos/tasks.md#9-revisión-final-y-cierre--2026-11-28),
  con 18/18 y 17/17 tareas respectivamente. Pasaron 324 pruebas de Exámenes y
  perfiles, 358 pruebas de frontend y la compilación. Autorizó publicar los
  commits en la rama de trabajo de GitHub. [Regresión de cierre](evidence/FEAT-023/README.md#regresión-de-cierre-de-feat-022-y-feat-023).

- Por indicación del usuario, Otros tratamientos aparece en el Resumen de
  salud de Inicio. La cuadrícula superior vuelve a mostrar cuatro tarjetas.

- Aprobada la [especificación de FEAT-023](../spec/features/FEAT-023-medicamentos-otros-tratamientos/spec.md)
  para separar medicamentos y otros tratamientos en cuestionario, perfil e
  Inicio. Aprobado el [plan técnico](../spec/features/FEAT-023-medicamentos-otros-tratamientos/plan.md)
  con guardado por categoría y compatibilidad con datos previos. El usuario
  aprobó las [17 tareas](../spec/features/FEAT-023-medicamentos-otros-tratamientos/tasks.md)
  y autorizó implementar. Disponibles los editores, tarjetas y pasos separados
  con la migración local aplicada. Pasaron 318 pruebas de perfiles, siete
  comprobaciones posteriores sobre el ajuste final y 359 pruebas frontend.
  [Evidencia](evidence/FEAT-023/README.md). La revisión de código terminó sin
  hallazgos antes del cierre.

- Las tarjetas de Documentos, Exámenes y Medicamentos se pueden seleccionar
  completas y toman el color de su icono con el cursor o el foco de teclado.
  Medicamentos abre la sección existente de Mi perfil y Próxima consulta
  indica «Próximamente». [Funcionamiento](modules/dashboard.md#navegación-y-funciones-futuras).

## 2026-11-23

- El usuario aprobó las 18 tareas de FEAT-022 y autorizó implementar y verificar.
  Disponible la pantalla `/examenes` con consulta privada, pertenencia múltiple,
  paginación y enlaces a las fuentes existentes. No requiere migraciones ni
  dependencias nuevas. [Funcionamiento](modules/exams.md) y seguimiento en las
  [tareas](../spec/features/FEAT-022-ventana-examenes/tasks.md): 17/18 completadas,
  revisión independiente sin hallazgos. Backend inicial 637 correctas y un fallo
  de fixture corregido con 6/6 temáticas; frontend afectado 22/22, controles/build
  y cuatro recorridos adaptables correctos. [Evidencia y límites](evidence/FEAT-022/README.md).
  Revisión final del usuario pendiente.

- El usuario aprobó el plan de FEAT-022 y autorizó preparar las
  [18 tareas de Exámenes](../spec/features/FEAT-022-ventana-examenes/tasks.md).
  El desglose cubre consultas, privacidad, consistencia, pantalla, navegación,
  controles, evidencia y revisión final, con trazabilidad a los once criterios.
  La [revisión independiente del SDD](../spec/features/FEAT-022-ventana-examenes/plan.md#8-revisión-independiente-del-diseño-sdd--2026-11-23)
  concluyó sin hallazgos ni bloqueos técnicos. Pendiente de aprobación humana
  de tareas; sin implementación ni pruebas de producto en esta etapa documental.

- El usuario aprobó la especificación de FEAT-022 y autorizó preparar el
  [plan técnico de Exámenes](../spec/features/FEAT-022-ventana-examenes/plan.md).
  El plan propone una consulta privada con exámenes únicos, todos sus
  tratamientos en una misma lectura y la pantalla paginada `/examenes`.
  Reutiliza modelos, estados y recorridos existentes sin nuevas dependencias.
  Pendiente de aprobación del plan antes de preparar tareas. Sin implementación;
  verificación documental y consulta de documentación oficial de Django/PostgreSQL.

- Preparado el [borrador de especificación de FEAT-022 — Ventana de Exámenes](../spec/features/FEAT-022-ventana-examenes/spec.md)
  a solicitud del usuario: consultar solo exámenes cargados y reconocer sus
  tratamientos. Propone reutilizar categoría documental y asociaciones de
  Historial, con varios tratamientos o «Sin tratamiento». Actualizados roadmap
  e índices. Pendiente de aprobación de la especificación; sin plan, tareas ni
  código de la feature. La verificación de esta etapa es exclusivamente documental.

- Registrada la revisión final de FEAT-021. El usuario aprobó el resultado
  de Historial y autorizó crear y publicar los commits en GitHub. Se
  completaron las 20 tareas base, las 10 de color y el ajuste del selector.
  [Cierre de FEAT-021](../spec/features/FEAT-021-historial-tratamientos/tasks.md#11-revisión-final-y-cierre--2026-11-23).

- El círculo de color de Historial muestra un ícono de paleta de pintor
  con el color actual, tanto al crear un tratamiento como en su detalle.

- El selector de color de Historial ahora es un círculo que muestra el
  color actual y abre los otros cinco. En el detalle, elegir otro color
  guarda al instante. En el alta, se guarda al crear el tratamiento.
  Pasaron las 337 pruebas de frontend y se verificó el recorrido con
  teclado y persistencia en Chromium. [Evidencia](evidence/FEAT-021/README.md#selector-compacto-y-guardado-al-elegir--2026-11-23).

- El usuario aprobó las tareas de color por tratamiento y autorizó la implementación.
  «Mi historial» permite elegir entre seis colores al crear o editar un
  tratamiento, con vista previa y retorno a neutro. La preferencia se guarda
  por tratamiento. Salud 0006 asigna el color neutro a los tratamientos
  existentes y se aplicó en la instancia local. Pasaron 87 pruebas de Salud
  e Informes y 336 de frontend. Se resolvieron los cuatro hallazgos de la
  revisión independiente y se completaron las diez tareas de la ampliación.
  [Evidencia](evidence/FEAT-021/README.md#color-por-tratamiento--2026-11-23).

- El usuario aprobó el plan de color por tratamiento. Se prepararon
  [diez tareas](../spec/features/FEAT-021-historial-tratamientos/tasks.md#9-tareas-de-color-por-tratamiento--2026-11-23)
  para la persistencia, el selector, la verificación y la revisión de la
  ampliación. La revisión independiente confirmó resueltas dos observaciones
  sobre recuperación del alta y accesibilidad. La implementación queda
  pendiente de aprobación de tareas.

- El usuario confirma la elección individual de color en cada tarjeta.
  Preparado el [plan de color](../spec/features/FEAT-021-historial-tratamientos/plan.md#8-plan-de-color-por-tratamiento--2026-11-23)
  para revisión, con elección al crear y editar, persistencia por tratamiento
  y compatibilidad con los tratamientos y reintentos previos.

- El índice de Historial muestra los tratamientos como tarjetas cuadradas
  con recuento. Toda la tarjeta abre el detalle. Pasaron 23 pruebas de
  Historial, controles y build, con cuatro recorridos de Chromium para
  toque, clic y teclado. La elección de color queda en borrador en la
  especificación de FEAT-021.

- El usuario aprobó las 20 tareas y autorizó implementar FEAT-021. «Mi historial»
  abre tratamientos privados con asociación múltiple de documentos, «Sin
  tratamiento» y una cronología accesible por enlace. Migración aditiva y API
  versionada. La [evidencia](evidence/FEAT-021/README.md) registra pruebas en
  PostgreSQL, frontend y recorrido con dos cuentas ficticias. La revisión
  independiente y su seguimiento confirmaron resueltas las observaciones de
  paginación concurrente y foco. Migración aditiva aplicada en desarrollo
  local. Completadas 19/20 tareas, con revisión final del usuario pendiente.

- El usuario aprobó el plan técnico de FEAT-021 y autorizó preparar las
  [20 tareas](../spec/features/FEAT-021-historial-tratamientos/tasks.md).
  El desglose cubre los once criterios de aceptación. La revisión independiente
  y su seguimiento confirmaron resueltas dos observaciones de diseño sobre
  coherencia de lecturas y recuperación de páginas. Las tareas quedan
  pendientes de aprobación humana antes de implementar.

- El usuario aprobó la especificación de FEAT-021 y autorizó preparar su
  [plan técnico](../spec/features/FEAT-021-historial-tratamientos/plan.md).
  El plan describe la relación entre tratamientos y documentos, las consultas
  privadas con estados, la navegación y la verificación. Queda en revisión
  antes de preparar las tareas. La verificación de esta etapa es documental.

- Preparado únicamente el borrador de especificación de FEAT-021, solicitado
  para organizar Historial en tratamientos y consultar documentos relacionados.
  Registradas la solicitud confirmada y las propuestas de recorrido, privacidad,
  integridad y aceptación. El usuario confirmó nombres libres, documentos en
  varios tratamientos y consulta de todos los documentos relacionados con su
  estado. Esas aclaraciones no aprueban el resto del borrador.
  Actualizados roadmap e índices, conservando
  los cierres anteriores. Sin aprobación completa, plan, tareas o código nuevos;
  captura personal no copiada al repositorio. Verificación exclusivamente documental.

- Registradas la revisión final y la aprobación expresa del usuario para cerrar
  FEAT-019 y FEAT-020. Completadas T18 y T16, respectivamente: 18/18 y 16/16
  tareas; veinte features cerradas en total. Actualizados SDD, roadmap, índices
  y cabeceras de evidencia, conservando verificaciones y revisiones técnicas
  anteriores. Integración previa en `main` comprobada en el historial local
  mediante PR #17 (`37389e1`) y PR #18 (`993c214`). Cambio exclusivamente
  documental, sin repetir suites de aplicación ni iniciar la fase 6.

## 2026-11-18

- Autorizados por el usuario commit y publicación de la rama de FEAT-020,
  incluidos avatar y pulido de ficha personal. Revisados diff, alcance de
  archivos y patrones de secretos; evidencia y revisiones previas conservadas.
  Sin cambios nuevos de código ni repetición de suites por preparar Git.
  Revisión final y cierre pendientes; integración y despliegue sin autorización.

- Retirado por solicitud del usuario el rótulo «Información ingresada» de las
  secciones con datos del perfil y revisión del cuestionario. Listas presentadas
  directamente, con estados sin datos conservados. Pasan 64 pruebas del perfil,
  controles/build y cuatro mediciones adaptables en desarrollo/preview con
  lecturas ficticias simuladas; sin cambios en datos o backend. Evidencia y
  seguimiento en FEAT-020; referencia personal no copiada al repositorio.
  Revisión independiente acotada sin hallazgos ni bloqueos técnicos.

- Rediseñada por solicitud del usuario la vista general de Mi perfil como una
  ficha personal de salud continua: cabecera con avatar, datos personales y
  antecedentes en filas con separadores. Acciones de usuario/visibilidad al pie;
  edición por dato conservada. Solo presentación, sin dependencias o cambios
  de contratos, datos o permisos; capturas personales no copiadas al repositorio.
  Pasan 109 pruebas frontend afectadas, lint, formato, tipos y build; seis
  mediciones de navegador con datos ficticios y recorridos de edición/opciones.
  Evidencia y seguimiento técnico en FEAT-020, sin cierre de feature.
  Revisión independiente sin defectos funcionales confirmados; corregida una
  descripción documental antigua y seguimiento sin observaciones pendientes.

## 2026-11-17

- Retiradas por solicitud del usuario las líneas repetidas «Declarado por ti ·
  Última actualización…» de las tarjetas del perfil y la revisión del cuestionario.
  Cambio de presentación con metadatos privados conservados; aviso general y
  estados de las respuestas presentes. No se incorpora la captura personal al
  repositorio. Seguimiento y verificaciones en FEAT-020.
  Pasan 64 pruebas del perfil y controles/build; cuatro mediciones de navegador
  a 360/1280 px en desarrollo/preview, sin desbordamiento ni errores JavaScript.
  Seguimiento técnico independiente del ajuste sin hallazgos ni bloqueos;
  no cierra la feature.

- El usuario aprobó las 16 tareas de FEAT-020 y autorizó implementar y verificar.
  Disponibles Hombre, Mujer, Doctor y Doctora desde Mi perfil, vista previa,
  guardado por cuenta, restablecimiento y SVG locales en el header. API privada,
  catálogo estricto, revisión por sección y migración aditiva conservan
  cuestionario, antecedentes y permisos; sin dependencias nuevas.
  Pasan 618 pruebas backend y 321 frontend, controles/build; ensayo aislado,
  ocho mediciones 360/1280 en desarrollo/preview y persistencia al recrear
  servicios. Migración aditiva aplicada al entorno local, sin usar sus datos
  para pruebas. Evidencia e intentos fallidos en FEAT-020. Revisión de
  implementación independiente completada sin hallazgos ni bloqueos;
  informe en tareas, 15/16 completadas. Revisión final/cierre aún pendientes.

- Aprobado por el usuario el plan completo de FEAT-020 y autorizada
  exclusivamente la preparación de [tasks.md](../spec/features/FEAT-020-avatar-perfil/tasks.md).
  Preparadas 16 tareas verificables desde spec y plan aprobados, con dependencias
  anteriores y cobertura de CA-01–CA-07; todas pendientes. Registrada aprobación
  y actualizados roadmap e índices. Desglose en borrador para revisión técnica
  independiente del SDD completo y aprobación humana; sin código, ejecución
  de tareas ni nuevas pruebas de aplicación.
  Revisión del diseño completo por `technical-reviewer` sin hallazgos, bloqueos,
  decisiones pendientes o mejoras necesarias; informe en el plan. Comprobados
  formato, enlaces, numeración, dependencias y matriz de criterios. Las 16
  tareas conservan pendiente aprobación humana y ejecución.

- Aprobada por el usuario la especificación completa de FEAT-020 y autorizada
  exclusivamente la preparación del [plan técnico](../spec/features/FEAT-020-avatar-perfil/plan.md).
  Preparado enfoque de preferencia por sección, migración aditiva, API privada,
  reutilización del editor y recuperación, SVG locales y verificación.
  Sin dependencias nuevas, tareas ni código; plan pendiente de aprobación.
  Registrada aprobación y actualizados roadmap e índices; sin nuevas pruebas
  de aplicación por este cambio documental.
  Revisión técnica preliminar independiente sin hallazgos ni decisiones
  indispensables pendientes; informe en el plan. Incorporadas dos precisiones
  de verificación dentro del alcance. No sustituye la revisión del SDD completo
  ni la aprobación humana del plan.

- Preparado únicamente el borrador de
  [FEAT-020 — Avatar de perfil elegible](../spec/features/FEAT-020-avatar-perfil/spec.md)
  por solicitud del usuario: hombre, mujer, doctor y doctora para el header.
  Propuestos selector en Mi perfil, persistencia por cuenta y retorno a silueta
  neutra, sin inferir profesión ni conceder permisos. Reglas y siete criterios
  pendientes de aprobación; sin plan, tareas, código o pruebas de aplicación.
  Actualizados roadmap e índices; FEAT-019 conserva su cierre pendiente.

- Autorizados commit y publicación de FEAT-019 con el pulido del dashboard.
  Verificación final: 302 pruebas frontend y controles/build correctos.
  Adaptada la prueba de acceso a Historial al menú hamburguesa; la primera
  corrida tuvo 301 correctas y esa prueba fallida. Revisión final y cierre
  de la feature pendientes; sin integración o despliegue autorizados.

- Añadida tarjeta «Tu bienestar, paso a paso» en el espacio libre del resumen,
  con mensaje amable e ilustración local generada, adaptable y de carga diferida.

- Añadidos iconos decorativos al título del resumen de salud y sus cinco
  tarjetas, con colores suaves y sin cambiar antecedentes o estados.

- Iconos de indicadores del dashboard más compactos y proporcionales, con
  contador de medicamentos en morado a juego con su sección. Ajuste CSS.

- Simplificado el resumen de salud del dashboard: retiradas las líneas
  «Declarado por ti» y «Actualización del dato declarado» de sus cinco tarjetas.
  Datos, estados y metadatos del perfil completo conservados.

- Añadido deslizamiento de entrada al menú hamburguesa: 240 ms desde el borde
  izquierdo, desactivado cuando se solicita movimiento reducido.

- Navegación del dashboard desplegable desde botón hamburguesa junto al logo
  en móvil y escritorio. Panel cerrado inicialmente, con cierre visible, Escape
  y clic fuera; contenido aprovecha el ancho disponible. Destinos y bloqueos
  conservados. Pasan 81 pruebas frontend afectadas, controles y build; doce
  mediciones de navegador en desarrollo/preview sin desbordamientos o errores.
  Seguimiento independiente sin hallazgos; evidencia en FEAT-019, sin cierre
  de feature ni integración.

- Continuación del pulido del header: sincronizada la retirada de memoria y
  referencia de regreso al limpiar o cambiar de cuenta; el regreso revalida
  el contexto al ejecutarse. Dos pruebas de recorrido añadidas, con 80 pruebas
  frontend afectadas y controles/build correctos. Las dos pruebas ya pasaban
  antes del refuerzo, sin atribuirles reproducción de un defecto visible.
  Tratamiento y seguimiento en FEAT-019; sin cierre o integración autorizados.
  Seguimiento independiente completado sin hallazgos pendientes; corregida
  observación baja del texto accesible del icono bloqueado y matizada la
  referencia residual como refuerzo de estado, sin regresión visible acreditada.

## 2026-11-16

- Ajuste visual del header solicitado por el usuario: icono circular para entrar
  al perfil, correo solo como descripción accesible y mayor separación entre
  marca, búsqueda y acciones. Cierre de sesión conservado. Diez mediciones
  adaptables en desarrollo/preview, navegación por clic/teclado, 66 pruebas
  afectadas y controles/build correctos; evidencia y límites en FEAT-019.
  Sin otra ronda SDD, dependencias nuevas o cierre de la feature.
  Corregida observación baja de revisión sobre texto alternativo durante bloqueo,
  con regresión. Corregida carrera detectada al activar regreso antes de asignar
  su referencia; 78 pruebas frontend afectadas y controles/build correctos.

- Pulido visual de FEAT-019 solicitado por el usuario: eliminado el rectángulo
  interior del input al enfocar y reforzado el contorno redondeado azul del
  buscador. Indicadores individuales de botones/enlaces conservados. Formato,
  build y ocho estados de ratón/teclado en desarrollo/preview verificados;
  evidencia de foco y registro en tareas. Sin cambios de lógica ni cierre.

- Aprobadas por el usuario las 18 tareas de FEAT-019 y autorizada implementación
  y verificación. Incorporados modo `username_partial` compatible en Perfiles,
  consulta privada sin bloqueo global, cancelación/descarte y memoria de retorno
  por cuenta, campo y desplegable accesibles en el header. Sin dependencias,
  modelos o migraciones nuevas; modos existentes y permisos conservados.
  Controles, evidencia y revisión de implementación se registran en las tareas;
  revisión final y cierre pendientes.
  Pasan 571 pruebas backend y 298 frontend, controles y build; ensayos reales
  aislados y seis mediciones de viewport. Tras un ajuste final de altura se
  repitieron 35 pruebas afectadas, controles/build y ensayo real completo con
  éxito. Corregida preparación de una prueba de migración dependiente del orden;
  intentos fallidos y límites registrados. Revisión técnica independiente y
  seguimiento sin hallazgos pendientes, 17/18 tareas; sin cierre, commits,
  publicación, integración o despliegue.

- Compactado por solicitud del usuario el desglose de FEAT-019 de 44 a
  [18 tareas](../spec/features/FEAT-019-busqueda-header/tasks.md), agrupando trabajo
  relacionado y conservando resultados, pruebas y cobertura de CA-01–CA-11.
  Actualizados dependencias, matriz, roadmap e índices. Spec y enfoque técnico
  aprobados conservados; revisión inicial de las 44 tareas preservada como
  histórica y seguimiento del desglose actualizado solicitado. Sin código,
  ejecución de tareas o autorización de implementación.
  Seguimiento independiente del desglose compactado sin hallazgos; comparación
  con el anterior confirmó conservación de alcance y verificaciones. Informe en
  el plan; las 18 tareas continúan pendientes de aprobación y ejecución.

- Aprobado el plan de FEAT-019 por el usuario y autorizada exclusivamente la
  preparación de [tasks.md](../spec/features/FEAT-019-busqueda-header/tasks.md).
  Preparadas 44 tareas pendientes desde spec y plan aprobados, con dependencias,
  resultados observables y cobertura de los once criterios; sin decisiones
  nuevas ni código. Registrada aprobación y actualizados roadmap e índices.
  Desglose en borrador para revisión independiente del SDD completo y aprobación
  humana; sin implementación autorizada ni pruebas de aplicación ejecutadas.
  Revisión independiente posterior del diseño completo sin hallazgos, bloqueos,
  preguntas indispensables o mejoras opcionales necesarias; informe en el plan.
  Las 44 tareas conservan pendiente aprobación humana y ejecución. Comprobados
  formato, enlaces, numeración/dependencias y cobertura; contenido aprobado de
  spec y plan conservado durante el desglose.

- Aprobada por el usuario la especificación completa de FEAT-019 y autorizada
  exclusivamente la preparación de su [plan](../spec/features/FEAT-019-busqueda-header/plan.md).
  Preparada hoja de ruta técnica: modo parcial compatible en la API, consulta
  privada sin bloqueo de escritura, coordinador con memoria temporal de retorno,
  desplegable accesible y verificación. Sin modelos, migraciones o dependencias
  nuevas previstas. Plan en borrador para revisión; sin tareas, código ni pruebas
  de aplicación ejecutadas. Registrada aprobación y actualizados roadmap e índices.
  Revisión técnica preliminar independiente del plan sin hallazgos ni decisiones
  indispensables pendientes; incorporada una precisión de verificación sobre
  renovación CSRF tardía. Informe en el plan, sin sustituir la futura revisión
  del SDD completo ni aprobar la etapa.

- Priorizado por el usuario el pulido de las capacidades existentes antes de
  Soporte y Administración. Preparado únicamente el borrador de
  [FEAT-019](../spec/features/FEAT-019-busqueda-header/spec.md): búsqueda desde el
  header del dashboard con desplegable, campo único y coincidencias parciales
  por usuario confirmados. Reglas complementarias y criterios propuestos para
  aprobación; sin plan, tareas ni código. Actualizado el roadmap, conservando
  los cierres anteriores y sin iniciar fase 6. Revisión por lectura de fuentes;
  sin nuevas pruebas de aplicación ni copia de la captura con datos personales.

## 2026-11-12

- Revisión final y cierre de FEAT-018 aprobados por el usuario. Completadas sus
  72/72 tareas y la fase 5 de colaboración, conservando 551 pruebas backend,
  270 frontend, controles/build y revisión técnica sin hallazgos pendientes.
  Actualizados SDD, roadmap, README, índice y evidencia. Autorizados commit y
  publicación de la rama en GitHub. Sin cambios nuevos de código ni repetición
  de suites por este cierre documental; compatibilidad diferida conservada.

- Aprobadas por el usuario las tareas y autorizada la implementación de FEAT-018.
  Incorporados permiso de aporte separado sobre el acceso estable, operaciones
  recuperables, informes con borrador privado, envío inmutable, retirada,
  aceptación/rechazo del titular y correcciones vinculadas. Migraciones aditivas
  sin habilitaciones implícitas; historial combina informes aceptados y
  laboratorios en PostgreSQL antes de ordenar y paginar. Añadidas rutas React,
  editor y confirmaciones, navegación y recuperación sin reenvío automático.
  Sin dependencias ni cambios de lockfiles. Pasan 551 pruebas backend y 270
  frontend, controles y build; migración conservadora y ensayos reales aislados
  de desarrollo/preview, disponibilidad y persistencia. Corregidas dos observaciones
  medias de revisión (selección de aporte invalidada y URL de primera creación);
  seguimiento independiente sin hallazgos nuevos. Evidencia en FEAT-018,
  71/72 tareas; revisión final y cierre pendientes.

- Aprobado por el usuario el plan completo de FEAT-018 y autorizada únicamente
  la preparación de [tasks.md](../spec/features/FEAT-018-aportes-informes/tasks.md)
  desde spec y plan aprobados. Preparadas 72 tareas pendientes con dependencias,
  resultados observables y cobertura de los dieciocho criterios, sin decisiones
  nuevas identificadas ni código. Actualizados aprobación, roadmap e índices;
  desglose en borrador para revisión independiente del SDD completo y aprobación
  humana, sin implementación autorizada.
  Revisión independiente completa sin hallazgos confirmados, ampliaciones de
  alcance o decisiones indispensables pendientes; confirmó fidelidad,
  granularidad y estructura del desglose. Informe en el plan; tareas aún
  pendientes de aprobación humana, sin pruebas de aplicación nuevas.

- Aprobada por el usuario la especificación completa de FEAT-018, con sus
  dieciocho criterios. Autorizada únicamente la preparación de `plan.md` como
  hoja de ruta técnica de alto nivel, previa consulta de decisiones relevantes
  y sin repetir reglas de la spec. Registrada la aprobación y actualizado el
  estado. Confirmados permiso/operaciones ampliados, registro único de informe y
  unión de consultas PostgreSQL. Preparado el
  [plan técnico](../spec/features/FEAT-018-aportes-informes/plan.md) en seis etapas
  con persistencia, coordinación, API, historial, React y verificación;
  sin aprobación del plan ni autorización de tareas o código.
  Revisión preliminar independiente sin hallazgos confirmados, decisiones
  indispensables pendientes ni redundancia sustancial; informe en el plan,
  sin sustituir la revisión futura del SDD completo.

- Inicio de FEAT-018 por solicitud del usuario: preparación exclusiva de
  [spec.md](../spec/features/FEAT-018-aportes-informes/spec.md) para autorización
  de aportes, presentación y aceptación de informes. Confirmados alcance por
  documento, texto/título obligatorios con límites y fecha opcional, aporte adicional a consulta
  vigente y usuarios vigentes al habilitar/renovar. Borrador privado editable,
  envíos inmutables, retirada de pendientes sin borrado y correcciones vinculadas
  sin sustitución automática; el autor conserva sus envíos/estados y el titular
  resuelve pendientes tras revocar o inactivar al autor. Borrador completo con
  dieciocho criterios para revisión, sin aprobación completa ni plan, tareas o
  código. Actualizados el roadmap e índices y
  comprobada por historial local la integración previa de FEAT-017 mediante
  el PR #15 (`1cb345e`). Sin nuevas ejecuciones de pruebas de aplicación.
  Revisión preliminar independiente de la spec sin hallazgos confirmados ni
  decisiones indispensables pendientes; informe y dos observaciones para el
  futuro plan registrados en la spec, sin anticipar esa etapa.

- Revisión final y cierre de FEAT-017 aprobados por el usuario: **60/60 tareas**,
  implementación y documentación completas, revisión independiente y seguimiento
  sin hallazgos pendientes. Conservada evidencia de 496 pruebas backend y 241
  frontend correctas, controles y build; no se repiten suites por el cambio
  documental de cierre. Autorizados commits y publicación de la rama en GitHub;
  integración y despliegue conservan su autorización separada. Actualizados SDD,
  roadmap, índices, módulo y evidencia sin iniciar otra feature.

- FEAT-017: el usuario aprobó las sesenta tareas y autorizó implementar y verificar.
  Disponible compartición selectiva con permisos estables, versiones, operaciones
  recuperables e identidad histórica; gestión/revocación por documento y API de
  recibidos separada. Migración aditiva aplicada conservando documentos, perfiles
  y salud preexistentes. Descarga privada reutilizada con revalidación final;
  interfaz con confirmación explícita, recuperación y explicación del retiro de
  usuario. Sin dependencias ni lockfiles nuevos. [Funcionamiento](modules/sharing.md)
  y [evidencia](evidence/FEAT-017/README.md): pruebas, ensayo real, trece mediciones
  360/1280 sin desbordamiento, dos pestañas, revocación, disponibilidad y persistencia
  tras recreación aislada. Verificación final: 496 pruebas backend y 241 frontend
  correctas; quince mediciones en total. Revisión independiente detectó un caso
  medio de recuperación de última página retirada: corregido, con regresión
  antes/después y seguimiento sin hallazgos pendientes. 59/60 tareas verificadas;
  revisión final y cierre pendientes.

- Aprobado por el usuario el plan completo de FEAT-017 y autorizada únicamente
  la preparación de `tasks.md` desde spec y plan aprobados, sin decisiones nuevas
  ni código. Preparadas sesenta tareas pendientes, con dependencias anteriores,
  resultados observables y cobertura de los catorce criterios. Registrada la
  aprobación en las fuentes y actualizados roadmap e índices; desglose en borrador
  para revisión independiente del SDD completo y aprobación humana, sin
  implementación autorizada.
  Revisión independiente por `technical-reviewer` completada sin hallazgos,
  bloqueos identificados ni decisiones adicionales indispensables; informe en
  el plan. Precisados dos ejemplos opcionales de autorización/repetición en
  T22/T24, sin ampliar reglas o alcance. Tareas pendientes de aprobación humana.

- Confirmados por el usuario permiso estable por documento/destinatario con
  registro de eventos y API de recibidos separada. Preparado el
  [plan de FEAT-017](../spec/features/FEAT-017-comparticion-documentos/plan.md)
  como hoja de ruta de cinco pasos, con permisos/versiones, recuperación de
  operaciones, entrega privada reutilizada e integración y verificación con las
  herramientas existentes. Borrador pendiente de aprobación; sin tareas, código,
  nuevas dependencias ni pruebas de aplicación.

- Aprobada expresamente por el usuario la especificación completa de FEAT-017,
  incluidas reglas complementarias y catorce criterios. Autorizada únicamente la
  preparación de `plan.md` como hoja de ruta técnica de alto nivel, sin redundancia
  con la spec. Consultadas persistencia del permiso/eventos y separación de la API
  de recibidos; respuestas pendientes. Registrada aprobación y estado en las fuentes,
  sin tareas ni código autorizados.

- Iniciada, por solicitud del usuario, únicamente la especificación de
  [FEAT-017 — Compartición selectiva de documentos](../spec/features/FEAT-017-comparticion-documentos/spec.md),
  primer paso de la fase 5. Revisadas constitución, features anteriores y base
  implementada. Confirmados siete puntos: original y metadatos con descarga,
  concesión directa hasta revocación, usuarios vigentes de ambas partes al
  conceder, vínculo a cuentas independiente de cambios/retiro de usuario y un
  documento/destinatario por operación; consulta suspendida mientras el titular
  esté inactivo y recuperable al reactivarlo salvo revocación. Borrador con
  catorce criterios para revisión, sin consultas de producto pendientes
  identificadas. Actualizados roadmap e
  índices; spec completa pendiente de aprobación, sin plan, tareas ni código.
  La revisión preliminar independiente no pudo ejecutarse por límite de uso del
  agente; sin informe ni aprobación técnica atribuida. Se conserva la revisión
  obligatoria del SDD completo antes de autorizar implementación.

- Revisión final y cierre de FEAT-016 aprobados por el usuario: 50/50 tareas
  completadas. Actualizados SDD, roadmap, índices y estado de la evidencia;
  conservados controles y revisión técnica con seguimiento sin hallazgos
  pendientes. Autorizados commits y publicación de la rama de trabajo en GitHub,
  conservando por separado el cierre documental previo de FEAT-015. Sin cambios
  de código por el cierre, integración en `main` ni despliegue.

- FEAT-016 aprobada e implementación autorizada por el usuario. Disponibles
  gestión de usuario único y reservas propias, búsqueda exacta por usuario o
  parcial por nombre sin tildes, resultados paginados y detalle con identidad
  permitida y salud visible. Migraciones aditivas y copia normalizada; reservas,
  concurrencia y reconciliación sin reenvío. Conservados cuestionario, recursos
  privados y preferencias. Integrados accesos, rutas, sesión y presentación.
  Pasan 445 pruebas backend y 217 frontend, controles y build; recorridos reales
  aislados con dos cuentas/pestañas y 360/1280 px en desarrollo/preview.
  [Evidencia](evidence/FEAT-016/README.md). Revisión independiente detectó un
  comparador de orden incompatible con PostgreSQL: corregido, regresión y
  ensayo mixto repetidos; seguimiento sin hallazgos pendientes. Revisión final y
  cierre pendientes. Cambios previos de FEAT-015 conservados.

- Aprobado por el usuario el plan completo de FEAT-016 y autorizada únicamente
  la preparación de `tasks.md` desde spec y plan aprobados, sin decisiones nuevas
  ni código. Preparadas cincuenta tareas pendientes con dependencias, resultados
  observables y cobertura de los trece criterios. Registradas aprobación y
  autorización en las fuentes, roadmap e índices; tareas en borrador para
  revisión independiente del SDD completo y aprobación humana.
  Revisión independiente por `technical-reviewer` completada sin hallazgos,
  bloqueos técnicos ni decisiones humanas indispensables; informe en el plan.
  Precisados ejemplos opcionales de Unicode y coincidencia literal, sin nuevas
  decisiones. Las tareas conservan pendiente su aprobación y ejecución.

- Aprobada por el usuario la especificación completa de FEAT-016 y autorizada
  únicamente la preparación de un plan técnico de alto nivel, sin redundancia
  con la spec y con consultas técnicas previas. Consultadas persistencia del
  usuario/reservas, búsqueda sin tildes y referencia de los enlaces; en esa
  consulta, respuestas pendientes. Registrada aprobación en la spec, roadmap e índices, sin tareas
  ni código ni aprobación anticipada del plan.
  Después el usuario confirma registro propio en perfiles, copia normalizada con
  Python sin extensión nueva y enlaces por usuario vigente. Preparado `plan.md`
  en borrador como hoja de ruta técnica de cinco etapas, con revisión documental
  de coherencia y ausencia de redundancia sustancial con la spec. Sin tareas ni
  cambios de código; aprobación del plan pendiente.

- Iniciada únicamente la preparación de `spec.md` de FEAT-016 — Búsqueda y
  consulta de perfiles, por solicitud del usuario. Revisadas constitución,
  features relevantes y código actual; conservadas las decisiones aprobadas de
  salud y permisos. Borrador parcial con consultas de método de identificación,
  datos personales visibles y coincidencia de nombres; sin respuestas presumidas,
  plan, tareas ni código. Actualizados roadmap e índices.
  Después, el usuario confirma nombre y profesión declarada visibles, nacimiento
  privado y coincidencia parcial de nombres sin distinguir mayúsculas ni tildes.
  Plantea un nombre de usuario distinto del nombre opcional; se aclara que el
  ingreso actual usa correo y contraseña y se consultan alcance y asignación
  del nuevo dato. Estas confirmaciones no aprueban el documento completo.
  Posteriormente confirma usuario único elegido por el titular, necesario para
  aparecer en búsqueda, conservando ingreso por correo y contraseña. Consultados
  formato, cambio/retiro y consulta ajena por enlace sin usuario vigente; sin
  respuestas presumidas ni ampliación a otra etapa SDD.
  El usuario confirma formato de 3–30 caracteres simples sin distinguir
  mayúsculas, cambio y retiro con reserva de nombres anteriores al titular, y
  bloqueo de consulta ajena sin usuario vigente. Confirma búsqueda exacta por
  usuario con o sin @, conservando coincidencia parcial del nombre para mostrar.
  Spec completa en borrador con trece criterios propuestos, pendiente de
  aprobación íntegra; sin consultas pendientes identificadas ni código.

- Revisión final y cierre de FEAT-015 aprobados por el usuario: 42/42 tareas
  completadas. Actualizados SDD, roadmap, índices y estado de la evidencia;
  integración existente en `main` comprobada mediante PR #13 (`cf2733c`).
  Se conservan verificaciones y límites registrados, sin cambios de código ni
  repetición de suites. Búsqueda y consulta ajena requieren otra feature.

- Autorizados por el usuario los commits locales de FEAT-015 y la publicación
  de su rama de trabajo en GitHub. Se conservan implementación, pruebas,
  evidencia y revisión técnica sin hallazgos; revisión final y cierre pendientes.
  La autorización no incluye integración en `main` ni despliegue.

## 2026-11-11

- Aprobadas las tareas de FEAT-015 y autorizada su implementación por el usuario.
  Disponibles cinco controles independientes en `/perfil/visibilidad` y vista
  previa propia en `/perfil/visibilidad/vista-previa`, con filtrado en backend.
  Modelo aditivo en salud, valores iniciales sin escrituras de lectura, guardado
  conjunto con versión/operación, conflictos y recuperación sin reenvío automático.
  Mi perfil y dashboard conservan datos propios ocultos en la proyección.
  Pasan 362 pruebas backend y 195 frontend, análisis, formato, tipos, build y
  comprobaciones de migraciones. Recorridos reales con cuatro cuentas ficticias,
  dos pestañas, persistencia, edición posterior y diseño a 360/1280 px en
  desarrollo/preview; evidencia en `docs/evidence/FEAT-015/` y tareas.
  Revisión técnica independiente de código sin hallazgos ni bloqueos; revisión
  final y cierre pendientes. La causa de los dos tiempos de espera previos del
  dashboard no quedó determinada; la repetición completa con un worker pasó.

- Aprobado por el usuario el plan completo de FEAT-015 y autorizada únicamente
  la preparación de `tasks.md` desde spec y plan aprobados, sin decisiones nuevas
  ni código. Preparadas 42 tareas pendientes con dependencias, resultados
  observables y cobertura de CA-01–CA-12. Registradas aprobación y autorización
  en las fuentes y actualizados roadmap e índices, conservando cambios previos.
  El desglose permanece en borrador para revisión y aprobación humana;
  implementación no autorizada.
  Revisión independiente del SDD completo por `technical-reviewer` sin hallazgos,
  bloqueos ni decisiones humanas indispensables; informe registrado en el plan.
  Verificados formato, enlaces, dependencias, cobertura y conservación de las
  fuentes aprobadas, sin ejecutar controles de aplicación en esta etapa documental.

- Aprobada por el usuario la especificación completa de FEAT-015 y autorizada
  únicamente la preparación del plan técnico. Antes de redactarlo se consultó
  y confirmó un registro propio de visibilidad en salud, con versión conjunta,
  separado del perfil y del cuestionario. Preparado `plan.md` como hoja de ruta
  de persistencia, API y proyección, coordinación React y verificación, con las
  reglas y criterios en la spec. Plan en borrador, sin tareas ni código.
  Actualizados aprobación, roadmap e índices, conservando los cambios previos.
  Revisión preliminar de `technical-reviewer` sin hallazgos, bloqueos, decisiones
  humanas indispensables pendientes ni redundancia sustancial. Comprobados seis
  documentos, 250 enlaces locales, 50 anclas y conservación de reglas y criterios
  aprobados; `git diff --check` correcto, sin controles de aplicación. La revisión
  del SDD completo corresponde cuando estén autorizadas y preparadas las tareas.

- Iniciada exclusivamente la especificación de FEAT-015 — Visibilidad del
  resumen de salud. Revisadas constitución, SDD relevantes, documentación,
  código y pruebas existentes. El usuario confirmó controles por cinco
  secciones, vista previa propia, visibilidad inicial de todas las secciones
  en cuentas nuevas y existentes, y conservación de la preferencia al editar
  datos. Búsqueda y consulta ajena quedan para después. `spec.md` en borrador,
  pendiente de aprobación completa; sin plan, tareas ni implementación.
  Actualizados roadmap e índices, sin pruebas de aplicación por esta etapa
  documental.

- Revisión final y cierre de FEAT-014 aprobados por el usuario: 44/44 tareas
  completadas. Actualizados SDD, roadmap e índices; autorizados los commits
  locales de implementación y documentación. Se conservan controles, evidencia
  y límites registrados. Cierre documental sin cambios de comportamiento;
  publicación, integración y despliegue permanecen fuera de esta autorización.

- Aprobadas por el usuario las tareas de FEAT-014 y autorizada su implementación.
  Incorporadas profesión declarada opcional, migración aditiva y revisión por
  sección; API privada con transacción y conflictos sin cambiar avance.
  `/perfil` abre la vista general, los editores guardan por sección y el
  cuestionario conserva sus seis pasos en `/perfil/configuracion`. Dashboard
  distingue consulta y configuración; presentación coherente con sus recursos
  y variables existentes. Pasan 274 pruebas backend y 172 frontend, controles
  y build, migraciones y lockfiles verificados; recorridos reales en desarrollo
  y preview, dos pestañas, sesión/CSRF, persistencia, teclado y 360/1280 px.
  Evidencia ficticia y límites en tareas y `docs/evidence/FEAT-014/`.
  Revisión independiente de código sin hallazgos pendientes; revisión final y cierre pendientes.

- Aprobado por el usuario el plan completo de FEAT-014 y autorizada únicamente
  la preparación de `tasks.md` desde spec y plan aprobados, sin decisiones nuevas
  ni implementación. Preparadas 44 tareas pendientes con dependencias, resultados
  observables y cobertura de CA-01–CA-12. Registradas la aprobación y la
  autorización, conservando los cambios documentales previos; actualizados
  roadmap e índices. El desglose permanece en borrador para revisión humana.
  Revisión independiente del SDD completo por `technical-reviewer` sin hallazgos,
  bloqueos ni decisiones necesarias ausentes; informe registrado en el plan.
  Comprobados formato, enlaces, dependencias, cobertura y conservación de los
  cuerpos aprobados; no se ejecutaron controles de aplicación por esta etapa
  exclusivamente documental.

- Aprobada por el usuario la especificación completa de FEAT-014 y autorizada
  únicamente la preparación del plan técnico. Consultada y confirmada antes de
  redactarlo la ampliación del perfil actual con versiones por sección,
  separadas de la secuencia del cuestionario. Preparado `plan.md` como hoja de
  ruta de persistencia/API, rutas y coordinación React, presentación y
  verificación; reglas y criterios permanecen en la spec. Plan en borrador,
  sin aprobación, tareas ni código. Conservados los cambios documentales previos.
  Revisión preliminar de `technical-reviewer` sin hallazgos, decisiones humanas
  indispensables pendientes ni redundancia sustancial. Verificados documentos,
  enlaces, conservación de los doce criterios y `git diff --check`, sin pruebas
  de aplicación por este cambio documental. Revisión SDD completa futura.

- Iniciada exclusivamente la preparación de `spec.md` de FEAT-014 — Ampliación
  del perfil personal, por solicitud del usuario. Revisadas constitución,
  features relacionadas, documentación, código y pruebas del perfil actual.
  Consultados datos nuevos, formato de profesión, entrada habitual y relación
  con la configuración inicial. El usuario confirmó solo profesión como dato
  nuevo, texto libre opcional, vista general con edición por sección y profesión
  fuera del cuestionario. Incorporadas las aclaraciones al borrador, con doce
  criterios de aceptación; aprobación completa pendiente. Actualizados roadmap
  e índices, sin plan, tareas ni código de aplicación y sin ejecutar pruebas
  de producto.

- Revisión final y cierre de FEAT-013 aprobados por el usuario: 35/35 tareas y
  fase 3 — Documentos e historial — completadas en el alcance vigente.
  Actualizados SDD, roadmap e índices. Registrada la posibilidad de ajustes
  posteriores de presentación o funcionamiento cuando el usuario los solicite;
  no se ha encargado ningún cambio concreto. Cierre documental, sin cambios de
  comportamiento ni nuevas pruebas de aplicación.

- Aprobadas por el usuario las tareas de FEAT-013 y autorizada su implementación.
  Añadidos `GET /api/history/` y `/historial`, con proyección y orden en PostgreSQL,
  páginas de veinte, fechas revisadas y enlaces a resultados y fuente. Activado
  el acceso del dashboard en escritorio/móvil y mantenido el control de sesión.
  Sin migraciones ni nuevas dependencias. Verificados 248 casos backend y 152
  frontend, controles estáticos, tipos y build; recorrido real con 41→42 confirmados,
  dos cuentas, fuente inaccesible, comparación de persistencia y teclado 360/1280 px.
  Revisión técnica y seguimiento sin hallazgos; 34/35 tareas completadas, con
  aprobación final y cierre pendientes. Evidencia en las tareas de FEAT-013.

- Aprobado por el usuario el plan completo de FEAT-013 y autorizada únicamente
  la preparación de `tasks.md` desde spec y plan aprobados, sin nuevas decisiones
  ni código. Preparadas 35 tareas pendientes, con dependencias, resultados
  observables y cobertura de CA-01–CA-12; actualizado el estado en spec, plan,
  roadmap e índices. El desglose queda en borrador; implementación sin iniciar.
  Revisión independiente del SDD completo sin hallazgos, bloqueos ni decisiones
  adicionales necesarias; informe en el plan. Comprobados siete documentos,
  222 enlaces locales, 48 anclas, 100 dependencias sin ciclos, cobertura de las
  35 tareas y conservación de los cuerpos aprobados. `git diff --check` correcto;
  sin pruebas de producto por este cambio documental.

- Aprobada por el usuario la especificación completa de FEAT-013 y autorizada
  únicamente la preparación del plan técnico de alto nivel. Consultada y
  confirmada antes de redactarlo la lectura directa de los confirmados existentes
  en PostgreSQL, sin campos precalculados ni migración de registros. Preparado
  `plan.md` con consulta en salud, API paginada y navegación React; las reglas
  y criterios permanecen en la spec. Plan en borrador, sin tareas ni código.
  Actualizados aprobación, roadmap e índices conservando los cambios previos.
  Revisión preliminar independiente del plan sin hallazgos, bloqueos ni decisiones
  adicionales indispensables; mantiene el nivel de hoja de ruta. Comprobados seis
  documentos, 214 enlaces locales, 47 anclas y `git diff --check`; sin pruebas de
  producto por este cambio documental.

- Iniciada exclusivamente la especificación de FEAT-013 — Consulta del historial
  cronológico, por solicitud del usuario. El borrador propone una entrada por
  documento con laboratorio confirmado, orden por fecha de emisión revisada,
  distinción de ausencias/conflictos, paginación y consulta de resultados y
  originales privados. Preparados doce criterios y actualizados roadmap e
  índices; aprobación pendiente, sin plan, tareas ni código de producto.
  Revisión técnica preliminar independiente sin hallazgos; registro en la spec.
  Comprobados cinco documentos, 209 enlaces locales y 46 anclas, los doce
  criterios y `git diff --check`. Sin pruebas de aplicación por el cambio
  documental; revisión del SDD completo todavía futura.

- Actualizado el roadmap por solicitud del usuario: verificada en Git la
  integración de FEAT-012 en `main` mediante PR #10, commit `5f74990`, y retirada
  esa integración de los pendientes. La especificación del historial cronológico
  se señaló como siguiente paso de la fase 3, sin iniciar entonces su preparación.
  Se conservan las aprobaciones, el cierre y las validaciones diferidas.

## 2026-11-10

- Aprobado por el usuario el resultado visual actual de FEAT-012, incluido el
  acceso circular de carga. Registrada la revisión visual y autorizados commit
  y publicación de la rama de trabajo en GitHub.

- Ajustado «Mis documentos» a petición del usuario: el acceso superior a carga
  pasa a un círculo azul con «+» centrado debajo del listado. Conserva la ruta
  de carga, nombre accesible y operación por teclado. Comprobado a 360/1280 px;
  controles frontend, 137 pruebas y build correctos en la corrida final.
  Revisión independiente focalizada sin hallazgos; aceptación visual registrada.

- Disponible para revisión del usuario un pulido visual de FEAT-012: cabecera de
  fuente compacta, metadatos/procedencia desplegables, resultados más compactos
  y confirmados legibles como texto. Se conservan los datos y operaciones del
  alcance aprobado. Controles frontend y 136 pruebas correctos; comprobación
  visual a 360/1280 px sin overflow. Revisión independiente y seguimiento de un
  hallazgo bajo de mensajes completados sin pendientes; aprobación visual del
  usuario registrada el mismo día.

- Revisión final y cierre de FEAT-012 aprobados por el usuario después de probar
  la entrega y la corrección de carga: 60/60 tareas completadas. Actualizados
  SDD, roadmap, README e índice. Se conservan evidencia y limitaciones; el
  historial cronológico sigue pendiente de especificación. Cierre documental,
  sin cambios de código ni nuevas ejecuciones de pruebas de aplicación.

- Corregida la pérdida de archivo/metadatos al volver del selector nativo de
  carga documental. Se mantiene la comprobación de sesión, se conserva en memoria
  solo la selección en curso y se descarta ante cambios de cuenta o contexto.
  Prueba con original ficticio, retorno de foco inyectado y carga HTTP correcta;
  131 pruebas frontend, controles y build correctos. Revisión independiente
  focalizada sin defectos confirmados ni bloqueos; límites registrados en tareas.

## 2026-11-09

- FEAT-012: SDD completo aprobado e implementación autorizada por el usuario.
  Integrados extractor RapidOCR aislado por socket Unix, reservas/versiones,
  salidas privadas con hashes, borradores, revisión/correcciones, descarte y
  confirmados inmutables en salud. Pantalla de revisión y consulta por documento.
  Dos corridas reales de doce casos: 12/12 cada una; 232 pruebas backend,
  124 frontend y 17 del supervisor/protocolo, controles y persistencia correctos.
  Verificados plazo real de 30 s y fallos de recursos sin publicar parciales.
  Corregida una espera asíncrona en una prueba de perfil. Documentación de módulo,
  operación y evidencia incorporadas. Revisión técnica completada, hallazgos
  resueltos y seguimiento sin pendientes; revisión final/cierre pendientes.

- Aprobado por el usuario el plan completo de FEAT-012 y autorizada exclusivamente
  la preparación de `tasks.md` desde spec y plan, sin decisiones nuevas ni código.
  Preparadas sesenta tareas pendientes con dependencias, resultados observables
  y matriz de cobertura de CA-01–CA-12. Registrados aprobación y estado en spec,
  plan, roadmap, README e índice. El desglose queda en borrador; implementación
  sin iniciar. Revisión independiente del SDD completo sin hallazgos, bloqueos
  ni decisiones adicionales indispensables; informe en el plan, sección 6.
  Comprobados siete documentos, 206 enlaces/anclas, secuencia T01–T60 pendiente,
  163 dependencias sin ciclos y matriz de los doce criterios; formato correcto
  y `git diff --check`. Sin pruebas de producto por el cambio documental.

- Confirmadas antes de redactar el plan de FEAT-012: ejecución durante la
  solicitud, contenedor extractor dedicado sin red ni acceso general a los
  datos, comunicación por socket local y una extracción simultánea con
  2 CPU/4 GiB, 300 dpi, hasta 40 megapíxeles por página rasterizada, 512 MiB
  temporales y 64 MiB de salidas. Registrados límites en la spec y preparado
  `plan.md` como hoja de ruta técnica de alto nivel: módulos, extracción aislada,
  persistencia, concurrencia/recuperación, revisión, frontend y verificación.
  Se remite a la spec para reglas y criterios, sin duplicarlos. Actualizados
  README, índice y roadmap; plan en borrador, sin tareas ni código. Revisión
  preliminar independiente sin hallazgos, bloqueos, decisiones adicionales
  indispensables ni redundancia sustancial con la spec. Registrados resultado,
  límites y verificaciones futuras del ciclo del servicio en el plan. Comprobados
  seis documentos, 200 enlaces/anclas y `git diff --check`; sin pruebas de producto
  por tratarse de preparación documental.

- Aprobada por el usuario la especificación completa de FEAT-012, incluidos
  RapidOCR local, máximo de 30 segundos y doce criterios. Autorizada únicamente
  la preparación de `plan.md` como hoja de ruta técnica de alto nivel, sin
  redundancia con la spec y con consultas previas sobre decisiones relevantes.
  Registrados aprobación y alcance en spec, roadmap, README e índice. Todavía
  sin plan, tareas, instalación de dependencias ni implementación.

- Iniciada exclusivamente la especificación de FEAT-012 — Extracción de
  laboratorio y revisión del titular. Confirmados por el usuario inicio manual
  desde el detalle de cualquier categoría, consulta del resultado por documento
  y confirmados sin edición ni reprocesamiento, con reintentos de fallos y sustitución explícita
  de borradores. Historial cronológico para otra feature. El borrador propone
  adoptar localmente la alternativa RapidOCR evaluada, conservar procedencia y
  separar extracción, revisión y confirmación. Actualizados roadmap, README e
  índice. Revisión preliminar independiente sin hallazgos confirmados: expuso la
  exclusión por categoría inmutable y el usuario resolvió habilitar el botón
  en cualquier categoría, sin ampliar el contenido extraíble. Seguimiento
  independiente sin hallazgos pendientes. Comprobados cinco documentos, 194
  enlaces/anclas, doce criterios y `git diff --check`; sin pruebas de aplicación
  por el cambio documental. Spec pendiente de aprobación; sin plan, tareas,
  dependencias ni código.

- Autorizados por el usuario los commits y su publicación en GitHub para la rama
  codex/FEAT-011-evaluacion-motores-extraccion. Separado el cierre documental
  previo de FEAT-010 (7631b9a) de la herramienta OCR de FEAT-011 (2249a1b) y de
  su documentación/evidencia compactada. Revisados índices, formato, enlaces e
  identidades de artefactos; sin cambios de código ni repetición de motores.
  Se conserva el cierre aprobado; integración en main y despliegue fuera de
  esta autorización. Registro en tareas de FEAT-011, sección 19.

- Compactación de evidencia de FEAT-011 autorizada por el usuario. Guardados
  2.008 archivos de corridas y cinco textos anteriores en ZIP de 4.910.340 bytes,
  con manifiesto SHA-256, índice y 35 resúmenes idénticos para consulta directa.
  Verificados todos los miembros, reconstrucción determinista y restauración
  completa; código, conjunto y resultados intactos. Corridas descomprimidas
  locales ignoradas por Git; enlaces actualizados y ZIP declarado binario.
  Cambios visibles reducidos de 2.044 a 75. Cierre y 49/49 tareas conservados;
  sin cambios al producto, reglas de evaluación, commits o publicación.

- Confirmadas por el usuario la revisión humana completa y la aprobación final
  de FEAT-011 con «ok, aprobado y revision completa». Registrados 17 mapas
  confirmados y 72 correspondencias en la copia derivada; recalculados seis
  informes sin repetir OCR ni cambiar pares, predicciones o métricas. Resultado
  final: RapidOCR 36/36 estrictos, Tesseract 24/36; evidencia provisional íntegra.
  Verificados hashes de código/conjunto/ejecuciones/artefactos y equivalencia
  de casos/agrupaciones. Informe final, guía, SDD, roadmap e índices actualizados.
  Completadas T41/T42/T44/T49: 49/49 tareas; FEAT-011 cerrada el 2026-11-09.
  La integración del motor corresponde a otra feature. Sin cambios de código,
  dependencias, commits, publicación, integración de ramas o despliegue.

- Disponible la implementación separada de FEAT-011 y su comparación provisional.
  Fijados Python/uv, dependencias, Tesseract compilado, modelos/diccionario,
  snapshot nativo e imagen, sin cambiar producto. Pasan 34 pruebas y Ruff;
  comprobados aislamiento, tiempo agotado con descendiente, salida parcial y
  recogida. Cuatro hallazgos medios independientes corregidos con regresiones;
  local-v1 conservada y 72 intentos repetidos con local-v2, sin errores técnicos.
  Cálculo provisional: RapidOCR 36/36 estrictos frente a Tesseract 24/36;
  máximos 7,033/1,462 s. Inspeccionadas por IA 18 superposiciones/17 salidas
  únicas; auditadas 78 páginas/3.003 regiones y conservación del conjunto.
  Guía, seis informes, crudas, predicciones y correspondencias disponibles.
  Revisión independiente final sin defectos técnicos pendientes; preparada copia
  derivada con mapas draft y destinos libres para revisión humana y recálculo
  sin sobrescritura. 45 tareas completadas; T41/T42/T44/T49 pendientes.
  Pendientes revisión humana de correspondencias exigida por plan, conclusiones
  definitivas y aprobación final. Sin adoptar motor, integrar ni cerrar feature.

- Aprobadas las tareas de FEAT-011 y autorizada su implementación por el usuario.
  Registrado el inicio en SDD, roadmap, README e índice, conservando el cierre
  de FEAT-010 y todos los cambios previos. Revisión final y cierre pendientes.

## 2026-11-08

- Aprobado por el usuario el plan completo de FEAT-011 y autorizada exclusivamente
  la preparación de `tasks.md` desde spec y plan. Preparadas 49 tareas pendientes,
  ordenadas por dependencias y con resultados observables y cobertura de los diez
  criterios, sin decisiones nuevas. Actualizados spec, plan, roadmap, README e
  índice. Las tareas quedan en borrador; sin código, instalaciones ni ejecución.
  Revisión independiente del SDD completo sin hallazgos, bloqueos ni decisiones
  adicionales necesarias; informe en el plan. Verificados diez documentos,
  213 enlaces/anclas locales, formato, secuencia T01–T49, 114 dependencias sin
  ciclos y matriz con todas las tareas relacionadas a los diez criterios.
  `git diff --check` correcto; sin pruebas de aplicación por el cambio documental.

- Confirmadas las decisiones técnicas de FEAT-011 antes de redactar el plan:
  Tesseract frente a RapidOCR con lectura directa de PDF con texto y reglas
  compartidas; entorno Docker con proyecto uv y lockfile propios; 2 CPU y 4 GiB
  por ejecución. Preparado `plan.md` como hoja de ruta técnica de alto nivel,
  con dependencias seleccionadas documentalmente, aislamiento y evaluación
  trazable, remitiendo a la spec para reglas y criterios. Plan en borrador;
  sin tareas, código, instalaciones ni evaluación ejecutada.
  Revisión preliminar independiente sin hallazgos, bloqueos, decisiones
  adicionales indispensables ni redundancia sustancial con la spec. Verificados
  nueve documentos, 207 enlaces/anclas locales, estados y alcance documental;
  `git diff --check` correcto. La revisión del SDD completo corresponde después.

- Aprobada por el usuario la especificación completa de FEAT-011, incluidos
  protocolo y umbrales, y autorizada exclusivamente la preparación de `plan.md`
  como hoja de ruta técnica de alto nivel. Planteadas consultas sobre herramientas,
  aislamiento de dependencias y recursos antes de redactarlo. Actualizados spec,
  roadmap, README e índice. Sin plan, tareas, código ni ejecución de motores.

- Iniciada por solicitud del usuario exclusivamente la especificación de
  FEAT-011 — Evaluación local de herramientas de extracción de laboratorio.
  Confirmadas herramientas locales sin envío de archivos a terceros. El borrador
  propone comparar dos alternativas sobre los doce casos de FEAT-010, con
  protocolo, umbrales y recomendación verificables, incluida la conclusión de
  que ninguna cumple. Actualizados roadmap, README e índice. La spec está
  pendiente de aprobación; sin plan, tareas, dependencias o motores ejecutados.
  Revisión técnica preliminar independiente sin hallazgos ni bloqueos; informe
  y límites en la spec. Comprobados ocho documentos y 201 enlaces/anclas locales,
  formato, criterios y alcance de archivos; `git diff --check` correcto.

- Aprobadas por el usuario la revisión final y el cierre de FEAT-010 con
  «aprueba el cierre de feat10». Completada T39: 39 tareas de 39. Actualizados
  SDD, roadmap, README e índice; conservadas la evidencia de las 13 pruebas,
  reproducibilidad y revisión técnica sin hallazgos y sus límites. La
  implementación ya está integrada en `main` mediante PR #8 según el historial
  Git local. Sin cambios de código ni repetición de suites por este cierre
  documental; no se inicia otra feature ni se realizan commits o publicación.

- Autorizados por el usuario los commits de FEAT-010 y su publicación en la rama
  de trabajo de GitHub. Se conserva la revisión final y el cierre pendientes;
  la integración en `main` requiere autorización separada. Registro en tareas,
  sección 14. Comprobados diff, enlaces e identidad de los artefactos antes de
  versionar, sin repetir suites por esta operación. Declarados los PDF como
  binarios en Git para preservar sus bytes y evitar normalización de finales de línea.

- El usuario aprobó las tareas de FEAT-010 y autorizó implementar. Preparados doce
  documentos ficticios de laboratorio, doce referencias con procedencia y trece
  capturas de revisión visual, catálogo con hashes y familias, guía de comparación
  y plantilla de informe futuro sin resultados de motor. Incorporadas herramientas
  locales separadas de Django y ReportLab 5.1.0 solo en desarrollo, con lockfile.
  Pasan verificador, 13 pruebas de integridad y Ruff; instalación limpia y dos
  generaciones idénticas byte a byte. Ejecución final sin red, credenciales ni
  volúmenes de aplicación. Sin cambios de producto ni motor. Evidencia, corrección
  estructural de PDF y límites en tareas. Revisión técnica independiente sin
  hallazgos ni evidencia pendiente; revisión final y cierre pendientes.

## 2026-11-07

- Aprobado por el usuario el plan de FEAT-010 y autorizada exclusivamente la
  preparación de `tasks.md` desde spec y plan aprobados. Preparadas 39 tareas
  pendientes, ordenadas por dependencias, con resultados observables y cobertura
  de los diez criterios, sin decisiones nuevas. Las tareas están en borrador para
  aprobación humana; no se instala ni implementa código ni se generan archivos
  de evaluación. Actualizados estados y referencias documentales.
  Revisión independiente del SDD completo sin hallazgos demostrables, bloqueos
  ni decisiones adicionales necesarias; registro en el plan. Comprobados formato,
  enlaces, secuencia, dependencias y cobertura documental; sin pruebas de aplicación.

- Aprobada por el usuario la especificación completa de FEAT-010 y autorizada
  exclusivamente la preparación de su plan técnico de alto nivel. Antes de
  redactarlo confirmó generación reproducible con scripts Python locales y
  ReportLab solo como dependencia de desarrollo, sin servicios externos.
  Preparado `plan.md` en borrador con organización del conjunto, generación,
  referencias revisadas y verificación, sin repetir el catálogo de campos,
  casos o métricas de la spec. No se generan tareas ni se instala o implementa
  código; la aprobación del plan sigue pendiente.
  Verificados seis documentos, 163 enlaces locales/anclas, formato y diff;
  revisión preliminar independiente sin hallazgos demostrables ni redundancia
  sustancial. No sustituye la revisión posterior del SDD completo.

- Iniciada por solicitud del usuario la especificación de FEAT-010 — Preparación
  de la evaluación de extracción. Confirmados preparar la evaluación antes de
  motor e integración y comenzar por exámenes de laboratorio. El borrador propone
  doce archivos ficticios, campos esperados con procedencia y reglas de comparación;
  esas propuestas requieren aprobación del documento completo. Actualizados estado
  e índices, sin plan, tareas, archivos generados ni cambios en la aplicación.
  Verificados cinco documentos, 154 enlaces locales/anclas, formato y diff;
  revisión preliminar independiente sin hallazgos demostrables ni bloqueos, con
  dos precisiones opcionales incorporadas. No sustituye la revisión del SDD completo.

- Autorizados por el usuario los commits de FEAT-009 y su publicación en la rama
  de trabajo de GitHub, conservando el cierre aprobado. El registro está en
  tareas, sección 17; la integración en `main` mantiene su autorización separada.

- Aprobadas por el usuario la revisión final y el cierre de FEAT-009 — Documentos
  personales. Actualizados SDD, roadmap, README, índice y documentación del módulo.
  Conservados los resultados de 163 pruebas backend y 109 frontend, la revisión
  técnica sin hallazgos y los límites diferidos. Sin cambios de código ni
  repetición de suites por este cierre documental; sin publicación o integración.

- Aprobadas por el usuario las tareas e implementación de FEAT-009. Incorporados
  carga, listado paginado, detalle y descarga privada de PDF/JPEG/PNG; validación
  en proceso acotado con Pillow 13.0.0 y pypdf 7.0.0, storage privado y migración
  aditiva. Repetición por titular/contenido, comparación de bytes, reservas con
  vencimiento y comando de diagnóstico/reconciliación sin borrado. Integrados
  rutas y accesos del dashboard, CSRF, resultados inciertos y contexto de sesión.
  Pasan 163 pruebas backend y 109 frontend, controles, copia limpia y recorrido
  real a 360/1280 px. Verificados originales idénticos y persistencia al recrear
  servicios; evidencia y límites en tareas. Revisión final del usuario pendiente.

- Aprobado expresamente por el usuario el plan de FEAT-009 y preparado
  `tasks.md` exclusivamente desde spec y plan aprobados: 52 tareas pendientes,
  pequeñas y ordenadas, con resultados observables, dependencias y cobertura
  de los trece criterios. No se introducen decisiones nuevas ni se implementa
  código. Las tareas quedan en borrador para revisión humana. Revisión técnica
  independiente del SDD completo sin hallazgos, bloqueos ni decisiones adicionales
  necesarias; informe en el plan. Comprobados siete documentos, 153 enlaces
  locales/anclas, tareas y dependencias sin ciclos y cobertura de los criterios,
  sin incidencias; sin pruebas de aplicación ni cambios de fuentes o lockfiles.

- Confirmadas las tres decisiones técnicas consultadas para FEAT-009: validación
  local síncrona con Pillow/pypdf en proceso separado, límites de píxeles,
  páginas, tiempo y memoria, y recuperación bajo demanda. Preparado `plan.md`
  como hoja de ruta técnica de persistencia, validación, guardado, API, interfaz
  y verificación, sin duplicar reglas de la spec. Seleccionadas Pillow 13.0.0 y
  pypdf 7.0.0 por consulta oficial; sin instalación ni cambios de lockfiles.
  Aclaraciones registradas en la spec sin aprobar el plan. Plan en borrador;
  sin tareas ni código. Revisión preliminar independiente sin hallazgos,
  redundancia sustancial con la spec ni nuevas decisiones necesarias. Comprobados
  seis documentos, 146 enlaces locales/anclas, criterios, formato y diff, sin
  incidencias. Sin pruebas de aplicación; revisión SDD completa pendiente.

- Aprobada expresamente por el usuario la especificación completa de FEAT-009 y
  autorizada la preparación exclusiva de su plan técnico de alto nivel, con
  consultas previas de decisiones técnicas relevantes. Registrada la aprobación
  en la spec y actualizado el estado en roadmap e índices. Planteadas consultas
  sobre bibliotecas y ejecución de validación, límites de recursos y recuperación
  de cargas interrumpidas. El plan no se redacta mientras se esperan respuestas;
  no se generan tareas ni código.

- Preparada por solicitud del usuario la especificación en borrador de FEAT-009,
  Documentos personales: carga, listado, detalle y descarga privada, con reglas
  propuestas de validación, permisos, guardado y recuperación y trece criterios
  de aceptación. Confirmado mostrar el documento existente al repetir el mismo
  archivo en la cuenta, conservando sus datos, y dejar edición y eliminación
  para después. El resto del documento queda pendiente de aprobación.
  Actualizados roadmap e índices; sin plan, tareas ni implementación. Revisión
  técnica preliminar del borrador sin hallazgos ni bloqueos, sin sustituir la
  futura revisión SDD completa. Comprobados cinco documentos, 138 enlaces
  locales/anclas y diff, sin incidencias; sin pruebas de aplicación.

## 2026-11-04

- Cerradas FEAT-007 (diseño visual del login) y FEAT-008 (diseño visual de creación
  de cuenta) por aprobación final expresa del usuario: «marca como completadas
  las features». Actualizados especificaciones, tareas, roadmap, README e índice
  documental. Se conservan controles, evidencia, revisiones técnicas sin hallazgos
  pendientes y límites de compatibilidad; no se repiten suites por este cierre
  documental. No se realizan commits, integración, publicación ni despliegue,
  y no se inicia otra feature.

- Implementada FEAT-008 tras la aprobación de tareas y autorización del usuario:
  registro e ingreso comparten `AccessLayout` y estilos acotados, con la ayuda y
  los estados existentes. Sin cambios de lógica de acceso, backend o dependencias.
  Pasan controles, 91 pruebas y build; recorridos con API real y estados controlados
  a 360/1280 px en desarrollo y preview. Corregida una espera en una prueba de
  perfil que consultaba el enlace antes de terminar la carga. Capturas y límites
  en tareas. Revisión técnica con una observación baja de evidencia de correo
  duplicado: repetida con API real y revisada de nuevo, sin hallazgos pendientes
  ni bloqueos. Resultado entregado para revisión final del usuario; cierre pendiente.

- Registrada la aprobación del plan de FEAT-008 y preparadas 32 tareas pequeñas,
  ordenadas y verificables desde spec y plan, con resultados observables,
  dependencias y cobertura de los ocho criterios. Sin decisiones nuevas;
  revisión independiente del SDD completo sin hallazgos ni bloqueos, registrada
  en el plan. Tareas en borrador, sin implementación autorizada ni iniciada.
  Comprobados formato, referencias, dependencias y cobertura documental;
  sin ejecución de pruebas de aplicación.

- Registrada la aprobación de la especificación de FEAT-008 y preparado su
  plan técnico de alto nivel: contenedor compartido de acceso, integración por
  ruta y estados, adaptación del registro y verificación. Sin decisiones técnicas
  relevantes pendientes de consulta. Revisión preliminar independiente sin
  hallazgos ni redundancia sustancial; no sustituye la revisión del SDD completo.
  Plan en borrador, sin tareas ni código.

- Preparada la especificación en borrador de FEAT-008 para aplicar el estilo
  del login a la creación de cuenta. Conserva campos, validación, ayuda,
  estados y navegación actuales; incluye criterios visuales y de regresión.
  Roadmap actualizado. Sin plan, tareas ni cambios de implementación;
  FEAT-007 conserva pendiente su revisión final.

- Registrada la aprobación de tareas e implementación de FEAT-007. Login
  adaptable con marca, K2D y valores compartidos con dashboard, panel azul y
  estados integrados, conservando formulario y coordinación de sesión.
  Registro, perfil y dashboard mantienen su presentación. Pasan lint, formato,
  TypeScript, 87 pruebas y build; revisión en navegador a 360/1280 px en
  desarrollo y preview, API real y estados controlados, con capturas y límites
  registrados en tareas. Revisión técnica independiente sin hallazgos ni bloqueos;
  resultado entregado para revisión final del usuario, cierre pendiente.

- Registrada la aprobación del plan de FEAT-007 y preparadas 29 tareas pequeñas,
  ordenadas y verificables desde spec y plan aprobados, con resultados observables,
  dependencias y cobertura de los ocho criterios. Sin decisiones nuevas;
  revisión independiente del SDD completo sin hallazgos ni bloqueos, registrada
  en el plan. Tareas en borrador e implementación no autorizada ni iniciada.
  Comprobados formato, referencias, dependencias y cobertura documental;
  sin ejecución de pruebas de aplicación.

- Registrada la aprobación de la especificación de FEAT-007 y preparado su
  plan técnico de alto nivel: base visual mínima compartida, contenedor por
  ruta, presentación del formulario e integración y evidencia. No se identificaron
  decisiones técnicas relevantes pendientes de consulta. Revisión preliminar
  independiente del plan sin hallazgos ni redundancia sustancial; no sustituye
  la revisión del futuro SDD completo. Plan en borrador; sin `tasks.md`,
  implementación ni nuevas dependencias.

- Preparada la especificación de FEAT-007 para probar el estilo del dashboard
  implementado en la pantalla de ingreso. Propuesta visual limitada al login,
  con estados y accesibilidad existentes, y revisión futura en navegador.
  Actualizado el roadmap. Especificación en borrador; sin plan, tareas ni
  implementación autorizados. Conservados los cambios documentales previos
  sobre el enfoque visual del 2026-11-03.

## 2026-11-03

- Registrado el acuerdo de trabajar las pantallas directamente en el proyecto,
  usando el dashboard implementado de FEAT-006 como referencia visual y revisión
  en navegador. Figma queda de lado por ahora. Actualizados stack y roadmap;
  sin elegir la siguiente pantalla ni iniciar SDD o implementación de otra feature.

- Registrada la aprobación final del usuario y el cierre de FEAT-006. Actualizados
  SDD, roadmap e índices; seis features completadas. Se conserva la evidencia de
  83 pruebas frontend, 114 backend, controles, copia limpia y revisión técnica
  independiente sin hallazgos. Sin cambios de código ni repetición de suites por
  el cierre documental. Autorizados commits y publicación de la rama en GitHub;
  integración y despliegue requieren su autorización correspondiente.

- Implementado el dashboard de FEAT-006 tras resolver el acceso a Figma y obtener
  contexto, captura y recursos originales. Inicio amplio, resumen propio y estados
  declarados, indicador de medicamentos, recordatorio voluntario, edición mediante
  perfil y paneles futuros «Próximamente». Menú móvil nativo con ciclo de foco,
  Escape y limpieza al navegar, revalidar o ampliar. Reforzada la asociación del
  perfil a la sesión vigente. Sin cambios backend, dependencias ni lockfiles.
  Pasan lint/formato/tipos, 83 pruebas frontend, build, 114 backend y copia limpia;
  recorridos integrados en desarrollo/preview, contenido máximo a 360/1280 px,
  recursos y recuperación tras fallo real comprobados. Funcionamiento, inventario,
  capturas y evidencia documentados. Revisión técnica independiente sin hallazgos;
  revisión final y cierre humano pendientes.

- Aprobadas por el usuario las tareas de FEAT-006 y autorizadas implementación
  y verificación. Registrada la aprobación en el SDD y actualizados roadmap,
  README e índice; creada la rama `codex/FEAT-006-dashboard-inicio`, conservando
  cambios previos. Contexto detallado y captura de Figma rechazados por falta
  de acceso de edición; comprobada la identidad del conector y registrado el
  impedimento de T01 en tareas. La continuación conserva la autorización y
  requiere resolver ese prerrequisito. Sin dashboard implementado, suites ni
  builds por este avance documental y de acceso.

- Aprobado expresamente el plan de FEAT-006 y autorizada la preparación exclusiva
  de `tasks.md` desde spec y plan. Preparadas 38 tareas pendientes, con resultados
  observables, dependencias anteriores y cobertura de doce criterios, sin
  decisiones nuevas. Actualizados SDD, roadmap e índices; tareas en borrador,
  sin implementación autorizada. El acceso detallado a Figma permanece como
  prerrequisito del trabajo visual, sin presentarlo como realizado.
  Revisión independiente del SDD completo sin hallazgos ni decisiones nuevas
  necesarias; informe registrado en el plan. Verificados formato, enlaces,
  dependencias sin ciclos y cobertura; sin pruebas de aplicación por esta etapa.

- Aprobada expresamente la especificación completa de FEAT-006 y autorizada
  exclusivamente la preparación del plan técnico de alto nivel, previa consulta
  de decisiones relevantes. El usuario confirmó reutilizar la API del perfil sin
  endpoint nuevo ni cambios de base de datos y panel lateral superpuesto en móvil.
  Preparado `plan.md` en borrador con límites de presentación, integración,
  adaptación, recursos y verificación, sin repetir el catálogo de producto.
  Registrada la aprobación y actualizados estados y referencias. Sin tareas,
  implementación ni dependencias nuevas; acceso detallado a Figma pendiente.
  Revisión técnica independiente acotada sin hallazgos, redundancia sustancial
  ni decisiones adicionales necesarias; informe en el plan. Comprobados formato,
  205 enlaces locales/anclas y diff; sin pruebas de aplicación por esta preparación.

- Aceptadas por el usuario las seis propuestas de contenido e interacción de
  FEAT-006: campos del resumen sin nacimiento/edad, tres entradas por sección,
  recuento de medicamentos declarados, edición mediante `/perfil`, recordatorio
  según estado del recorrido y diseño aplicado al dashboard. Registradas como
  aclaraciones confirmadas, manteniendo la spec completa en borrador y sin
  autorizar plan, tareas ni implementación.

- Iniciada por solicitud del usuario la especificación de FEAT-006, dashboard
  de inicio. Revisado en lectura el frame «MacBook Air - 1» de Figma; confirmados
  máxima fidelidad visual con adaptación de contenido/tamaño y conservación
  de funciones futuras como «Próximamente», sin datos ni acciones ficticias.
  Preparado solo `spec.md` en borrador con resumen propio, navegación, estados
  y criterios propuestos. Actualizados roadmap e índices, sin plan, tareas ni
  implementación autorizada. La extracción detallada por el conector Figma
  sigue limitada por permisos; la inspección visual no acredita sus recursos.

- Registrada la aprobación final del usuario y el cierre de FEAT-004 y FEAT-005.
  Conservadas las revisiones técnicas sin hallazgos pendientes y la evidencia
  existente: FEAT-004, 34 pruebas frontend y 68 backend; FEAT-005, 114 backend
  y 63 frontend, con controles y copia limpia. Actualizados roadmap, SDD,
  README, índice y guías. Windows, matriz real y restauración bfcache no
  acreditada conservan sus limitaciones. Sin cambios de código ni repetición
  de suites por este cierre documental; no se inicia otra feature.

- Reorganizado el roadmap con vista general y desglose por fases: objetivo,
  estado, dependencias y pendientes. Sustituido el historial repetido de
  aprobaciones por resúmenes y enlaces al SDD; conservados orden, acuerdos,
  estados y validaciones diferidas. Actualizado el enlace de FEAT-001 a la
  fase de fundación técnica. Cambio documental, sin iniciar otra feature.

## 2026-11-02

- Aprobadas las tareas de FEAT-005 y autorizada su implementación. Incorporados
  módulos de perfil/salud, migraciones aditivas, API privada, guardados atómicos
  por paso, ofrecimiento único y control de concurrencia. Cuestionario y revisión
  en español, con datos declarados, omisión y reanudación, cambios pendientes y
  coordinación con sesión/CSRF. Sin dependencias nuevas ni cambios de lockfiles.
  Pasan 114 pruebas backend y 63 frontend, controles y copia limpia aislada.
  Revisión técnica independiente detectó dos fallos medios de ofrecimiento y un
  caso residual entre cuentas; reproducidos, corregidos y revisados sin hallazgos
  pendientes. Evidencia y límites en tareas; revisión final humana pendiente.


- Aprobado el plan completo de FEAT-005 y autorizada la preparación exclusiva
  de `tasks.md` desde spec y plan aprobados. Preparadas 47 tareas pendientes,
  ordenadas por dependencias, con resultados observables y cobertura de los
  catorce criterios. No se identificaron decisiones adicionales necesarias
  para el desglose. Tareas en borrador para revisión, sin código implementado
  ni autorización de implementación; actualizados los estados y referencias.
  Revisión independiente del SDD completo sin hallazgos ni decisiones nuevas
  necesarias. Precisado solapamiento controlado en pruebas de concurrencia como
  mejora de verificación. Comprobados ocho documentos, 99 enlaces/anclas, 47
  tareas pendientes con resultados y dependencias sin ciclos y catorce criterios;
  sin pruebas de aplicación por esta preparación documental.

- Aprobada la especificación completa de FEAT-005 y autorizada exclusivamente
  la preparación de `plan.md`, con consulta técnica previa y sin redundancia
  con la spec. Consultados y confirmados registros relacionados en PostgreSQL
  para listas y control de versiones por paso. Preparado plan de alto nivel
  con límites modulares, persistencia, coordinación transaccional, API privada,
  integración de sesión/navegación y verificación. Plan en borrador, sin tareas,
  código, dependencias ni migraciones ejecutadas. Actualizadas las fuentes de
  estado conservando FEAT-005 pendiente de implementación.
  Revisión independiente acotada del plan sin hallazgos ni redundancia sustancial
  con la spec. Verificados siete documentos, 92 enlaces/anclas y catorce criterios;
  solo spec y plan en la feature. Sin controles de aplicación por este cambio
  documental; se conserva la futura revisión del SDD completo.

- Aceptadas por el usuario las propuestas de guardado por paso, conservación
  de avances, límites, privacidad inicial y reanudación en el siguiente paso
  al último guardado. Aclarado el ofrecimiento automático solo al primer ingreso:
  omitir no vuelve a abrir el cuestionario; un mensaje del futuro dashboard
  permitirá completar el perfil. Registradas estas aceptaciones parciales en
  FEAT-005 y fuentes relacionadas, sin aprobar la spec completa ni avanzar de
  etapa. Sustituida la propuesta anterior de repetir el ofrecimiento hasta
  guardar u omitir; la presentación se registra por cuenta, separada de respuestas.
  Revisión independiente acotada sin hallazgos pendientes; seis documentos,
  84 enlaces/anclas y catorce criterios comprobados. Sin pruebas de aplicación.

- El usuario confirma separar el dashboard principal en una feature futura.
  Ajustados FEAT-005 y sus referencias a configuración inicial del perfil:
  conserva cuestionario, revisión, edición y acceso mínimo desde el inicio
  básico; retira tarjetas y cálculo/presentación de edad. No se crea otra feature
  ni se asigna identificador al dashboard. Precisadas como propuestas las reglas
  de guardado por paso, salto sin borrado, cambios pendientes, finalización y
  reanudación. La especificación completa y el guardado no se aprueban por
  inferencia de esta separación.
  Revisión independiente acotada sin hallazgos pendientes; seis documentos,
  84 enlaces/anclas y catorce criterios comprobados, sin pruebas de aplicación.

- El usuario acepta la propuesta de preguntas y presentación amigable de
  FEAT-005: incorporados nacimiento y grupo sanguíneo opcionales, preguntas
  independientes para medicamentos y otras terapias, bienvenida, ayudas y
  acciones para volver, guardar u omitir. Cirugías y contacto de emergencia
  permanecen fuera de esta feature. Actualizados catálogo, criterios y fuentes
  de referencia; validaciones y reglas restantes siguen en borrador, sin
  aprobación completa ni autorización de plan, tareas o implementación.
  Verificados seis documentos, 84 enlaces/anclas y catorce criterios; revisión
  independiente adicional sin hallazgos pendientes en el alcance ajustado.
  Sin pruebas de aplicación por cambio documental.

- Confirmado por el usuario que todas las preguntas de FEAT-005 deben presentarse
  de forma amigable. Registrado el requisito en su especificación, con propuestas
  de lenguaje cotidiano, ayudas breves, un tema por pantalla y opciones claras
  para responder después. No se aprueban nuevos campos ni el borrador completo.

- Por solicitud del usuario, iniciada la especificación de FEAT-005 para
  configurar perfil y resumen propio siguiendo el recorrido posterior al
  registro. Confirmados nombre para mostrar y posibilidad de omitir y completar
  después. Preparado exclusivamente `spec.md` en borrador: cuestionario, panel,
  estados de respuesta, guardado, privacidad y criterios propuestos. El alcance
  restante y su prioridad frente a documentos requieren aprobación; no se crean
  plan, tareas ni implementación. Registradas las confirmaciones en la misión
  y la preparación en roadmap, README e índice. Se constata FEAT-004 integrada
  en `main` mediante PR #3, conservando su revisión final pendiente.
- Verificados seis documentos y 84 enlaces locales/anclas, doce criterios y
  etapa exclusivamente de especificación. Revisión independiente acotada del
  borrador: corregida ambigüedad del abandono antes del primer guardado; nueva
  revisión confirma la observación resuelta, sin hallazgos pendientes. No
  sustituye la futura revisión SDD completa ni la aprobación humana. Sin
  pruebas de aplicación por cambio documental.

## 2026-11-01

- Autorizados por el usuario los commits pendientes y su publicación en la rama
  de trabajo de GitHub. Se conservan la revisión final pendiente de FEAT-004 y
  los límites de verificación; la autorización no incluye integración en main.

- Implementada FEAT-004 con React Router 8.5.1, rutas de acceso e inicio,
  página no encontrada, redirecciones con reemplazo y foco/títulos por pantalla.
  Extraído el coordinador persistente de sesión, bloqueo de escritura y
  reconciliación tras abandonar operaciones; retirada síncrona de identidad al
  ocultar/abandonar página y revalidación al recuperar. Sin cambios de API o datos.
- Incorporada resolución HTML controlada en Vite y preview, conservando proxy,
  HMR y errores de API/archivos. Pasan 34 pruebas frontend, 68 backend y controles;
  recorridos reales y copia limpia aislada en macOS, 68 comprobaciones HTTP en
  cada entorno y revisión adaptable a 360/1280 px. Evidencia y límites en tareas,
  incluida caché de navegación no acreditada. Corregida carrera de recuperación
  obsoleta detectada en revisión, con tres regresiones adicionales y nueva revisión
  técnica sin hallazgos pendientes. Revisión final humana pendiente.

- Aprobadas las tareas y autorizada la implementación de FEAT-004 por el usuario.
  Registrada la aprobación del 2026-11-01; navegación pasa a en progreso, sin
  aprobación final ni cierre.

- Aprobado expresamente por el usuario el plan completo de FEAT-004 y autorizada
  la preparación de tareas. Creado `tasks.md` exclusivamente desde spec y plan:
  31 tareas pendientes con resultados observables, dependencias y cobertura de
  los diez criterios de aceptación. Actualizados estados y referencias, incluida
  la selección técnica ya aprobada. El desglose requiere aprobación humana;
  no se instalan dependencias ni se implementa código. Revisión independiente
  del diseño SDD completo sin hallazgos ni bloqueos identificados, registrada en
  el plan. Verificados catorce documentos, 158 enlaces/anclas, secuencia y
  dependencias de tareas y trazabilidad de criterios; sin pruebas de aplicación.

- Aprobada expresamente por el usuario la especificación completa de FEAT-004 y
  autorizada la preparación de su plan. Preparado `plan.md` como borrador de
  alto nivel: propone React Router 8.5.1 declarativo, coordinación de sesión y
  escrituras pendientes, recuperación de página y resolución HTML separada de
  API/archivos en desarrollo y preview. Selección contrastada con documentación
  oficial y versiones existentes, sin acreditar instalación ni ejecución.
  Actualizados estados y referencias; plan pendiente de aprobación, sin tareas,
  dependencias instaladas ni código implementado. Verificados trece documentos
  y 133 enlaces locales/anclas; revisión técnica independiente acotada del plan
  sin hallazgos ni bloqueos identificados, registrada en ese documento.

- Por solicitud del usuario, navegación por rutas queda como FEAT-004. Renombrados
  directorio y referencias; retirado el borrador previo de documentos, que se
  planificará cuando corresponda y no recibe otro identificador ahora. Conservadas
  en la misión las confirmaciones de formatos, tamaño y metadatos del 2026-10-31.
  FEAT-003 conserva su cierre; la spec de navegación sigue en borrador y no hay
  plan, tareas ni implementación autorizados. Las entradas siguientes describen
  los pasos previos a esta reorganización.
  Verificados doce documentos y 124 enlaces locales/anclas; revisión independiente
  de la reorganización sin hallazgos ni bloqueos identificados. Rama local
  renombrada a `codex/FEAT-004-navegacion-rutas`, sin commits ni integración nuevos.

- Confirmada por el usuario la navegación por rutas para la aplicación.
  Registrados contexto y límites en ADR-001 y dirección en arquitectura y stack,
  sin elegir biblioteca ni modificar versiones. Preparada especificación de
  navegación con rutas de acceso e inicio básico propuestas, enlaces directos,
  historial, sesión, errores y criterios de aceptación. El borrador completo
  no está aprobado y no autoriza plan, tareas o implementación.
- Reordenada inicialmente la preparación para definir navegación antes de
  implementar documentos, conservando entonces su borrador y numeración provisional.
  FEAT-003 conserva su cierre. Actualizados roadmap, README e índice; el código
  sigue usando una sola URL y no se ejecutan pruebas de aplicación por este
  cambio documental. Verificados doce documentos y 135 enlaces locales/anclas;
  revisión técnica independiente acotada sin hallazgos ni bloqueos identificados,
  registrada en la spec de navegación. No sustituye la revisión posterior del SDD completo.

## 2026-10-31

- Aprobado por el usuario el resultado y cierre de FEAT-003 en su alcance
  ajustado. Conservadas evidencia de 68 pruebas backend, 10 frontend, controles
  y revisión técnica sin bloqueos; CA-14 y T38–T42 permanecen fuera del cierre
  y sin realizar. Actualizados SDD, roadmap, README e índice. No se repiten
  pruebas por el cierre documental.
- Iniciado por solicitud del usuario un borrador con numeración provisional de carga,
  listado y descarga de documentos privados propios. Documento en borrador,
  con PDF/JPG/PNG, un archivo por envío de hasta 10 MiB, título, categoría y
  fecha opcional confirmados por el usuario. Las demás propuestas, incluido el
  tratamiento de cargas repetidas, siguen para revisión. No se preparan plan
  ni tareas ni se implementa código. Precisada en stack la validación general
  diferida ya aprobada, sin cambiar tecnologías ni versiones. Verificados nueve
  documentos y 106 enlaces locales/anclas; revisión independiente acotada del
  cierre y borrador sin hallazgos, sin sustituir la futura revisión SDD completa.
  Ese borrador se retiró el 2026-11-01 para planificar documentos más adelante;
  las confirmaciones parciales se conservan en la misión.

- Por decisión del usuario, Windows/PowerShell y la matriz real de navegadores
  de escritorio, Android e iPhone dejan de ser requisitos de cierre de FEAT-003
  y de avance de desarrollo. Se conservan como validación diferida en el roadmap
  y T38–T42, sin marcarlas realizadas ni acreditar compatibilidad completa.
  Ajustados spec, plan y tareas: CA-12 y CA-13 se limitan al entorno macOS
  comprobado, CA-14 queda fuera del cierre con su identificador reservado y
  T43 deja de depender de las tareas diferidas. Se mantiene el diseño adaptable.
  Revisión final del usuario y cierre de FEAT-003 pendientes. Sin cambios de
  código, dependencias ni nuevas pruebas de aplicación. Verificados formato,
  enlaces y diff; revisión técnica independiente del ajuste sin hallazgos
  pendientes, registrada en el plan.

## 2026-10-30

- Aprobadas las tareas y autorizada la implementación de FEAT-003. Incorporados
  registro ordinario, ingreso/cierre, consulta privada, CSRF anónimo, sesiones
  absolutas de 12 horas y cuotas atómicas HMAC en PostgreSQL mediante migración
  aditiva. Formularios React en español con recuperación de fallos y respuestas
  obsoletas. Sin dependencias nuevas ni cambios de lockfiles.
- Pasaron 68 pruebas backend, 10 frontend, Ruff, Django, migraciones, lint,
  formato, tipos y build. Verificados acceso por Vite, preview y copia limpia
  macOS con navegador integrado, caída/recuperación y cuota compartida por proxy.
  Revisión técnica independiente de implementación sin hallazgos demostrables;
  registro y límites en tareas. El usuario indicó dejar pendientes los equipos no
  disponibles; se conservan
  Windows y matriz real, sin acreditarlas ni cerrar la feature.

## 2026-10-29

- Aprobado expresamente por el usuario el plan de FEAT-003. Preparado `tasks.md`
  exclusivamente desde spec y plan aprobados: 45 tareas pendientes, ordenadas por
  dependencias, con resultados observables y cobertura de los dieciséis criterios.
  Revisión independiente del diseño SDD completo por `technical-reviewer` sin
  hallazgos demostrables ni decisiones nuevas necesarias; informe registrado en
  el plan. Las tareas siguen en borrador para aprobación humana. No se implementa
  código ni se ejecutan pruebas de aplicación.

- Confirmados por el usuario contadores atómicos en PostgreSQL con tabla técnica,
  límites de ingreso de 5 intentos por correo + IP y 30 por IP cada 15 minutos,
  registro de 5 por IP cada hora y navegación con estado React en una URL.
  Preparado `plan.md` de FEAT-003 como hoja de ruta técnica de alto nivel, con
  integración API/CSRF/sesiones, cuotas, frontend y verificación, sin dependencias
  nuevas previstas. Revisada coherencia con spec y constitución y separación de
  responsabilidades documentales. El plan queda pendiente de aprobación; no se
  generan tareas ni código.

- Aprobada expresamente por el usuario la especificación completa de FEAT-003,
  incluidas las políticas de contraseña, sesión y errores. Autorizada la
  preparación de `plan.md` como hoja de ruta técnica de alto nivel, previa
  consulta de decisiones relevantes pendientes. Planteadas consultas sobre
  contadores de intentos, umbrales y navegación; el plan aún no se redacta.
  No se generan tareas ni se implementa código.

- Registrada la aprobación final del usuario y el cierre de FEAT-002. Se conservan
  las 37 tareas verificadas, trece criterios trazados, 25 pruebas backend y la
  revisión técnica independiente sin bloqueos. Actualizados los documentos SDD,
  roadmap, README e índice. No se repitieron pruebas por este cierre documental;
  Windows y la matriz de navegadores/teléfonos siguen diferidos al primer recorrido
  funcional. La integración previa de FEAT-002 está presente en `main` (PR #1).
- Iniciada la preparación de `spec.md` de FEAT-003, identidad y acceso, por
  solicitud del usuario. Se propone registro, inicio/cierre de sesión y consulta
  de cuenta actual. El usuario confirmó recuperación y asignación de personal
  para otras features, y activación inmediata sin verificar correo por ahora.
  Las políticas de contraseña, sesión y errores se proponen para revisión.
  El documento es borrador, sin plan ni tareas preparados
  y sin implementación autorizada.

## 2026-10-28

- Aprobadas por el usuario las tareas de FEAT-002 y autorizada su implementación.
  Implementados Django/DRF con usuario personalizado por correo, restricciones
  PostgreSQL, migraciones explícitas, configuración externa, health y proxy Vite,
  imágenes fijadas y Compose con persistencia y pruebas aisladas. Verificados
  controles backend/frontend, HTTP, caídas y recuperación, recarga, persistencia
  y recorrido desde copia limpia en macOS, con lockfiles intactos. La revisión
  independiente detectó el rechazo de espacios en el comando `createsuperuser`;
  corregido reutilizando la normalización del manager antes de validar, con
  regresiones del comando. Suite final: 25 pruebas. Documentación operativa y
  evidencia en las tareas; revisión final del usuario y cierre pendientes.


- Aprobado por el usuario el plan técnico de FEAT-002 y preparado `tasks.md`
  exclusivamente desde la especificación y el plan aprobados: 37 tareas
  ordenadas, con resultados observables, dependencias y cobertura de los trece
  criterios de aceptación. Revisión independiente del diseño SDD completo por
  `technical-reviewer` sin hallazgos ni decisiones necesarias ausentes; informe
  registrado en el plan. Las tareas quedan en borrador para revisión humana y
  FEAT-002 permanece pendiente, sin implementación autorizada ni código nuevo.

- Preparado `plan.md` de FEAT-002 como hoja de ruta técnica de alto nivel,
  derivada de la especificación aprobada. El usuario confirmó backend y
  controles en Compose, `BigAutoField` y migraciones mediante paso explícito.
  Seleccionadas versiones dentro de las líneas aprobadas mediante consulta
  documental oficial. Revisión acotada de `technical-reviewer` sin hallazgos ni
  redundancia sustancial con la spec; aclarada la referencia a la configuración
  base de pruebas. No sustituye la revisión futura del SDD completo. El plan
  queda pendiente de aprobación; no se crean tareas ni código de aplicación.

- Aprobada expresamente la especificación de FEAT-002 y autorizada la preparación
  de su plan técnico de alto nivel, con consulta previa de decisiones técnicas
  relevantes. Registrada la aprobación, incluido el entorno de cierre en macOS
  con Windows diferido. No se autoriza generar tareas ni implementar código.

- Iniciada por solicitud del usuario la preparación de `spec.md` de FEAT-002,
  inicialización del backend. Borrador con PostgreSQL, modelo de usuario,
  migraciones, Compose, integración técnica con el frontend y criterios de
  aceptación. Confirmado correo electrónico único sin distinguir mayúsculas
  como identidad; las demás propuestas, incluido el entorno de cierre, quedan
  pendientes de aprobación. Actualizado el roadmap sin marcar implementación
  en progreso; no se crean plan, tareas, código ni configuración ejecutable.

- Cerrada FEAT-001 por aprobación final expresa del usuario. Registrada la
  revisión independiente de código de `technical-reviewer`, sin hallazgos ni
  bloqueos para el alcance reducido. Actualizados especificación, tareas,
  roadmap, README e índice documental. Se conserva la evidencia de ejecución
  del 2026-10-26; no se repitieron suites por este cierre documental. Windows
  y la matriz de navegadores y teléfonos siguen diferidos. La siguiente
  preparación prevista es la inicialización del backend, todavía no iniciada.

- Publicada la base existente de MEDLINK en `Seyth382/MEDLINK`. Aprobado por
  el usuario el uso de `main` como rama principal y de ramas `codex/` para
  las implementaciones, con eliminación después de integrar los cambios.
  Actualizadas las instrucciones y convenciones para conservar este flujo,
  incluida la eliminación automática de ramas remotas tras integrar pull requests.
  Esa publicación no modificó las aprobaciones ni los pendientes de FEAT-001;
  su cierre posterior se registra en esta misma fecha.

## 2026-10-27

- Autorizadas e incorporadas la configuración de proyecto de `technical-reviewer`
  y sus revisiones de diseño SDD y código. Añadida guía de invocación y límites
  reales de permisos e aislamiento, con referencia a documentación oficial.
  El revisor entrega hallazgos sin editar; las correcciones, el registro documental
  y las aprobaciones humanas conservan responsables separados. Sin cambios de
  arquitectura, requisitos, dependencias ni estados de features.
- Verificados TOML, enlaces y descubrimiento de `technical-reviewer` por la CLI.
  Completada una delegación real seleccionando su definición en una sesión
  configurada de solo lectura: informe sin hallazgos sobre esta integración y
  sin cambios observados en los 32 archivos comparados. Documentados el fallo
  inicial con `--ephemeral`, la repetición correcta en sesión normal y los
  límites de la comprobación; no se ejecutaron suites de aplicación.

- Aprobada por el usuario la reducción del alcance de cierre de FEAT-001 a la
  inicialización técnica. Ajustados especificación, plan y tareas: se admite
  la evidencia existente en macOS con versiones fijadas en entorno temporal
  oficial y navegador integrado, sin exigir instalación global mediante
  instaladores específicos.
- Diferidas la repetición en Windows y la matriz completa de navegadores y
  teléfonos hasta las primeras pantallas y recorridos funcionales. T16–T20
  se conservan sin marcar como realizadas y su seguimiento queda en el roadmap.
- Actualizados README, índice documental y cobertura de aceptación, conservando
  la evidencia de ejecución del 2026-10-26. No se modifica código ni se vuelven
  a ejecutar pruebas de aplicación por este cambio documental. FEAT-001 queda
  con sus criterios vigentes cubiertos y revisión final del usuario pendiente;
  la aprobación del cambio de alcance no se registra como cierre de la feature.

## 2026-10-26

- Registrada la aprobación expresa de la primera feature, incluidas sus tareas,
  y la autorización para implementarla. FEAT-001 pasa a en progreso; la revisión
  final de los resultados sigue pendiente.
- Implementada la base en `src/frontend/` con las versiones exactas del plan:
  React, TypeScript estricto, Vite, Tailwind y pnpm. Añadidos alias `@/`, página
  mínima en español, ESLint, Prettier, Vitest/Testing Library con jsdom,
  scripts separados, lockfile y exclusiones de archivos generados/locales.
- Verificados en macOS con Node.js 24.22.1 y pnpm 12.15.0: instalación,
  lint, formato, tipos, rechazo de error temporal, renderizado, build,
  desarrollo con HMR y previsualización. Repetido el recorrido desde copia
  limpia, conservando el hash del lockfile. Revisión adaptable complementaria
  a 360 y 1280 píxeles en navegador integrado, sin desbordamiento ni errores
  de aplicación observados. Entorno, comandos y límites registrados en tareas.
- Añadido README ejecutable y explicación de la base, y actualizado el índice
  documental y el roadmap. Quedan pendientes la preparación con instaladores
  de los equipos, Windows/PowerShell, la matriz de navegadores estables y los
  teléfonos Android/iPhone. La feature no se cierra sin esas verificaciones
  y la revisión final del usuario.

- Iniciada, por solicitud del usuario, la preparación de `spec.md` de
  FEAT-001, inicialización del frontend. El borrador deriva el alcance técnico
  de la constitución y deja pendientes los navegadores/versiones objetivo y
  la información sobre entornos del equipo y recursos de comprobación.
- Actualizado el roadmap para registrar la feature como pendiente, sin
  implementación iniciada. La especificación no está aprobada; no se han
  preparado plan ni tareas ni modificado código de aplicación.
- Registradas las respuestas del usuario para FEAT-001: Chrome, Edge, Firefox
  y Safari de escritorio, Chrome en Android y Safari en iOS, con versiones
  estables actuales; desarrollo en macOS y Windows y disponibilidad de Android
  e iPhone. Ajustados los criterios de aceptación y el registro de revisión.
  El borrador queda listo para revisión, pendiente de aprobación completa.
- Registrada la aprobación expresa de `spec.md` de FEAT-001 y la autorización
  para preparar un plan técnico de alto nivel, previa consulta de decisiones
  técnicas relevantes. No se autoriza todavía generar tareas ni implementar.
- Confirmados jsdom para las pruebas de componentes y la instalación del
  entorno con instaladores oficiales, sin gestor adicional de versiones de Node.js.
  Preparado `plan.md` de FEAT-001 con selección de versiones, secuencia técnica
  y estrategia de verificación; queda pendiente de aprobación. La revisión de
  compatibilidad es documental; no se han creado tareas ni código de aplicación.
- Registrada la aprobación expresa de `plan.md` de FEAT-001 el 2026-10-26.
  Preparado `tasks.md` exclusivamente desde la especificación y el plan
  aprobados, con tareas ordenadas, resultados observables, dependencias y
  relación con los diez criterios de aceptación. Las tareas están pendientes
  de revisión y aprobación; no se ha implementado código.

## 2026-10-22

- Revisado el borrador de convenciones tras la auditoría técnica: responsabilidades
  de validación, dependencias modulares, manejo de errores, consultas asíncronas,
  pruebas de autenticación y CSRF, integración y criterios de verificación.
- Aclarados los nombres de campos de API y constantes; reducida la duplicación
  de reglas operativas mediante referencias a `AGENTS.md`.
- La incorporación de los ajustes de convenciones fue autorizada por el usuario.
  En esa revisión, la aprobación completa de ese documento todavía estaba pendiente;
  no se inició implementación.
- Precisado el modelo de autorización de arquitectura para incluir la visibilidad
  de perfiles con sesión, conservando los permisos específicos de documentos y aportes.
- Establecido en el stack que los navegadores objetivo se acordarán en la
  especificación de inicialización del frontend, y definidos los criterios para
  revisar líneas de versión por soporte, vulnerabilidades o incompatibilidad.
- Los ajustes de arquitectura y stack fueron aprobados por el usuario y conservan
  las aprobaciones existentes. La selección de navegadores y su verificación
  permanecen pendientes de la feature correspondiente.
- Incorporado el propósito confirmado por el usuario para la documentación
  técnica: recuperar contexto y explicar el funcionamiento desarrollado.
  Añadidos criterios de documentación por módulo y el índice `docs/README.md`,
  que refleja la etapa documental actual y enlaza las fuentes existentes.
- Registrada la aprobación completa del usuario para misión, convenciones y
  roadmap. Actualizadas las referencias y el estado global para reflejar que los
  cinco documentos de la constitución están aprobados. Las decisiones detalladas
  pendientes y la preparación SDD de la primera feature conservan su alcance;
  esta aprobación documental no inicia implementación.
