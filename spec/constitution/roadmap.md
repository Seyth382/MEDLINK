# MEDLINK — Roadmap de desarrollo

Estado del documento: Aprobado como dirección y orden de desarrollo.
Fecha de preparación: 2026-10-22.
Última actualización: 2026-12-03 (revisión técnica de implementación de FEAT-030).
Aprobación del documento completo: Usuario, 2026-10-22.
Ajuste de compatibilidad aprobado por el usuario: 2026-10-31.
Navegación por rutas confirmada por el usuario: 2026-11-01.

## 1. Vista general

**FEAT-030 — 2026-12-03.** El usuario aprobó el
[alcance inicial del panel de administración](../features/FEAT-030-panel-administracion/spec.md)
con Cuentas, Personal y Auditoría. Incidencias se habilitará al incorporar
el flujo de Soporte. El usuario aprobó el
[plan técnico](../features/FEAT-030-panel-administracion/plan.md) y se prepararon
las [15 tareas](../features/FEAT-030-panel-administracion/tasks.md).
La [revisión independiente del diseño](../features/FEAT-030-panel-administracion/plan.md#8-revisión-técnica-independiente-del-diseño)
confirmó resueltos sus tres hallazgos. El usuario aprobó las tareas y
autorizó implementar y verificar con cuentas ficticias. El panel está
implementado y [verificado](../../docs/evidence/FEAT-030/README.md) en un
entorno aislado. La
[revisión técnica de la implementación](../features/FEAT-030-panel-administracion/tasks.md#7-revisión-técnica-independiente-de-implementación)
confirmó resueltas sus dos observaciones. Queda la revisión final del usuario.

**FEAT-029 — 2026-12-03.** El usuario solicitó habilitar la campana de
Notificaciones para recordar consultas próximas y tomas de medicamentos.
Aprobó la [especificación](../features/FEAT-029-notificaciones/spec.md) de
avisos en Inicio vinculados a Consultas y Calendario y el
[plan técnico](../features/FEAT-029-notificaciones/plan.md). Se prepararon
las [12 tareas](../features/FEAT-029-notificaciones/tasks.md). La
[revisión técnica independiente](../features/FEAT-029-notificaciones/plan.md#6-revisión-técnica-independiente-del-diseño)
confirmó resueltos los tres hallazgos del diseño. El usuario aprobó las tareas
y autorizó la implementación y verificación el 2026-12-03.
La campana está disponible en desarrollo local, con
[verificación](../../docs/evidence/FEAT-029/README.md) y
[revisión técnica de implementación](../features/FEAT-029-notificaciones/tasks.md#4-revisión-técnica-independiente-de-implementación)
completadas. Queda pendiente la revisión final del usuario.
Durante esa revisión, el usuario solicitó abrir y cerrar los avisos con la
propia campana. El [ajuste del panel](../../docs/evidence/FEAT-029/README.md#panel-desplegable-desde-la-campana)
se incorporó al desarrollo local.
También solicitó retirar el número al ver los avisos. El contador muestra
solo los avisos vigentes sin ver durante la sesión de esa pestaña.

**FEAT-028 — 2026-12-02.** El usuario solicitó habilitar Calendario con las
consultas guardadas en MEDLINK y el registro diario de medicamentos permanentes
o con fechas de inicio y término. Aprobó la [especificación](../features/FEAT-028-calendario/spec.md)
con la marca diaria «Tomado» y autorizó preparar el
[plan técnico](../features/FEAT-028-calendario/plan.md), que aprobó el mismo día.
Se prepararon las [15 tareas](../features/FEAT-028-calendario/tasks.md). La
[revisión técnica independiente](../features/FEAT-028-calendario/plan.md#7-revisión-técnica-independiente-del-diseño--2026-12-02)
confirmó resueltos dos hallazgos sobre cambio de cuenta y marcas archivadas.
El usuario aprobó las tareas y autorizó la implementación y verificación el
2026-12-02.
Calendario está disponible en desarrollo local y verificado con PostgreSQL
y Chromium. La [revisión técnica de implementación](../features/FEAT-028-calendario/tasks.md#8-revisión-técnica-independiente-de-implementación--2026-12-02)
confirmó los ajustes de «Hoy» y de recuperación de guardados. Queda la
revisión final del usuario. [Evidencia](../../docs/evidence/FEAT-028/README.md).
Durante la revisión final, el usuario pidió añadir horarios a los periodos de
medicamentos y registrar varias tomas por día. Aprobó el
[alcance del ajuste](../features/FEAT-028-calendario/spec.md#9-ajuste-de-horarios-de-medicamentos-en-revisión-final--2026-12-02).
El usuario aprobó el [plan técnico del ajuste](../features/FEAT-028-calendario/plan.md#8-plan-técnico-del-ajuste-de-horarios).
Se prepararon las [12 tareas](../features/FEAT-028-calendario/tasks.md#9-tareas-del-ajuste-de-horarios)
del ajuste. La [revisión técnica del diseño](../features/FEAT-028-calendario/plan.md#10-revisión-técnica-independiente-del-diseño-de-horarios--2026-12-02)
confirmó resueltos tres hallazgos de compatibilidad e integridad. El usuario
aprobó las tareas y autorizó la implementación y verificación del ajuste.
El ajuste está disponible en desarrollo local, con migración y
[verificación](../../docs/evidence/FEAT-028/horarios.md). La
[revisión técnica de implementación de horarios](../features/FEAT-028-calendario/tasks.md#12-revisión-técnica-independiente-de-horarios--2026-12-02)
confirmó dos correcciones de orden. Queda la revisión final del usuario.

**FEAT-027 — 2026-12-02.** El usuario solicitó completar «Exámenes recientes»
y «Actividad reciente» en Inicio. Aprobó la [especificación](../features/FEAT-027-paneles-recientes-inicio/spec.md)
y el [plan técnico](../features/FEAT-027-paneles-recientes-inicio/plan.md).
Se prepararon las [diez tareas](../features/FEAT-027-paneles-recientes-inicio/tasks.md)
y se resolvió la observación de la
[revisión técnica de diseño](../features/FEAT-027-paneles-recientes-inicio/plan.md#6-revisión-técnica-independiente-del-diseño--2026-12-02).
El usuario aprobó las tareas y autorizó implementar y verificar ambos cuadros.
Los cuadros están disponibles en desarrollo, con 686 pruebas de backend,
424 de frontend, compilación y recorrido en Chromium completados.
[Evidencia](../../docs/evidence/FEAT-027/README.md).
La [revisión técnica de implementación](../features/FEAT-027-paneles-recientes-inicio/tasks.md#7-revisión-técnica-independiente-de-implementación--2026-12-02)
confirmó resuelta una observación de accesibilidad. Queda pendiente la revisión
final del usuario.

**FEAT-026 — 2026-12-01.** El usuario entregó una maqueta para trasladar a la
web de MEDLINK y aprobó la [especificación de la landing pública](../features/FEAT-026-landing-publica/spec.md).
El usuario aprobó el [plan técnico](../features/FEAT-026-landing-publica/plan.md)
y autorizó preparar las [11 tareas](../features/FEAT-026-landing-publica/tasks.md).
La [revisión independiente del diseño](../features/FEAT-026-landing-publica/plan.md#6-revisión-técnica-independiente-del-diseño)
cerró dos observaciones. La portada será la primera pantalla en `/`, también
con sesión activa, y ofrecerá acceso al registro y al ingreso existentes.
El usuario entregó un [PDF actualizado y la foto de portada](../features/FEAT-026-landing-publica/plan.md#actualización-visual-del-2026-12-01).
Los recursos y sus detalles visuales quedaron incorporados en las tareas y
pasaron una revisión de diseño acotada. El usuario aprobó las tareas y autorizó
implementar y verificar.
La portada está disponible en desarrollo. Pasaron 407 pruebas de frontend,
el build y el recorrido en Chromium. La revisión de código confirmó resueltas
dos observaciones de accesibilidad. Queda pendiente la revisión final del
usuario. [Evidencia](../../docs/evidence/FEAT-026/README.md).
Durante la revisión final, el usuario solicitó y aprobó el
[alcance del ajuste de carrusel y mascota](../features/FEAT-026-landing-publica/spec.md#7-ajuste-de-carrusel-y-mascota-en-revisión-final).
El usuario aprobó el [plan del ajuste](../features/FEAT-026-landing-publica/plan.md#7-plan-del-ajuste-de-carrusel-y-mascota)
y autorizó preparar las [tareas del ajuste](../features/FEAT-026-landing-publica/tasks.md#6-tareas-del-ajuste-de-carrusel-y-mascota).
La [revisión independiente del ajuste](../features/FEAT-026-landing-publica/plan.md#revisión-técnica-independiente-del-ajuste)
confirmó resueltas dos observaciones. El usuario aprobó las ocho tareas y
autorizó implementar y verificar el ajuste.
El carrusel con la mascota está disponible en desarrollo. El 2026-12-02
pasaron 411 pruebas de frontend y la compilación. La revisión técnica confirmó
resuelto el hallazgo táctil y se completaron las ocho tareas del ajuste. Queda
pendiente la revisión final del usuario. [Evidencia del ajuste](../../docs/evidence/FEAT-026/README.md#ajuste-de-carrusel-y-mascota).
El usuario solicitó flechas laterales e indicadores inferiores el 2026-12-02.
El cambio está disponible en desarrollo con 411 pruebas, recorrido en Chromium
y revisión técnica completados. [Evidencia visual](../../docs/evidence/FEAT-026/README.md#disposición-visual-del-carrusel).
El usuario pidió una transición de deslizamiento el mismo día. Está disponible
en desarrollo con verificación en Chromium, 411 pruebas y revisión técnica.
[Evidencia de la transición](../../docs/evidence/FEAT-026/README.md#transición-horizontal-del-carrusel).

**FEAT-024 — 2026-11-30.** El usuario solicita una pantalla de Medicamentos
con el formato de Exámenes y un tratamiento de Historial por cada registro.
La respuesta del cuestionario alimenta Inicio. El usuario aprobó la
[especificación](../features/FEAT-024-medicamentos-por-tratamiento/spec.md) y el
[plan técnico](../features/FEAT-024-medicamentos-por-tratamiento/plan.md).
Se prepararon las [16 tareas](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md)
de implementación y verificación. La
[revisión independiente](../features/FEAT-024-medicamentos-por-tratamiento/plan.md#8-revisión-independiente-de-diseño--2026-11-30)
confirmó resuelta una observación sobre guardado y lectura de nombres. Las
tareas se aprobaron el 2026-11-30. Implementación y verificación autorizadas.
La pantalla y la migración aditiva están disponibles en desarrollo local.
Pasaron 653 pruebas de backend, 371 de frontend, los controles de compilación
y el recorrido en Chromium. [Evidencia](../../docs/evidence/FEAT-024/README.md).
La revisión técnica de implementación confirmó resueltas tres observaciones de
interfaz. Completadas 15 de 16 tareas de la entrega inicial. En revisión final,
el usuario solicitó permitir medicamentos sin tratamiento y actualizar el
recuento de la lista, la tarjeta y el resumen de Inicio tras el alta. El
[ajuste de especificación](../features/FEAT-024-medicamentos-por-tratamiento/spec.md#7-ajuste-solicitado-en-la-revisión-final--2026-11-30)
fue aprobado el 2026-11-30. Se prepararon juntos el
[plan](../features/FEAT-024-medicamentos-por-tratamiento/plan.md#9-plan-del-ajuste-de-revisión-final--2026-11-30)
y las [10 tareas del ajuste](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md#8-tareas-del-ajuste-de-revisión-final--2026-11-30).
La [revisión de diseño](../features/FEAT-024-medicamentos-por-tratamiento/plan.md#10-revisión-independiente-del-diseño-del-ajuste--2026-11-30)
quedó sin hallazgos pendientes. El usuario aprobó plan y tareas y autorizó la
implementación y verificación del ajuste el 2026-11-30.
El ajuste está disponible en desarrollo local con la migración `health.0008`
aplicada. Pasaron 658 pruebas de backend, 376 de frontend y las comprobaciones
en Chromium. [Evidencia del ajuste](../../docs/evidence/FEAT-024/README.md#ajuste-de-revisión-final--2026-11-30).
La revisión de implementación terminó sin observaciones pendientes. Las diez
tareas del ajuste están completas y queda la revisión final del usuario.

**FEAT-024 — 2026-12-01.** El usuario solicitó poder borrar una ficha desde
Medicamentos. Aprobó el
[alcance de eliminación](../features/FEAT-024-medicamentos-por-tratamiento/spec.md#9-eliminación-de-una-ficha-de-medicamentos--2026-12-01).
Se prepararon el
[plan](../features/FEAT-024-medicamentos-por-tratamiento/plan.md#11-plan-de-eliminación--2026-12-01)
y las [nueve tareas](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md#12-tareas-de-eliminación--2026-12-01).
La [revisión independiente](../features/FEAT-024-medicamentos-por-tratamiento/plan.md#12-revisión-independiente-del-diseño-de-eliminación--2026-12-01)
confirmó resueltas tres observaciones de diseño. El usuario aprobó el plan
y las tareas y autorizó implementar el 2026-12-01. El borrado por ficha
está disponible en desarrollo local con `health.0009` aplicada. Se verificó
la actualización del contador de fichas y de Inicio, el regreso a una
página disponible y la recuperación ante una respuesta perdida.
[Evidencia de eliminación](../../docs/evidence/FEAT-024/README.md#eliminación-de-fichas--2026-12-01).
La [revisión técnica de la eliminación](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md#15-revisión-independiente-de-la-eliminación--2026-12-01)
confirmó resueltas dos observaciones. El usuario aprobó la revisión final
y el [cierre de FEAT-024](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md#16-revisión-final-y-cierre--2026-12-01)
y autorizó publicar los commits en la rama de trabajo de GitHub.

**Estado actual — 2026-12-01:** veinticuatro features completadas. El usuario
eligió continuar con la ventana de Consultas como agenda personal de próximas
consultas anotadas manualmente. El 2026-12-01 aprobó la
[especificación de FEAT-025](../features/FEAT-025-ventana-consultas/spec.md)
y el [plan técnico](../features/FEAT-025-ventana-consultas/plan.md). Las
[14 tareas](../features/FEAT-025-ventana-consultas/tasks.md) se aprobaron el mismo
día con implementación y verificación autorizadas. La revisión técnica independiente
del diseño cerró sus tres observaciones. Consultas está disponible en desarrollo,
con [verificación](../../docs/evidence/FEAT-025/README.md) y revisión de código
completadas. Queda la revisión final del usuario. Soporte y Administración sigue
pendiente de preparación SDD.

**FEAT-023 — 2026-11-28:** el usuario solicita separar Medicamentos y Otros
tratamientos en el cuestionario, Mi perfil e Inicio. Aprobada la
[especificación](../features/FEAT-023-medicamentos-otros-tratamientos/spec.md)
y el [plan técnico](../features/FEAT-023-medicamentos-otros-tratamientos/plan.md)
por el usuario, al igual que las [17 tareas](../features/FEAT-023-medicamentos-otros-tratamientos/tasks.md).
El cuestionario y los editores separados están disponibles en desarrollo local,
con la migración `profiles.0006` aplicada. Controles, recorrido en Chromium y
revisión independiente de código completados. Otros tratamientos aparece en el
Resumen de salud de Inicio, según el ajuste solicitado. Completadas 17/17 tareas.
[Evidencia](../../docs/evidence/FEAT-023/README.md).

**FEAT-022 — 2026-11-23:** el usuario solicita continuar con la ventana de
Exámenes para ver solo los exámenes cargados y saber a qué tratamiento pertenecen.
El usuario aprobó la [especificación](../features/FEAT-022-ventana-examenes/spec.md)
y luego el [plan técnico](../features/FEAT-022-ventana-examenes/plan.md).
El plan define una consulta propia y una pantalla paginada de exámenes con
todos sus tratamientos o «Sin tratamiento», reutilizando FEAT-021 sin nuevas
tablas o dependencias. El usuario autorizó preparar las
[18 tareas](../features/FEAT-022-ventana-examenes/tasks.md), después aprobadas
con implementación y verificación autorizadas. Disponible `/examenes`;
completadas 18/18 tareas con [evidencia](../../docs/evidence/FEAT-022/README.md).
La revisión independiente de diseño y código concluyó sin hallazgos. La suite
backend inicial tuvo 637 correctas y un fallo de fixture corregido y repetido
con 6/6 temáticas; se conserva el límite de no repetir toda la suite final.
Frontend afectado, controles/build y cuatro recorridos adaptables comprobados.
Revisión final y cierre aprobados el 2026-11-28.

**FEAT-021 — 2026-11-23:** organizar Historial por tratamientos,
con secciones que permitan abrir los exámenes relacionados. El usuario aprobó
la [especificación de FEAT-021](../features/FEAT-021-historial-tratamientos/spec.md)
y luego su [plan técnico](../features/FEAT-021-historial-tratamientos/plan.md).
El [desglose de 20 tareas](../features/FEAT-021-historial-tratamientos/tasks.md)
cuenta con revisión técnica independiente y dos observaciones de diseño
resueltas. El usuario aprobó las tareas y autorizó implementar y verificar
FEAT-021 el mismo día. Los tratamientos privados y «Sin tratamiento» están
disponibles, con migración local aplicada. Controles y revisión independiente
completados, con [evidencia](../../docs/evidence/FEAT-021/README.md). El
usuario aprobó el resultado en la revisión final y autorizó publicar los
commits en GitHub. Completadas 20/20 tareas base.

El 2026-11-23 el usuario solicitó un tablero con tarjetas cuadradas y
color por tratamiento. La cuadrícula está disponible y verificada. El usuario
confirmó que cada tarjeta debe aceptar un color elegido por su titular.
El usuario aprobó el [plan de color](../features/FEAT-021-historial-tratamientos/plan.md#8-plan-de-color-por-tratamiento--2026-11-23).
Las [diez tareas de la ampliación](../features/FEAT-021-historial-tratamientos/tasks.md#9-tareas-de-color-por-tratamiento--2026-11-23)
tienen revisión independiente completada, con dos observaciones resueltas.
El usuario aprobó las tareas y autorizó implementar la ampliación. El selector
está disponible con seis colores y valor neutro para los tratamientos previos.
Completadas 10/10 tareas de color, con cuatro hallazgos de revisión resueltos y
[pruebas registradas](../../docs/evidence/FEAT-021/README.md#color-por-tratamiento--2026-11-23).
Durante la revisión final se ajustó el selector a un círculo con paleta.
En el detalle se guarda al elegir. En el alta se guarda al crear.
[Verificación del ajuste](../../docs/evidence/FEAT-021/README.md#selector-compacto-y-guardado-al-elegir--2026-11-23).

**Estado al 2026-11-23:** veintiuna features completadas. El usuario confirma
la revisión final de FEAT-019 y FEAT-020 y solicita cerrarlas: **18/18** y
**16/16 tareas**, respectivamente. Aprobación y cierre registrados en
[tareas de FEAT-019 §22](../features/FEAT-019-busqueda-header/tasks.md#22-revisión-final-y-cierre--2026-11-23) y
[tareas de FEAT-020 §14](../features/FEAT-020-avatar-perfil/tasks.md#14-revisión-final-y-cierre--2026-11-23).
La integración previa en `main` consta en el historial local mediante PR #17
(`37389e1`) y PR #18 (`993c214`). Se conserva la evidencia de pruebas y revisión
técnica sin repetir suites por este cierre documental. Las fases 0–5 y el
pulido de FEAT-019/020 están completados; Soporte y Administración sigue
pendiente de preparación SDD y el despliegue conserva su alcance por acordar.

Los apartados fechados siguientes conservan los antecedentes de cada entrega.

**Pulido adicional — 2026-11-17:** el usuario aprobó spec, plan y las
[16 tareas de FEAT-020 — Avatar de perfil elegible](../features/FEAT-020-avatar-perfil/tasks.md),
y autorizó implementar y verificar. Disponible preferencia persistente,
API privada, editor y SVG locales para Hombre, Mujer, Doctor y Doctora en el
header. Pasan 618 pruebas backend y 321 frontend, controles/build; ensayo real,
ocho mediciones adaptables y persistencia verificados. Revisión independiente
de implementación sin hallazgos ni bloqueos; **15/16 tareas completadas**,
con [evidencia](../../docs/evidence/FEAT-020/README.md). Revisión final y cierre
pendientes. No cierra FEAT-019 ni inicia la fase 6.
Pulido posterior autorizado del perfil: retiradas las líneas repetidas de
declaración/actualización de sus tarjetas, con 64 pruebas afectadas y
controles/build correctos; cuatro mediciones adaptables sin desbordamiento.
Seguimiento técnico del ajuste en las tareas; conserva revisión final pendiente.
El 2026-11-18 el usuario solicita presentar Mi perfil como ficha médica continua:
implementada una sola hoja con cabecera, datos y antecedentes por filas,
conservando edición y opciones. Pasan 109 pruebas afectadas y controles/build;
seis mediciones adaptables con datos ficticios, sin desbordamiento. Seguimiento
en FEAT-020; revisión final y cierre conservan su estado pendiente.
En otro ajuste del mismo día, las listas de datos se muestran directamente,
sin «Información ingresada»: 64 pruebas afectadas y controles/build correctos,
con cuatro comprobaciones visuales aisladas. Seguimiento en tareas §12.
Commit y publicación de la rama de FEAT-020 autorizados por el usuario el
2026-11-18; revisión final y cierre pendientes. Integración y despliegue
conservan su autorización separada.

**Prioridad de esa entrega — 2026-11-16:** el usuario solicita pulir las capacidades
existentes antes de comenzar Soporte y Administración. La especificación de
[FEAT-019 — Búsqueda de usuarios desde el header](../features/FEAT-019-busqueda-header/spec.md)
tiene spec, plan y [18 tareas](../features/FEAT-019-busqueda-header/tasks.md)
aprobados el mismo día, con implementación autorizada. Disponible campo único
por usuario parcial y desplegable en el dashboard, con consulta sin bloqueo,
cancelación y retorno en memoria de la cuenta. Pasaron 571 pruebas backend
el 2026-11-16; la comprobación completa frontend del 2026-11-17 pasa 302 pruebas
y controles/build; [evidencia](../../docs/evidence/FEAT-019/README.md)
de desarrollo/preview a 360/1280 px, con regresión adicional de altura 360×320.
Revisión técnica de implementación y seguimiento sin hallazgos pendientes,
17/18 tareas completadas. FEAT-019 en progreso; revisión final del usuario y
cierre pendientes. Commit y publicación de la rama autorizados el 2026-11-17;
integración y despliegue conservan su autorización separada.
Las fases 0–5 y las dieciocho features cerradas conservan su estado; fase 6 todavía
sin iniciar.

**Estado al cierre de FEAT-018 — 2026-11-12:** dieciocho features completadas, con revisión final del usuario
registrada. [FEAT-017 — Compartición selectiva de documentos](../features/FEAT-017-comparticion-documentos/spec.md)
está **completada**, con revisión final y cierre aprobados el 2026-11-12.
Compartición y recibidos verificados, 60/60 tareas y revisión técnica sin hallazgos
pendientes; [evidencia](../../docs/evidence/FEAT-017/README.md).
Su integración en `main` está comprobada en el historial local mediante el
PR #15, commit `1cb345e`.
[FEAT-018 — Aportes de informes y aceptación del titular](../features/FEAT-018-aportes-informes/spec.md)
tiene SDD completo, tareas aprobadas y autorización de implementación del
2026-11-12. Implementados permiso adicional, borradores privados, envío y
resolución del titular, retirada, correcciones e historial mixto. Pasan 551
pruebas backend y 270 frontend, controles y build; revisión técnica y seguimiento
sin hallazgos pendientes, 72/72 tareas completadas; [tareas](../features/FEAT-018-aportes-informes/tasks.md)
y [evidencia](../../docs/evidence/FEAT-018/README.md). Revisión final y cierre
aprobados por el usuario el 2026-11-12. FEAT-018 y la fase 5 quedan completadas;
la fase 6 conserva su preparación pendiente.
FEAT-004, FEAT-005 y FEAT-006 quedaron cerradas el 2026-11-03;
FEAT-007 y FEAT-008, el 2026-11-04. Los diseños del login y del registro cuentan
con implementación verificada, evidencia y revisión técnica sin hallazgos
pendientes. [FEAT-009 — Documentos personales](../features/FEAT-009-documentos-personales/spec.md)
tiene especificación y
[plan técnico de alto nivel](../features/FEAT-009-documentos-personales/plan.md)
aprobados el 2026-11-07. Las
[tareas](../features/FEAT-009-documentos-personales/tasks.md) fueron aprobadas
y su implementación autorizada el 2026-11-07. Implementación y verificación
completadas; revisión final y cierre aprobados por el usuario el 2026-11-07. La constitución completa cuenta
con aprobación del usuario. Se inicia
[FEAT-010 — Preparación de la evaluación de extracción](../features/FEAT-010-evaluacion-extraccion/spec.md)
con especificación y
[plan técnico de alto nivel](../features/FEAT-010-evaluacion-extraccion/plan.md)
aprobados el 2026-11-07. Sus
[39 tareas](../features/FEAT-010-evaluacion-extraccion/tasks.md) e implementación
fueron aprobadas el 2026-11-08. Disponible el conjunto de doce archivos ficticios,
referencias revisadas y herramientas locales con ReportLab de desarrollo.
Verificador, 13 pruebas y reproducibilidad correctos; revisión técnica independiente
sin hallazgos. Revisión final y cierre aprobados por el usuario el 2026-11-08;
39 tareas completadas, con registro en
[tareas, sección 15](../features/FEAT-010-evaluacion-extraccion/tasks.md#15-revisión-final-y-cierre--2026-11-08).

El usuario aprobó el 2026-11-08 la especificación de
[FEAT-011 — Evaluación local de herramientas de extracción de laboratorio](../features/FEAT-011-evaluacion-motores-extraccion/spec.md).
Confirmado el uso exclusivo de herramientas locales, sin enviar archivos a
terceros. La aprobación incluye protocolo y umbrales. Confirmados Tesseract
frente a RapidOCR, lectura directa de PDF con
texto, entorno Docker/uv separado y 2 CPU/4 GiB. El
[plan](../features/FEAT-011-evaluacion-motores-extraccion/plan.md) quedó aprobado
el mismo día y se autorizó exclusivamente preparar las
[49 tareas](../features/FEAT-011-evaluacion-motores-extraccion/tasks.md) desde
spec y plan. El usuario aprobó las tareas y autorizó implementar el 2026-11-09;
la implementación está completada. El usuario confirma revisión humana y
aprobación final el mismo día; 49/49 tareas. El informe final mantiene RapidOCR
36/36 estrictos y Tesseract 24/36 en 72 intentos reales; 34 pruebas y Ruff
correctos, con seis informes recalculados y evidencia previa conservada.
La integración se definirá en una feature posterior.

[FEAT-012 — Extracción de laboratorio y revisión del titular](../features/FEAT-012-extraccion-revision-laboratorio/spec.md)
fue aprobada íntegramente por el usuario el 2026-11-09, incluidas las tareas,
y se autorizó su implementación. Disponible extracción local manual, borradores,
correcciones, descarte y confirmados inmutables por documento. Dos corridas
reales de doce casos, controles backend/frontend y persistencia verificados;
la evidencia y los pendientes permanecen en las
[tareas](../features/FEAT-012-extraccion-revision-laboratorio/tasks.md).
Revisión técnica de implementación completada, con los tres hallazgos resueltos
y seguimiento sin pendientes. Revisión final y cierre aprobados por el usuario
el 2026-11-10: FEAT-012 completada, 60/60 tareas.

[FEAT-013 — Consulta del historial cronológico](../features/FEAT-013-historial-cronologico/spec.md)
tiene spec, plan y [35 tareas](../features/FEAT-013-historial-cronologico/tasks.md)
aprobados por el usuario el 2026-11-11, con autorización expresa para implementar.
La revisión independiente previa del SDD completo no encontró hallazgos.
Disponible la consulta de confirmados propios con proyección JSONB, API paginada
y `/historial` desde el dashboard. Verificación integrada completada, 248 pruebas
backend y 152 frontend, controles y build correctos; revisión técnica y seguimiento
sin hallazgos. Revisión final y cierre aprobados por el usuario el 2026-11-11;
35/35 tareas completadas. La fase 3 queda completada en su alcance vigente.
El usuario podrá solicitar ajustes de presentación o funcionamiento después;
no se ha encargado un ajuste adicional de FEAT-013.

[FEAT-014 — Ampliación del perfil personal](../features/FEAT-014-ampliacion-perfil-personal/spec.md)
tiene spec, plan y [44 tareas](../features/FEAT-014-ampliacion-perfil-personal/tasks.md)
aprobados por el usuario el 2026-11-11, con implementación autorizada. La revisión
independiente del diseño completo terminó sin hallazgos. Disponibles profesión
declarada, vista general y edición por sección; cuestionario separado, conservando
sus seis pasos. Pasan 274 pruebas backend, 172 frontend, controles y build, con
recorridos locales y 360/1280 px en desarrollo/preview. Revisión independiente de
código y seguimiento sin hallazgos pendientes; revisión final y cierre aprobados
por el usuario el 2026-11-11, con 44/44 tareas completadas.

[FEAT-015 — Visibilidad del resumen de salud](../features/FEAT-015-visibilidad-resumen-salud/spec.md)
se inició en preparación exclusiva de especificación, por solicitud del usuario del
2026-11-11. Confirmados controles por las cinco secciones actuales y vista previa
propia, con búsqueda y consulta real ajena para después. Las secciones comienzan
visibles en cuentas nuevas y existentes por elección expresa del usuario; las
ediciones de datos conservan la preferencia y reflejan el contenido guardado
actual. Esas confirmaciones parciales se incorporaron al borrador. Posteriormente
el usuario aprobó la especificación completa el mismo día y autorizó únicamente
preparar el [plan técnico](../features/FEAT-015-visibilidad-resumen-salud/plan.md).
Antes de redactarlo confirmó un registro propio en salud, con versión conjunta,
frente a ampliar perfil y revisiones actuales. El plan quedó en borrador para
revisión, sin tareas ni implementación autorizados en esa etapa.
Revisión preliminar independiente del plan sin hallazgos, bloqueos ni decisiones
humanas indispensables pendientes, y sin redundancia sustancial con la spec;
informe en el plan. No sustituye la revisión posterior del SDD completo.

Después, el usuario aprobó el plan completo el 2026-11-11 y autorizó preparar
únicamente [tasks.md](../features/FEAT-015-visibilidad-resumen-salud/tasks.md) desde
spec y plan aprobados, sin decisiones nuevas ni código. Preparadas 42 tareas
pendientes, con dependencias, resultados observables y cobertura de los doce
criterios. El desglose está en borrador para revisión y aprobación humana;
la implementación no está autorizada.
Revisión independiente del SDD completo sin hallazgos, bloqueos ni decisiones
humanas indispensables pendientes; informe registrado en el plan. No aprueba
las tareas ni habilita implementación.

El usuario aprobó después las tareas y autorizó implementar FEAT-015 el
2026-11-11. Disponibles configuración y vista previa en rutas propias, modelo
aditivo de salud, versión conjunta y proyección filtrada en backend. Pasan
362 pruebas backend y 195 frontend, controles y build; comprobados API real,
cuatro estados del cuestionario, dos pestañas, persistencia y 360/1280 px.
Evidencia en [tareas](../features/FEAT-015-visibilidad-resumen-salud/tasks.md) y
[recorridos](../../docs/evidence/FEAT-015/README.md). Revisión técnica independiente
sin hallazgos; en esa entrega, revisión final del usuario y cierre pendientes.
La consulta ajena sigue pendiente.
El 2026-11-12 el usuario autoriza los commits y la publicación de la rama de
FEAT-015 en GitHub; no incluye integración ni despliegue. La autorización de
publicación conservó pendiente la revisión final y el cierre de la feature.
Después, el usuario solicita «cierra feat015» el 2026-11-12: revisión final y
cierre aprobados, **42/42 tareas completadas**, con registro en
[tareas, sección 15](../features/FEAT-015-visibilidad-resumen-salud/tasks.md#15-revisión-final-y-cierre--2026-11-12).
Integración existente en `main` comprobada mediante el
[PR #13](https://github.com/Seyth382/MEDLINK/pull/13), commit `cf2733c`.
La fase 4 conserva pendiente la búsqueda, identificación y consulta entre cuentas.

El usuario solicita después comenzar únicamente la especificación de la siguiente
capacidad, sin plan ni código. Se prepara
[FEAT-016 — Búsqueda y consulta de perfiles](../features/FEAT-016-busqueda-perfiles/spec.md)
como borrador parcial: base aprobada de sesión y salud visible, inspección del
código actual y consultas de identificación, datos personales y búsqueda.
El usuario confirma nombre y profesión declarada visibles, nacimiento privado y
coincidencia parcial de nombres sin distinguir mayúsculas ni tildes. Después
confirma un nombre de usuario único elegido por el titular, necesario para
aparecer en búsqueda; el ingreso conserva correo y contraseña. Se consultan
formato, cambios/retiro y disponibilidad del perfil mediante enlace directo.
El usuario confirma 3–30 caracteres a–z, números y guion bajo, sin distinguir
mayúsculas; usuario modificable y retirable, con anteriores reservados al titular;
sin usuario vigente no hay búsqueda ni consulta ajena por enlace. Confirma además
búsqueda exacta por usuario, con o sin @; el nombre para mostrar conserva búsqueda
parcial. Entregado el borrador completo con trece criterios y sin consultas
pendientes identificadas. Falta aprobación completa de la spec; no se autorizan
plan, tareas o implementación.

Posteriormente el usuario aprueba la especificación completa el 2026-11-12 y
autoriza preparar exclusivamente `plan.md` como hoja de ruta técnica de alto
nivel, sin redundancia con la spec. Se consultan persistencia del usuario y sus
reservas, búsqueda sin tildes y referencia técnica de los enlaces antes de
redactarlo. El usuario confirma registro propio en perfiles, copia del nombre
normalizada con Python sin nueva extensión y enlaces por usuario vigente;
[decisiones registradas en la spec](../features/FEAT-016-busqueda-perfiles/spec.md#11-decisiones-técnicas-confirmadas-antes-del-plan--2026-11-12).
Preparado el [plan técnico](../features/FEAT-016-busqueda-perfiles/plan.md) como
hoja de ruta de persistencia, comandos y consultas, API, React y verificación,
sin duplicar las reglas de producto. Plan en borrador para revisión; no se
generan tareas ni código y no se presume su aprobación.

Después el usuario aprueba el plan completo el 2026-11-12 y solicita preparar
únicamente [tasks.md](../features/FEAT-016-busqueda-perfiles/tasks.md) desde spec
y plan, sin decisiones nuevas ni implementación. Preparadas cincuenta tareas
pendientes con dependencias, resultados observables y cobertura de CA-01–CA-13.
El desglose está en borrador para revisión y aprobación humana. La revisión
independiente del SDD completo terminó sin hallazgos demostrables, bloqueos ni
decisiones adicionales indispensables; informe en el
[plan, sección 5](../features/FEAT-016-busqueda-perfiles/plan.md#5-revisión-del-diseño-sdd-completo--2026-11-12).
Ese informe no aprobaba tareas ni autorizaba implementar.

El usuario aprueba después FEAT-016 y autoriza marcarla e implementarla el
2026-11-12. Disponibles gestión de usuario/reservas, búsqueda y consulta limitada,
con 445 pruebas backend y 217 frontend correctas, controles, build y recorridos
reales aislados. Revisión técnica y seguimiento sin hallazgos pendientes; revisión final y
cierre pendientes en esa entrega. [Evidencia](../../docs/evidence/FEAT-016/README.md).
Después, el usuario confirma la revisión final y solicita cerrar FEAT-016 y crear
los commits en GitHub el 2026-11-12: **50/50 tareas completadas**, con registro en
[tareas, sección 15](../features/FEAT-016-busqueda-perfiles/tasks.md#15-revisión-final-y-cierre--2026-11-12).
Quedan autorizados commits y publicación de la rama, sin integración ni despliegue.

| Fase | Estado actual | Resultado esperado |
|---|---|---|
| [0. Definición](#fase-0--definición) | Constitución aprobada. | Producto, arquitectura y forma de trabajo acordados. |
| [1. Fundación técnica](#fase-1--fundación-técnica) | Completada: FEAT-001 y FEAT-002. | Base reproducible de frontend, backend y base de datos. |
| [2. Identidad y acceso](#fase-2--identidad-y-acceso) | Acceso, navegación y diseño de login y registro completados: FEAT-003, FEAT-004, FEAT-007 y FEAT-008. | Cuenta, sesión y navegación protegida; roles según su alcance futuro. |
| [3. Documentos e historial](#fase-3--documentos-e-historial) | Completada: FEAT-009–FEAT-013, con aprobación final del usuario. | Originales privados, datos revisados e historial trazable. |
| [4. Resumen y perfiles](#fase-4--resumen-y-perfiles) | FEAT-005, FEAT-006 y FEAT-014–FEAT-016 completadas con aprobación final del usuario. | Resumen propio, visibilidad y búsqueda de perfiles. |
| [5. Colaboración](#fase-5--colaboración) | Completada: FEAT-017 y FEAT-018, con revisión final y cierre aprobados por el usuario. | Compartición selectiva y aportes aceptados por el titular. |
| [6. Soporte y administración](#fase-6--soporte-y-administración) | FEAT-030 implementada, verificada y con revisión técnica completada. Revisión final del usuario pendiente. Flujo de Soporte por especificar. | Atención de incidencias y gestión con permisos diferenciados. |
| [7. Integración y entrega](#fase-7--integración-y-entrega) | Pendiente. | MVP demostrable, verificado y documentado. |

Las fases agrupan el trabajo; no equivalen a features ni aprueban su alcance.
Se conserva su numeración original. El perfil inicial de la fase 4 se adelantó
a documentos por aprobación del usuario del 2026-11-02; esto no adelanta el
resto de esa fase.

El usuario solicita después un pulido visual de FEAT-012 el 2026-11-10.
Iteración de presentación implementada y verificada, con revisión técnica sin
hallazgos pendientes y revisión visual aprobada por el usuario. Evidencia en tareas
§17; se conserva el cierre funcional de la feature.

El usuario autoriza el commit y la publicación de la rama de FEAT-012 en GitHub
el 2026-11-10. Integración en `main` verificada el 2026-11-11 mediante el
[PR #10](https://github.com/Seyth382/MEDLINK/pull/10), commit `5f74990`.
El usuario solicita posteriormente empezar la especificación del historial
cronológico el 2026-11-11 y después aprueba spec, plan y tareas y autoriza implementar.
El usuario solicita después preparar exclusivamente la especificación de la
primera capacidad propuesta para continuar la fase 4: ampliación del perfil
personal, registrada como FEAT-014.
Después aprobó la especificación completa y autorizó únicamente el plan técnico.
Posteriormente aprueba el plan y solicita preparar solo las tareas desde ambas
fuentes, sin decisiones nuevas ni código.
El usuario aprueba después FEAT-014 y solicita marcarla e implementarla.
El usuario solicita después marcar la feature y crear los commits: revisión
final y cierre aprobados, con commits locales autorizados.
**Continuidad actual:** [FEAT-017](../features/FEAT-017-comparticion-documentos/tasks.md)
cerrada el 2026-11-12 e integrada en `main` mediante el PR #15 (`1cb345e`).
Revisión técnica sin hallazgos pendientes; última evidencia registrada de 496
pruebas backend y 241 frontend correctas, 60/60 tareas completadas. Por solicitud
posterior del usuario se preparó la especificación de
[FEAT-018](../features/FEAT-018-aportes-informes/spec.md), aprobada íntegramente
el 2026-11-12. Se aprobó después el
[plan](../features/FEAT-018-aportes-informes/plan.md) y se autorizó exclusivamente
preparar [tasks.md](../features/FEAT-018-aportes-informes/tasks.md) desde las dos
fuentes aprobadas: 72 tareas pendientes de revisión y aprobación, sin código.

El 2026-11-03 el usuario confirmó trabajar las siguientes pantallas directamente
en el proyecto, con el dashboard implementado de FEAT-006 como referencia visual
y revisión en navegador, dejando Figma de lado por ahora. El criterio queda en
el [stack, sección 2](tech-stack.md#2-frontend). El 2026-11-04 eligió probar con
el login; se preparó FEAT-007 como borrador de especificación. Registro y perfil
continúan fuera de este primer cambio visual. Después aprobó la especificación
y el plan; autorizó preparar exclusivamente las tareas sin decisiones nuevas.
El desglose contiene 29 tareas. El usuario aprobó después las tareas y autorizó
implementar el 2026-11-04; implementación verificada y cerrada con aprobación final
del usuario ese mismo día. Revisión técnica independiente del SDD
completo sin hallazgos, bloqueos ni decisiones faltantes; informe en el plan,
sección 5. La revisión no sustituye la aprobación humana, registrada posteriormente. Implementación
disponible con 87 pruebas frontend, controles y capturas a 360/1280 px; revisión
técnica de código sin hallazgos. Evidencia y límites en tareas, secciones 10–12.

Después, el usuario solicitó hacer lo mismo en la creación de cuenta. Se prepara
FEAT-008 con propuesta visual para `/registro`, conservando campos, reglas,
mensajes y navegación vigentes. Posteriormente aprobó su especificación y autorizó
preparar únicamente el plan técnico, sin tareas ni código. En esa etapa,
la inspección no identificó decisiones técnicas relevantes pendientes de consulta.
Revisión preliminar independiente del plan sin hallazgos ni redundancia sustancial;
informe en el plan. Después, el usuario aprobó el plan y autorizó preparar solo
las tareas desde spec y plan, sin decisiones nuevas ni código. Preparadas 32
tareas pendientes; desglose en borrador. Revisión técnica independiente del SDD
completo sin hallazgos, bloqueos ni decisiones faltantes; informe en el plan,
sección 4. Después, el usuario aprobó las tareas y autorizó implementar con «implementalo».
Implementación verificada con 91 pruebas frontend, controles y capturas a 360/1280 px
en desarrollo y preview. Revisión técnica de código sin hallazgos pendientes tras
corregir una observación baja de evidencia; registro y límites en tareas,
secciones 11–14. Finalmente, el usuario solicitó marcar ambas features como
completadas: revisión final y cierre de FEAT-007 y FEAT-008 aprobados el 2026-11-04.

## 2. Desglose por fases

### Fase 0 — Definición

**Objetivo:** acordar el producto, sus límites y la dirección técnica.

Misión, stack, arquitectura, convenciones y roadmap aprobados por el usuario
el 2026-10-22, con sus aclaraciones posteriores registradas en cada fuente.
Las decisiones detalladas de futuras funcionalidades se resuelven mediante SDD.

**Resultado:** constitución aprobada como base del desarrollo.

### Fase 1 — Fundación técnica

**Objetivo:** disponer de una base que el equipo pueda instalar, ejecutar y comprobar.

| Feature | Estado | Documentación y evidencia |
|---|---|---|
| [FEAT-001 — Inicialización del frontend](../features/FEAT-001-inicializacion-frontend/spec.md) | Completada el 2026-10-28. | [Plan](../features/FEAT-001-inicializacion-frontend/plan.md) · [Tareas y cierre](../features/FEAT-001-inicializacion-frontend/tasks.md) |
| [FEAT-002 — Inicialización del backend](../features/FEAT-002-inicializacion-backend/spec.md) | Completada el 2026-10-29. | [Plan](../features/FEAT-002-inicializacion-backend/plan.md) · [Tareas y cierre](../features/FEAT-002-inicializacion-backend/tasks.md) |

Secuencia realizada: frontend → backend con usuario personalizado desde sus
primeras migraciones → PostgreSQL y Docker Compose → controles integrados.
Versiones, lockfiles y comandos reproducibles definidos, con verificaciones
en macOS y revisiones técnicas registradas.

FEAT-001 tiene spec, plan y tareas aprobados el 2026-10-26, reducción del alcance
de cierre aprobada el 2026-10-27 y cierre humano el 2026-10-28. FEAT-002 tiene
su SDD e implementación aprobados el 2026-10-28 y cierre humano el 2026-10-29.
La compatibilidad no comprobada continúa en el seguimiento diferido.

### Fase 2 — Identidad y acceso

**Objetivo:** permitir el registro, ingreso y salida de la cuenta, con operaciones
protegidas y navegación por rutas.

| Feature | Estado | Documentación y evidencia |
|---|---|---|
| [FEAT-003 — Identidad y acceso](../features/FEAT-003-identidad-acceso/spec.md) | Completada el 2026-10-31. | [Plan](../features/FEAT-003-identidad-acceso/plan.md) · [Tareas y cierre](../features/FEAT-003-identidad-acceso/tasks.md) |
| [FEAT-004 — Navegación por rutas](../features/FEAT-004-navegacion-rutas/spec.md) | Completada el 2026-11-03. | [Plan](../features/FEAT-004-navegacion-rutas/plan.md) · [Tareas y cierre](../features/FEAT-004-navegacion-rutas/tasks.md) |
| [FEAT-007 — Diseño visual del login](../features/FEAT-007-diseno-login/spec.md) | Completada el 2026-11-04 con aprobación final del usuario. | [Plan](../features/FEAT-007-diseno-login/plan.md) · [Tareas y cierre](../features/FEAT-007-diseno-login/tasks.md#13-revisión-final-y-cierre--2026-11-04); controles, evidencia y revisión técnica sin hallazgos. |
| [FEAT-008 — Diseño visual de creación de cuenta](../features/FEAT-008-diseno-registro/spec.md) | Completada el 2026-11-04 con aprobación final del usuario. | [Plan](../features/FEAT-008-diseno-registro/plan.md) · [Tareas y cierre](../features/FEAT-008-diseno-registro/tasks.md#14-revisión-final-y-cierre--2026-11-04); controles, evidencia y revisión técnica sin hallazgos pendientes. |

FEAT-003 tiene spec y plan aprobados el 2026-10-29; tareas e implementación,
el 2026-10-30. Su cierre del 2026-10-31 conserva el ajuste aprobado de
compatibilidad y las revisiones técnicas sin bloqueos pendientes.

FEAT-004 tiene spec, plan y tareas aprobados el 2026-11-01. Implementación,
controles, copia limpia y revisión técnica disponibles; integrada en `main`
mediante PR #3. La decisión de rutas está en [ADR-001](../../docs/decisions/ADR-001-navegacion-por-rutas.md).
Revisión final y cierre aprobados por el usuario el 2026-11-03;
registro en la sección 15 de sus tareas.

**Pendiente:** recuperación de cuentas, asignación de roles y funciones del
personal, que se especificarán según su alcance futuro;
no se consideran cubiertas por el acceso básico.

### Fase 3 — Documentos e historial

**Objetivo:** conservar originales privados y relacionarlos con antecedentes revisados.

**Dependencias:** identidad, autorización por recurso y almacenamiento privado.
El borrador previo se retiró el 2026-11-01 por solicitud del usuario; sus
confirmaciones parciales se conservan en la
[misión](mission.md#7-límites-y-decisiones-pendientes).

[FEAT-009 — Documentos personales](../features/FEAT-009-documentos-personales/spec.md)
inicia su preparación el 2026-11-07, con autorización exclusiva para `spec.md`.
Propone carga, listado, detalle y descarga privada, antes de extracción e
historial. El usuario confirmó mostrar el documento existente al repetir el
mismo archivo en su cuenta, conservando sus datos, y dejar edición y eliminación
para después. Posteriormente aprobó la especificación completa el mismo día y
autorizó preparar únicamente el plan técnico de alto nivel, con consultas previas
sobre decisiones relevantes. Confirmó validación local con Pillow/pypdf en un
proceso separado, límites de recursos y recuperación bajo demanda; registro en
la spec, sección 13. Preparado el plan en borrador, sin tareas ni código.
Revisión preliminar independiente del plan sin hallazgos ni redundancia sustancial
con la spec; informe en el plan. No sustituye la futura revisión del SDD completo.
Después, el usuario aprobó el plan y autorizó preparar únicamente tareas desde
las dos fuentes, sin decisiones nuevas ni código. Preparadas 52 tareas pendientes
con resultados observables, dependencias y cobertura de los trece criterios;
el desglose queda en borrador para revisión humana.
Revisión independiente del SDD completo sin hallazgos, bloqueos ni decisiones
adicionales necesarias; informe en el plan, sección 6. No sustituye la aprobación
humana de las tareas ni autoriza implementar.
Posteriormente, el usuario aprobó las tareas y autorizó implementar el 2026-11-07.
Documentos privados implementados con validación acotada, repetición, descarga y
reconciliación bajo demanda. Pasan 163 pruebas backend y 109 frontend, controles,
copia limpia y recorrido real en desarrollo/preview a 360/1280 px. Evidencia y
límites en tareas, sección 13. Revisión técnica de código sin hallazgos. El
usuario aprobó la revisión final y cerró FEAT-009 el 2026-11-07; registro en
[tareas, sección 16](../features/FEAT-009-documentos-personales/tasks.md#16-revisión-final-y-cierre--2026-11-07).

[FEAT-010 — Preparación de la evaluación de extracción](../features/FEAT-010-evaluacion-extraccion/spec.md)
inicia su especificación por solicitud del usuario el 2026-11-07. Confirmó
preparar primero la evaluación y comenzar por exámenes de laboratorio; motor e
integración quedan para después. El borrador propone doce archivos ficticios
con sus resultados esperados, procedencia y reglas de comparación. El usuario
aprobó después la especificación completa y autorizó únicamente su plan técnico,
previa consulta de decisiones relevantes. Confirmó generación reproducible con
scripts Python y ReportLab solo para desarrollo, sin servicios externos.
Preparado el plan como hoja de ruta de alto nivel. Revisión preliminar independiente sin hallazgos demostrables
ni redundancia sustancial con la spec; registro en el plan. No sustituye la
revisión posterior del SDD completo. Después, el usuario aprobó el plan y autorizó
preparar únicamente tareas desde las dos fuentes, sin decisiones nuevas ni código.
Preparadas 39 tareas pendientes con resultados observables, dependencias y
cobertura de los diez criterios. El desglose queda en borrador para aprobación
humana. Revisión técnica independiente del SDD completo sin hallazgos demostrables,
bloqueos ni decisiones adicionales necesarias; informe en el plan, sección 5.
No sustituye la aprobación de las tareas ni autoriza implementar. No hay archivos
de evaluación generados ni implementación iniciada.
Posteriormente, el usuario aprobó las tareas y autorizó implementar el 2026-11-08.
Preparados doce originales ficticios, referencias revisadas visualmente, catálogo,
guía, plantilla y herramientas aisladas. Pasan 13 pruebas y verificador; dos
generaciones idénticas al conjunto. Evidencia y límites en tareas, sección 11.
Revisión técnica independiente sin hallazgos ni evidencia pendiente; informe en
tareas, sección 12. Posteriormente, el usuario aprobó la revisión final y el
cierre el 2026-11-08; 39 tareas completadas, con registro en
[tareas, sección 15](../features/FEAT-010-evaluacion-extraccion/tasks.md#15-revisión-final-y-cierre--2026-11-08).

[FEAT-011 — Evaluación local de herramientas de extracción de laboratorio](../features/FEAT-011-evaluacion-motores-extraccion/spec.md)
inicia exclusivamente `spec.md` el 2026-11-08 por solicitud del usuario. Confirmó
solo herramientas locales y sin enviar archivos a terceros. Se propone comparar
dos alternativas completas con las referencias de FEAT-010, tres pasadas por
caso y un informe que recomiende una candidata o declare que ninguna cumple.
Coincidencia estricta en los doce casos, CPU local y máximo de 30 segundos por
documento son propuestas pendientes de aprobación, no requisitos ya aceptados.
No se crean plan, tareas ni herramientas de extracción; la feature permanece
pendiente, en preparación de especificación. Revisión técnica preliminar
independiente sin hallazgos ni bloqueos; informe en la spec, sección 12. No
sustituye la revisión del SDD completo ni la aprobación humana.

Posteriormente el usuario aprobó la especificación completa el 2026-11-08 y
autorizó únicamente preparar el plan como hoja de ruta técnica de alto nivel,
consultando las decisiones relevantes antes de redactarlo y evitando redundancia
con la spec. La aprobación incluye protocolo y umbrales; no autoriza tareas ni
código. Antes de redactarlo confirmó Tesseract frente a RapidOCR, lectura directa
de PDF con texto y reglas comunes, proyecto uv e imagen Docker separados y
2 CPU/4 GiB por ejecución. Preparado el
[plan](../features/FEAT-011-evaluacion-motores-extraccion/plan.md) en borrador con
entorno, separación de extracción/comparación, rutas trazables, protocolo e
informe. Su aprobación queda pendiente; no se crean tareas ni código.
Revisión preliminar independiente del plan sin hallazgos, bloqueos, decisiones
adicionales indispensables ni redundancia sustancial con la spec; informe en
el plan, sección 5. No sustituye la posterior revisión del SDD completo.

Después el usuario aprobó el plan completo el 2026-11-08 y autorizó únicamente
preparar `tasks.md` desde spec y plan aprobados, sin decisiones nuevas ni código.
Preparadas 49 tareas pendientes con resultados observables, dependencias y
cobertura de los diez criterios; el desglose queda en borrador para aprobación
humana, sin implementación iniciada.
Revisión técnica independiente del SDD completo sin hallazgos, bloqueos ni
decisiones adicionales indispensables; informe en el plan, sección 7. No
sustituye la aprobación humana de las tareas ni autoriza implementar.

El 2026-11-09 el usuario aprueba FEAT-011 y autoriza implementarla. SDD completo
aprobado; en ese momento se inició la implementación, todavía sin aprobación
final ni cierre.

Herramienta y [guía](../../docs/evaluation/extraction/README.md) disponibles.
El [informe final](../../docs/evaluation/extraction/report.md) conserva
72 intentos de local-v2 y seis informes recalculados tras confirmación humana
explícita del usuario el 2026-11-09, sin cambios en pares, predicciones o métricas.
Aprobación final y cierre registrados: 49/49 tareas de FEAT-011, con
[evidencia](../features/FEAT-011-evaluacion-motores-extraccion/tasks.md#17-revisión-humana-informes-finales-y-cierre--2026-11-09).
RapidOCR es la recomendación de evaluación para una futura integración, que
requiere su propio SDD y autorización.

Secuencia prevista:

1. Cargar, listar y recuperar originales privados, con titularidad y estados
   de guardado correctos. Este recorrido puede funcionar sin extracción automática.
2. Definir documentos ficticios de prueba y resultados esperados para evaluar
   extracción, antes de elegir motor, formatos procesables y modo de ejecución.
3. Comparar herramientas locales contra ese conjunto y documentar resultados
   y recomendación, antes de elegir una para integrar.
4. Incorporar intentos de extracción y borradores que el titular pueda revisar,
   corregir y confirmar.
5. Consultar el historial confirmado con trazabilidad al documento original.

FEAT-012 cuenta con SDD completo aprobado e implementación autorizada el
2026-11-09. La revisión independiente del diseño no identificó hallazgos.
La implementación integra RapidOCR aislado mediante IPC, con los presupuestos
aprobados, revisión corregible y confirmados privados inmutables por documento.
La [evidencia](../features/FEAT-012-extraccion-revision-laboratorio/tasks.md)
registra integración real, pruebas, persistencia, revisión técnica y aprobación
final del usuario del 2026-11-10; 60/60 tareas completadas.

**Estado:** fase completada con la aprobación final de
[FEAT-013](../features/FEAT-013-historial-cronologico/tasks.md#14-revisión-final-y-cierre--2026-11-11)
el 2026-11-11, sin hallazgos técnicos pendientes. Posibles ajustes futuros se
definirán cuando el usuario los solicite. FEAT-012 está integrada en `main` mediante PR #10;
la evaluación de FEAT-011 está cerrada y la adopción en cuentas aprobada
separadamente en FEAT-012.
FEAT-009 resuelve carga, guardados incompletos y repetición. Un proveedor externo
requiere revisar su tratamiento de datos antes de utilizarlo.

### Fase 4 — Resumen y perfiles

**Objetivo:** gestionar el perfil y consultar un resumen de salud con procedencia
y visibilidad controladas.

**Dependencias:** identidad y definición de la procedencia de los datos.
El perfil básico puede avanzar tras identidad; un resumen alimentado por
extracciones depende también del recorrido documental.

| Feature | Estado | Documentación y evidencia |
|---|---|---|
| [FEAT-005 — Configuración inicial del perfil](../features/FEAT-005-perfil-resumen-inicial/spec.md) | Completada el 2026-11-03. | [Plan](../features/FEAT-005-perfil-resumen-inicial/plan.md) · [Tareas y cierre](../features/FEAT-005-perfil-resumen-inicial/tasks.md) |
| [FEAT-006 — Dashboard de inicio](../features/FEAT-006-dashboard-inicio/spec.md) | Completada el 2026-11-03 con aprobación final del usuario. | [Plan](../features/FEAT-006-dashboard-inicio/plan.md) · [Tareas y cierre](../features/FEAT-006-dashboard-inicio/tasks.md#15-revisión-final-y-cierre--2026-11-03), con evidencia de 83 pruebas frontend, 114 backend, copia limpia y capturas. |
| [FEAT-014 — Ampliación del perfil personal](../features/FEAT-014-ampliacion-perfil-personal/spec.md) | Completada; revisión final y cierre aprobados el 2026-11-11. | [Plan](../features/FEAT-014-ampliacion-perfil-personal/plan.md) aprobado · [Tareas y evidencia](../features/FEAT-014-ampliacion-perfil-personal/tasks.md), 274 pruebas backend y 172 frontend. |
| [FEAT-015 — Visibilidad del resumen de salud](../features/FEAT-015-visibilidad-resumen-salud/spec.md) | Completada el 2026-11-12 con aprobación final del usuario. | [Plan técnico](../features/FEAT-015-visibilidad-resumen-salud/plan.md) y [42/42 tareas](../features/FEAT-015-visibilidad-resumen-salud/tasks.md); 362 pruebas backend y 195 frontend, revisión técnica sin hallazgos. |
| [FEAT-016 — Búsqueda y consulta de perfiles](../features/FEAT-016-busqueda-perfiles/spec.md) | Completada el 2026-11-12 con revisión final y cierre aprobados por el usuario. | [Plan técnico](../features/FEAT-016-busqueda-perfiles/plan.md) y [50/50 tareas](../features/FEAT-016-busqueda-perfiles/tasks.md); 445 pruebas backend y 217 frontend correctas; revisión técnica y seguimiento sin hallazgos pendientes. |

FEAT-005 tiene spec, plan, tareas e implementación aprobados el 2026-11-02. Cuestionario
opcional y amigable, guardado por paso, reanudación y revisión/edición privada
implementados. El plan aprobado concreta registros relacionados en PostgreSQL
y control de versiones por paso. Controles registrados: 114 pruebas backend
y 63 frontend, copia limpia y revisión independiente sin hallazgos pendientes
tras las correcciones. Revisión final y cierre aprobados por el usuario el
2026-11-03; registro en la sección 15 de sus tareas.

FEAT-006, solicitada el 2026-11-03 y completada el mismo día. El usuario compartió
un diseño Figma y confirmó máxima fidelidad visual adaptando contenido y tamaño,
con funciones futuras como «Próximamente» sin datos ni acciones ficticias.
Posteriormente aceptó las seis propuestas de contenido e interacción: catálogo
del resumen, listas de tres entradas, indicador de medicamentos, edición en
`/perfil`, recordatorio y cambio visual limitado al dashboard; registro en la spec.
El usuario aprobó después la especificación completa el 2026-11-03 y autorizó
preparar un plan técnico de alto nivel, previa consulta de decisiones relevantes.
Confirmó reutilizar la API del perfil sin endpoint nuevo ni cambios de base de
datos y navegación móvil con panel lateral superpuesto. Después aprobó el plan
completo el mismo día y autorizó preparar tareas exclusivamente desde spec y plan.
Preparadas 38 tareas pendientes con dependencias y resultados observables, sin
decisiones nuevas. Revisión independiente del SDD completo sin hallazgos ni
decisiones adicionales necesarias; informe en el plan. El usuario aprobó las
tareas y autorizó implementar el mismo día. Tras resolver los permisos, se
obtuvieron contexto detallado, captura y originales de Figma. Implementados
resumen propio, estados, indicador declarado, recordatorio y menú móvil modal.
Pasan controles, 83 pruebas frontend, 114 backend y copia limpia; recorridos en
desarrollo/preview, capturas y límites en tareas, sección 12. Sin cambios backend,
dependencias nuevas ni lockfiles modificados. Revisión técnica independiente
sin hallazgos; informe en tareas, sección 13. Revisión final y cierre aprobados
por el usuario el 2026-11-03; registro en la sección 15 de tareas.

Trabajo restante de la fase:

- Evolución del resumen desde fuentes documentales y visibilidad, según su SDD futuro.
Identificación, búsqueda y consulta visible entre cuentas completadas en
FEAT-016, con aprobación final del usuario el 2026-11-12.

Dashboard propio, controles de visibilidad y vista previa completados. FEAT-016
mantiene independientes la consulta visible y la futura colaboración sobre
recursos privados.
La consulta en emergencias usa el panel propio o los campos visibles del perfil
entre cuentas autenticadas, respetando los permisos.

### Fase 5 — Colaboración

**Objetivo:** permitir consulta selectiva y aportes con aceptación del titular.

**Dependencias:** documentos, identidad, localización del destinatario e historial.

[FEAT-017 — Compartición selectiva de documentos](../features/FEAT-017-comparticion-documentos/spec.md):
Inició la preparación exclusiva de `spec.md` por solicitud del usuario del
2026-11-12. Confirmados original y metadatos con descarga, concesión directa hasta
revocación y una operación por documento/destinatario. Ambas partes requieren
usuario vigente al conceder; los permisos quedan ligados a las cuentas y cambiar
o retirar el usuario no los revoca. La consulta se suspende mientras el titular
esté inactivo y se recupera al reactivarlo si no fue revocada. El usuario aprobó
después la especificación completa el 2026-11-12 y autorizó únicamente preparar
el plan técnico, previa consulta sobre persistencia y separación de API. Confirmó
permiso estable por documento/destinatario con eventos y endpoints separados
para recibidos. Preparado el [plan](../features/FEAT-017-comparticion-documentos/plan.md)
como hoja de ruta de persistencia, comandos/autorización, API/descarga, React y
verificación. Después el usuario aprobó el plan completo el 2026-11-12 y autorizó
preparar exclusivamente [tasks.md](../features/FEAT-017-comparticion-documentos/tasks.md)
desde ambas fuentes, sin decisiones nuevas ni código. Preparadas sesenta tareas
pendientes, con dependencias, resultados observables y cobertura de CA-01–CA-14;
desglose en borrador para aprobación humana. La revisión independiente del SDD
completo terminó sin hallazgos ni decisiones adicionales indispensables;
[informe en el plan](../features/FEAT-017-comparticion-documentos/plan.md#5-revisión-del-diseño-sdd-completo--2026-11-12).
El usuario aprobó las tareas el 2026-11-12 y autorizó implementar y verificar
FEAT-017. Posteriormente el usuario confirmó la revisión final, solicitó cerrar
la feature y autorizó commits y publicación de la rama en GitHub el 2026-11-12.
Estado actual: **completada**, 60/60 tareas y sin hallazgos pendientes, con
[evidencia](../../docs/evidence/FEAT-017/README.md).
Aportes y aceptación entran después en preparación exclusiva de
[FEAT-018](../features/FEAT-018-aportes-informes/spec.md), por solicitud del
usuario del 2026-11-12. Confirmados informes por documento escritos dentro de
MEDLINK y el ciclo de borrador, envío, decisión, retirada y correcciones
vinculadas, con las reglas de permiso, conservación y consulta registradas en
la spec. Borrador completo con dieciocho criterios para revisión, sin aprobación
completa ni autorización de plan, tareas o código. Revisión preliminar independiente
sin hallazgos confirmados ni bloqueos; informe y límites en la spec. No sustituye
la revisión futura del SDD completo.

El usuario aprueba después la especificación completa el 2026-11-12 y solicita
preparar únicamente un plan técnico de alto nivel, directo y sin redundancia,
consultando previamente las decisiones relevantes todavía abiertas. No se
autorizan tareas ni implementación.

Antes de redactar el plan confirmó ampliar el permiso y sus operaciones,
mantener un registro de informe con ciclo de estados y combinar consultas de
historial en PostgreSQL. El [plan](../features/FEAT-018-aportes-informes/plan.md)
queda en borrador como hoja de ruta técnica, sin repetir el catálogo de reglas
de la spec, sin crear tareas y sin implementar código. Revisión preliminar
independiente sin hallazgos confirmados, decisiones técnicas indispensables
pendientes ni redundancia sustancial; informe en el plan. No sustituye la
revisión futura del SDD completo ni la aprobación humana del plan.

El usuario aprueba después el plan completo el 2026-11-12 y solicita crear
exclusivamente [tasks.md](../features/FEAT-018-aportes-informes/tasks.md) desde
spec y plan aprobados, sin decisiones nuevas ni código. Preparadas 72 tareas
pendientes, con dependencias anteriores y resultados observables, cubriendo
CA-01–CA-18. El desglose queda en borrador para revisión independiente del
SDD completo y aprobación humana; no se inicia implementación.
La revisión independiente del SDD completo terminó después sin hallazgos
confirmados, ampliaciones de alcance ni decisiones indispensables pendientes;
[informe en el plan](../features/FEAT-018-aportes-informes/plan.md#6-revisión-independiente-del-diseño-sdd-completo--2026-11-12).
Confirmadas fidelidad, granularidad y estructura de las 72 tareas; la aprobación
humana del desglose y la autorización para implementar se recibieron después:
el 2026-11-12 el usuario indicó «feat018 aprobada, marcala e implementala».
La implementación está verificada, con 551 pruebas backend y 270 frontend
correctas. Revisión técnica y seguimiento sin hallazgos pendientes. El usuario
aprueba después la revisión final y solicita cerrar FEAT-018 el 2026-11-12:
72/72 tareas completadas. La fase 5 queda completada en su alcance aprobado;
se mantienen las validaciones de compatibilidad diferidas.

1. Compartir recursos concretos con permisos de consulta y revocación.
2. Autorizar por separado la propuesta de informes.
3. Revisar y aceptar aportes antes de incorporarlos al historial, conservando
   autoría y contenido aceptado.

**Definido para FEAT-018:** vigencia, revocación, solicitudes repetidas, propuestas
pendientes, rechazo, corrección y efecto de cambios de permisos. Compartir no
concede acceso general ni recíproco al historial.

### Pulido previo a fase 6 — Prioridad solicitada el 2026-11-16

| Feature | Estado | Siguiente etapa |
|---|---|---|
| [FEAT-019 — Búsqueda de usuarios desde el header](../features/FEAT-019-busqueda-header/spec.md) | Completada; [18/18 tareas](../features/FEAT-019-busqueda-header/tasks.md), controles/evidencia y revisión técnica sin hallazgos pendientes. Revisión final y cierre aprobados el 2026-11-23. | Sin pendientes de cierre. |
| [FEAT-020 — Avatar de perfil elegible](../features/FEAT-020-avatar-perfil/spec.md) | Completada; [16/16 tareas](../features/FEAT-020-avatar-perfil/tasks.md), pruebas/controles/evidencia correctos y revisión técnica sin hallazgos. Revisión final y cierre aprobados el 2026-11-23. | Sin pendientes de cierre. |
| [FEAT-021 — Historial por tratamientos](../features/FEAT-021-historial-tratamientos/spec.md) | Completada. [20/20 tareas base y 10/10 de color](../features/FEAT-021-historial-tratamientos/tasks.md). Revisión final del usuario registrada el 2026-11-23. | Sin pendientes de cierre. |
| [FEAT-022 — Ventana de Exámenes](../features/FEAT-022-ventana-examenes/spec.md) | Completada. [18/18 tareas](../features/FEAT-022-ventana-examenes/tasks.md) y cierre aprobado el 2026-11-28. | Publicación de la rama autorizada. |
| [FEAT-023 — Medicamentos y otros tratamientos por separado](../features/FEAT-023-medicamentos-otros-tratamientos/spec.md) | Completada. [17/17 tareas](../features/FEAT-023-medicamentos-otros-tratamientos/tasks.md) y cierre aprobado el 2026-11-28. | Publicación de la rama autorizada. |
| [FEAT-024 — Medicamentos por tratamiento](../features/FEAT-024-medicamentos-por-tratamiento/spec.md) | Completada. [35/35 tareas](../features/FEAT-024-medicamentos-por-tratamiento/tasks.md) y cierre aprobado el 2026-12-01. | Publicación de la rama autorizada. |
| [FEAT-025 — Ventana de Consultas](../features/FEAT-025-ventana-consultas/spec.md) | En progreso. Implementada en desarrollo, con 13/14 [tareas](../features/FEAT-025-ventana-consultas/tasks.md), verificación y revisión técnica completadas el 2026-12-01. | Revisión final del usuario. |
| [FEAT-026 — Landing pública](../features/FEAT-026-landing-publica/spec.md) | En progreso. Implementada en desarrollo, con 10/11 [tareas](../features/FEAT-026-landing-publica/tasks.md), verificación y revisión técnica completadas. El ajuste de carrusel y mascota completó sus ocho tareas. | Revisión final del usuario. |
| [FEAT-027 — Exámenes y actividad reciente en Inicio](../features/FEAT-027-paneles-recientes-inicio/spec.md) | En progreso. Implementación, verificación y revisión técnica completadas. [Nueve de diez tareas](../features/FEAT-027-paneles-recientes-inicio/tasks.md) completadas el 2026-12-02. | Revisión final del usuario. |
| [FEAT-028 — Calendario de consultas y medicamentos](../features/FEAT-028-calendario/spec.md) | Ajuste de horarios disponible en desarrollo y con revisión técnica completada. [12/12 tareas del ajuste](../features/FEAT-028-calendario/tasks.md#9-tareas-del-ajuste-de-horarios). | Revisión final del usuario. |
| [FEAT-029 — Notificaciones de consultas y medicamentos](../features/FEAT-029-notificaciones/spec.md) | En progreso. Disponible en desarrollo local, con verificación y revisión técnica completadas. [11 de 12 tareas](../features/FEAT-029-notificaciones/tasks.md) completadas el 2026-12-03. | Revisión final del usuario. |

Este ajuste modifica la interacción del header e incorpora coincidencias
parciales por usuario para ese recorrido. Conserva las búsquedas existentes y
los permisos; no reabre el cierre de FEAT-006 o FEAT-016 ni inicia fase 6.

El 2026-11-23 el usuario solicita además organizar el historial por tratamientos.
FEAT-021 prepara esa ampliación antes de la fase 6. La consulta implementada
en FEAT-013 es la base de la cronología que contempla el plan.

### Fase 6 — Soporte y administración

**Objetivo:** atender incidencias y gestionar la plataforma con acciones diferenciadas.

**Dependencias:** roles, operaciones reales y estados técnicos de las funciones
implementadas. El [alcance inicial de FEAT-030](../features/FEAT-030-panel-administracion/spec.md)
está aprobado, junto con el [plan](../features/FEAT-030-panel-administracion/plan.md).
La primera entrega de Administración está implementada y verificada en un
entorno aislado, con revisión técnica completada. Quedan la revisión final
del usuario y la preparación de Soporte.

- Soporte: atención de incidencias, consulta de estados técnicos y escalamiento.
- Administrador: gestión de cuentas, roles del personal y supervisión administrativa.
- Auditoría de las actuaciones sensibles desde que se implementen.

**Por resolver:** detalles operativos de Administración y catálogo de
operaciones, información consultable y permisos de Soporte.
El personal no obtiene acceso general a documentos privados ni permiso para
aceptar informes en nombre del titular.

### Fase 7 — Integración y entrega

**Objetivo:** demostrar el MVP completo con evidencia y limitaciones documentadas.

**Dependencias:** capacidades anteriores requeridas para el MVP.

1. Verificar los recorridos completos de la sección 5 con datos ficticios.
2. Consolidar documentación, resultados y limitaciones de las verificaciones.
3. Preparar el entorno de entrega cuando se acuerde su alcance.

**Por resolver para un despliegue:** alojamiento, HTTPS, almacenamiento privado,
secretos, respaldos y restauración. No hay calendario ni responsables asignados.
La seguridad, las pruebas y la documentación se trabajan en cada feature desde
su inicio; esta fase consolida esa evidencia.

## 3. Decisiones pendientes

Esta tabla reúne decisiones que se resolverán al preparar el trabajo afectado.
Los acuerdos ya confirmados se conservan en la misión y en el SDD de cada feature.

| Área | Decisiones a concretar |
|---|---|
| Cuentas y personal | Recuperación de cuentas, asignación de roles y acciones fuera del acceso básico. |
| Documentos | Validación detallada, ciclo de guardado y tratamiento de cargas incompletas o repetidas. Formatos, límite y metadatos tienen acuerdos parciales en la misión. |
| Procesamiento e historial | FEAT-010 y FEAT-011 completaron conjunto y evaluación. FEAT-012 completada el 2026-11-10; FEAT-013 completada con aprobación final el 2026-11-11; fase 3 completada. |
| Dashboard y perfiles | Presentación del resumen, procedencia, actualización, campos visibles, identificación y búsqueda. |
| Compartición e informes | Recursos, operaciones, vigencia, revocación, aceptación, rechazo y correcciones. |
| Soporte y administración | Operaciones, información técnica consultable y registro de actuaciones. |
| Eliminación | Retención, tratamiento de originales y referencias, y trazabilidad. |
| Entrega desplegada | Alojamiento, HTTPS, almacenamiento privado, secretos, respaldos y restauración. |

Una decisión pendiente impide implementar el comportamiento que dependa de ella,
sin detener trabajo independiente ya autorizado.

## 4. Validaciones diferidas

### Compatibilidad diferida de FEAT-001

Por reducción aprobada el 2026-10-27, el cierre de la base frontend admite la
evidencia macOS con versiones fijadas en entorno temporal y navegador integrado,
sin exigir instalación global mediante instaladores específicos.

Por ajuste aprobado el 2026-10-31, Windows/PowerShell y la matriz real de
navegadores y teléfonos quedan fuera de los requisitos actuales de cierre y
avance. Sustituye el compromiso previo de exigirlas al primer recorrido funcional.
Se mantiene el diseño adaptable y su comprobación en el entorno disponible;
las verificaciones no ejecutadas no se consideran exitosas.

Retomar cuando se acuerde su ejecución y haya equipos:

| Entorno | Navegadores objetivo |
|---|---|
| macOS | Chrome, Edge, Firefox y Safari. |
| Windows | Chrome, Edge y Firefox; recorrido con PowerShell. |
| Android | Chrome. |
| iPhone | Safari. |

Registrar versiones reales, desarrollo y previsualización, contenido, estilos,
consola y desbordamiento a 360 y 1280 px en escritorio y al ancho nativo en
móviles. Los procedimientos están en T16–T20 de las
[tareas de FEAT-001](../features/FEAT-001-inicializacion-frontend/tasks.md)
y T38–T42 de las
[tareas de FEAT-003](../features/FEAT-003-identidad-acceso/tasks.md#validación-diferida-fuera-del-cierre--decisión-del-2026-10-31).
Los futuros entornos comprobarán las versiones requeridas sin imponer un
instalador específico como criterio de aceptación.

## 5. Recorridos de demostración del MVP

La entrega debe permitir comprobar, con cuentas y documentos ficticios:

1. Registro e inicio/cierre de sesión, sin acceso a recursos privados ajenos.
2. Carga y recuperación de un original, incluidos errores de almacenamiento.
3. Procesamiento de casos seleccionados, revisión y trazabilidad desde el
   historial hasta el documento original.
4. Resumen propio y consulta de campos visibles desde otra cuenta, sin entregar
   datos o documentos privados.
5. Compartición selectiva, cambios de permisos y consulta limitada al alcance.
6. Propuesta, aceptación e incorporación de informes con autoría, sin duplicados
   ni propuestas pendientes dentro del historial aceptado.
7. Atención de incidencias y acciones administrativas con permisos diferenciados.

Los criterios detallados y su evidencia pertenecen a cada feature. Distinguir
pruebas automatizadas, recorridos manuales y limitaciones.

## 6. Seguimiento y fuentes

### Estados de las features

| Estado | Significado |
|---|---|
| Pendiente | Registrada para SDD, sin implementación iniciada. |
| En progreso | Spec, plan y tareas aprobados, con implementación iniciada. Puede estar pendiente de revisión final. |
| Completada | Criterios comprobados, documentación actualizada y aprobación final del usuario. |

Asignar un identificador consecutivo `FEAT-XXX` solo al entrar formalmente a SDD.
Las capacidades futuras sin especificar no reciben identificadores. Un borrador,
la integración en `main` o las tareas ejecutadas no sustituyen aprobaciones.

Este roadmap conserva el orden y el estado global. Las aprobaciones y la evidencia
detallada quedan en el SDD de cada feature; `tasks.md` mantiene su avance individual.
El historial de cambios queda en [docs/changelog.md](../../docs/changelog.md).

Actualizar al registrar una feature, iniciar implementación o cerrar su revisión
final. Un cambio de alcance se refleja primero en su SDD y después en sus
dependencias y orden. La reorganización del 2026-11-03 conserva las fases,
los acuerdos y el orden existentes. El cierre posterior de FEAT-004 y FEAT-005
se registra por aprobación final del usuario ese mismo día, sin iniciar otra feature.
Posteriormente el usuario solicitó preparar el dashboard como FEAT-006; su
entrada a SDD no inició implementación ni aprobó la especificación por sí sola.
La spec fue aprobada después el mismo día y se autorizó preparar el plan técnico,
posteriormente aprobado. Después se autorizaron preparar las tareas y, en un
mensaje posterior, se aprobaron con implementación y verificación autorizadas.
El acceso de Figma se resolvió después y se obtuvo la referencia completa.
La implementación y sus controles quedaron disponibles; posteriormente el usuario
aprobó expresamente el resultado y el cierre el mismo día. No se inicia otra
feature por este cierre.

No se asignan semanas, fechas de entrega ni responsables sin acordar el plazo y
la disponibilidad del equipo. Trasladar el orden técnico al cronograma académico
cuando se confirmen esos datos.

Fuentes: [misión](mission.md), [stack](tech-stack.md),
[arquitectura](architecture.md), [convenciones](conventions.md)
y [AGENTS.md](../../AGENTS.md). Cada documento conserva sus aprobaciones propias.
La aprobación del roadmap acuerda dirección y orden, sin aprobar futuras
especificaciones ni autorizar su implementación.
