# MEDLINK — Misión y alcance del producto

Estado: Aprobado como definición de producto.
Fecha de preparación: 2026-10-15.
Última actualización: 2026-12-01.
Aprobación del documento completo: Usuario, 2026-10-22.
Aclaraciones parciales sobre carga documental confirmadas: Usuario, 2026-10-31.
Aclaraciones parciales sobre configuración inicial confirmadas: Usuario, 2026-11-02.

## 1. Propósito

MEDLINK es una plataforma de historial médico personal que permite guardar,
organizar y consultar documentos y antecedentes de salud cuando se necesiten,
incluidas situaciones de emergencia.

Su función principal es reunir la historia de salud de cada usuario en un
espacio personal, facilitar su consulta y conservar la procedencia de la
información. Los perfiles y la colaboración entre usuarios complementan esa
función: el titular puede compartir documentos y autorizar aportes que solo
se incorporan a su historial cuando él los acepta.

La consulta en emergencias se apoya en un resumen de salud en el panel principal
del titular y en la búsqueda de perfiles por otros usuarios con sesión iniciada.
En el perfil ajeno se muestran los datos de salud que el titular haga visibles;
los documentos e información privada conservan sus permisos específicos.

## 2. Problema que aborda

Los antecedentes de salud suelen estar distribuidos entre centros médicos,
correos, archivos PDF, fotografías y documentos físicos. Esta dispersión dificulta
encontrarlos, ordenarlos y presentarlos en una consulta o cuando se necesitan
con rapidez.

MEDLINK busca centralizarlos, relacionar los originales con datos estructurados
y revisados, y permitir que el usuario identifique la fuente de cada antecedente.

## 3. Cuenta, perfil y participación

### Cuenta común y perfil

Las personas utilizan el mismo tipo de cuenta de usuario, con su perfil y su
historial médico personal. Pueden indicar su profesión en el perfil, incluida
la de médico. Es información declarada por la persona; MEDLINK no verifica
sus credenciales profesionales ni presenta ese dato como una acreditación.

Una misma cuenta puede administrar su historia y participar en la de otra persona
con autorización. La profesión declarada no concede acceso a otros historiales
ni permiso para aportar informes por sí sola.

Los usuarios pueden buscar perfiles dentro de MEDLINK y consultar sus datos
visibles. El titular decide qué datos de salud del resumen muestra a otros
usuarios. Esa visibilidad no permite abrir documentos privados ni proponer
informes sin autorización específica. El método de búsqueda, la identificación
del perfil correcto y los controles de visibilidad se detallarán en su feature.

### Titular de la información

Persona a quien pertenece el historial. Administra sus documentos, revisa datos
extraídos, decide qué comparte y con quién, autoriza aportes y acepta su
incorporación a su historia.

En el MVP, cada cuenta administra únicamente la historia de su titular.
Las historias de familiares o dependientes quedan fuera de esta primera versión.

### Destinatario y autor de aportes

Persona autorizada para consultar información seleccionada de otro usuario.
Puede ser cualquier persona elegida por el titular, incluidos profesionales de
salud. Si también recibe permiso para aportar, puede proponer un informe para
la revisión y aceptación del titular.

El permiso de consulta por sí solo no permite aportar ni modificar antecedentes
existentes. Ser titular, destinatario o autor describe la participación sobre
información concreta; no constituye una categoría de cuenta exclusiva.

El titular elige a quién autoriza según su relación con esa persona. MEDLINK
conserva la identidad de la cuenta autora y la aceptación del titular.

### Resumen de salud y consulta en emergencias

El panel principal del titular muestra un resumen con datos como alergias, grupo
sanguíneo y enfermedades crónicas. Puede consultarlo y mostrarlo cuando lo necesite.
Si otra persona busca su perfil, accede a la parte del resumen que el titular
haya elegido hacer visible. Este acceso no exige que el visitante declare ser médico.

La información se presenta según su disponibilidad y procedencia, sin inventar
valores. El catálogo de campos, su actualización y su ingreso manual o a partir
de documentos se definirán en la feature del resumen de salud.

### Roles de la plataforma

La evaluación exige un mínimo de tres roles. El usuario acepta provisionalmente
Usuario, Soporte y Administrador como distribución de trabajo el 2026-10-21.

| Rol | Responsabilidad inicial | Límites |
|---|---|---|
| Usuario | Gestionar su perfil, resumen de salud e historial; decidir visibilidad; compartir documentos y proponer o aceptar informes según permisos. | Acceso a información ajena según visibilidad o autorización. |
| Soporte | Atender incidencias reportadas, consultar estados técnicos de carga y procesamiento, registrar atención y escalar problemas. | Sin asignar roles, modificar antecedentes médicos ni leer historiales privados por su función de soporte. |
| Administrador | Gestionar cuentas, roles del personal, suspensiones, configuración administrativa y auditoría de las acciones de soporte. | Sin permisos implícitos para leer historiales privados, modificar antecedentes o aceptar informes por el titular. |

Los permisos detallados, la asignación de roles y las acciones disponibles en
cada panel se especificarán en sus features. La elección es provisional y no
implica que esos paneles estén implementados ni que la matriz de permisos esté
aprobada en detalle.

Titular y destinatario describen la participación sobre datos concretos; no se
cuentan como roles globales separados. La profesión médica declarada no
constituye un rol especial.

## 4. Capacidades previstas para el MVP

1. Registro, inicio de sesión y gestión de un perfil personal con profesión declarada.
2. Carga, clasificación, conservación y consulta de documentos médicos, como
   exámenes, recetas e informes, asociados al titular correcto.
3. Extracción y estructuración de datos para un conjunto acotado de documentos,
   con revisión, corrección y confirmación por el titular.
4. Consulta del historial cronológico y de sus documentos de origen.
5. Selección de información para compartir con otra cuenta mediante permisos.
6. Propuesta de informes por un usuario autorizado y aceptación del titular
   antes de incorporarlos a su historial.
7. Resumen de salud en el panel principal, con datos como alergias, grupo
   sanguíneo y enfermedades crónicas, y selección de los datos visibles.
8. Búsqueda de perfiles y consulta de sus datos visibles entre usuarios con sesión
   iniciada, también como apoyo en situaciones de urgencia.
9. Protección del acceso, guardado y recuperación coherentes, y trazabilidad de
   las acciones relevantes.
10. Atención de incidencias por Soporte y gestión de cuentas, roles del personal
    y supervisión administrativa por Administrador, con permisos diferenciados.

Los formatos que se puedan almacenar y los documentos que se puedan procesar
automáticamente se definirán por separado. Admitir un archivo no garantiza
que el procesamiento reconozca su contenido.

La compartición distingue consulta y aporte. La selección de recursos, la
vigencia y la revocación se concretarán en su feature. Autorizar un documento
no concede acceso general al historial ni acceso recíproco al del destinatario.

Un informe propuesto permanece fuera del historial aceptado hasta que el titular
aprueba incorporarlo. Se conservará quién lo escribió y quién aceptó su
incorporación. El tratamiento de propuestas pendientes, rechazo, corrección y
modificación posterior se definirá en su feature.

Estas capacidades expresan lo que se busca construir; sus criterios detallados
se establecerán mediante SDD. No representan funcionalidades ya implementadas.

## 5. Recorrido principal

Una persona entra a su cuenta, carga un documento y puede recuperarlo una vez
guardado correctamente. MEDLINK conserva el original e intenta extraer los
campos admitidos. El resultado queda pendiente de revisión; el titular puede
corregirlo, confirmarlo o descartarlo antes de incorporarlo al historial confirmado.
La fecha de carga se distingue de la fecha del evento de salud.

En su panel principal consulta su resumen de salud. Decide qué datos hace
visibles en su perfil para que otra persona pueda consultarlos al buscarlo
desde su propia cuenta, sin obtener por ello acceso a documentos privados.

El usuario consulta sus documentos y antecedentes cuando los necesita, y puede
volver desde un antecedente al original. Si decide colaborar con otra persona,
selecciona los documentos y autoriza su consulta o también la propuesta de informes.

Por ejemplo, Nicolás y Ana tienen cuentas normales y cada uno administra su
propio historial. Ana declara ser médica en su perfil. Nicolás la conoce y le
concede permiso para consultar sus exámenes y aportar un informe. Ana consulta
lo autorizado y presenta su aporte. Nicolás lo revisa y, si lo acepta, el informe
se incorpora a su historial conservando a Ana como autora y la aceptación de
Nicolás. Esa relación no concede a Nicolás acceso al historial de Ana.

Si el guardado falla, el sistema no comunica una carga exitosa. Si falla la
extracción, informa el problema y conserva el original guardado. Un documento
almacenado, unos datos extraídos y un informe aceptado son estados diferentes.

## 6. Principios del producto

- Prioridad a la organización y consulta del historial médico personal.
- Control del titular sobre los accesos y la incorporación de aportes ajenos.
- Acceso limitado a los recursos y operaciones autorizados.
- Visibilidad de datos de salud elegida por el titular y separada del acceso
  a documentos e historial privado.
- Procedencia verificable: original para datos extraídos y autoría para informes.
- Distinción entre datos pendientes, informes propuestos y registros aceptados.
- Comunicación clara de guardado, procesamiento, fallos y datos desconocidos.
- Interfaz en español y desarrollo incremental guiado por especificaciones.

La aceptación del titular autoriza la incorporación al historial. No equivale a
una acreditación del autor ni a una validación clínica por parte de MEDLINK.

## 7. Límites y decisiones pendientes

MEDLINK organiza y facilita la consulta de información. Las valoraciones
aportadas por personas se atribuyen a sus autores. La aplicación no diagnostica
ni recomienda tratamientos por sí misma ni sustituye al profesional de salud.

La referencia a una red social profesional explica los perfiles y la interacción
entre cuentas. No incorpora por sí sola publicaciones públicas, seguidores,
mensajería o un feed a este MVP.

Quedan pendientes de especificación:

- Resumen de salud: catálogo completo de campos, procedencia, ingreso,
  actualización y configuración inicial de visibilidad.
- Búsqueda y consulta de perfiles: identificación del titular correcto, campos
  de búsqueda y controles de visibilidad. El apoyo en emergencias utiliza el
  resumen propio o los datos visibles del perfil; no se asumen consulta sin
  sesión, códigos QR, acceso sin conexión ni disponibilidad continua garantizada.
- Permisos detallados, asignación y paneles de los roles provisionales Usuario,
  Soporte y Administrador; flujo de atención y escalamiento de incidencias.
- Identificación de destinatarios y permisos sobre documentos, vigencia,
  revocación y ciclo de revisión de informes.
- Reglas detalladas de carga documental, campos extraíbles, herramientas de
  procesamiento y métricas.
- Recuperación de cuentas, retención, eliminación, alojamiento y respaldos.

Para la futura carga de documentos, el usuario confirmó el 2026-10-31 PDF,
JPG/JPEG y PNG, un archivo por envío de hasta 10 MiB, con título obligatorio,
categoría (examen, receta, informe u otro) y fecha del documento opcional,
separada de la fecha de carga. El 2026-11-01 solicitó preparar navegación como
FEAT-004 y planificar documentos cuando corresponda. Se conservan únicamente
esas confirmaciones; el borrador previo de documentos se retira de SDD y no se
le asigna un nuevo identificador. Las demás reglas, incluidas repetición,
validación detallada y ciclo de guardado, se acordarán en su futura especificación.

El 2026-11-02 el usuario solicitó planificar el recorrido de personalización
posterior a crear la cuenta y confirmó usar un nombre para mostrar y permitir
omitir la configuración y completarla después. Estas dos decisiones se retoman
en el [FEAT-005](../features/FEAT-005-perfil-resumen-inicial/spec.md).
Después solicitó que todas las preguntas se presenten de forma amigable y
aceptó la propuesta de nombre, alergias, condiciones, medicamentos, otras
terapias, grupo sanguíneo y fecha de nacimiento; estos dos últimos datos son
opcionales. Medicamentos y otras terapias tienen preguntas independientes.
La propuesta aceptada mantiene cirugías y contacto de emergencia para más
adelante. Posteriormente confirmó separar el dashboard principal en otra
feature: FEAT-005 prepara cuestionario, guardado y revisión/edición del perfil,
con acceso desde el inicio básico existente. Después aceptó las propuestas de
guardado por paso, límites, privacidad inicial y reanudación en el siguiente
paso al último guardado. Aclaró que el cuestionario aparece automáticamente solo
en el primer ingreso; una cuenta que lo omita no vuelve a recibirlo y tendrá
un mensaje para completar el perfil en el futuro dashboard. Después aprobó la
especificación completa de FEAT-005 el 2026-11-02 y autorizó preparar el plan
técnico, previa consulta de decisiones relevantes. Esa aprobación no autoriza
tareas ni implementación; posteriormente aprobó el plan y autorizó preparar
el desglose de tareas el mismo día. Posteriormente aprobó las tareas y solicitó
marcar e implementar FEAT-005, el 2026-11-02. El 2026-11-03 aprobó el resultado
de FEAT-004 y FEAT-005, quedando ambas cerradas. La evidencia y las decisiones
técnicas quedan en cada feature y su estado global en el roadmap.

El MVP original excluía la agenda de consultas. El 2026-12-01 el usuario aprobó
la [ventana de Consultas](../features/FEAT-025-ventana-consultas/spec.md) como
agenda privada de anotaciones manuales sobre próximas consultas. El alcance de
esa ampliación queda en su especificación. Las integraciones con centros médicos,
la importación automática de fichas, la telemedicina y una aplicación móvil
nativa quedan fuera del alcance aprobado. La demostración utilizará datos ficticios.

El 2026-12-02 el usuario aprobó la [ventana privada de Calendario](../features/FEAT-028-calendario/spec.md).
Reúne las citas anotadas en Consultas y permite programar medicamentos
permanentes o con fechas de inicio y término, con registro diario del titular.

## 8. Criterios de éxito del MVP

- El usuario puede guardar y recuperar documentos desde su cuenta sin perder
  su asociación con el titular ni presentar cargas incompletas como exitosas.
- Puede gestionar un perfil con profesión declarada que no concede privilegios.
- Su panel muestra el resumen de salud disponible y puede seleccionar qué datos
  son visibles para otros usuarios.
- Otro usuario con sesión puede buscar su perfil y consultar únicamente los
  campos visibles, sin obtener acceso a documentos privados ni permisos de aporte.
- El procesamiento de los casos seleccionados produce datos revisables y
  comunica fallos; conserva el original y permite verificar los datos contra él.
- El historial distingue los registros aceptados de datos o informes pendientes.
- Otro usuario accede únicamente a lo autorizado y solo propone informes si
  tiene permiso; el titular decide su incorporación y se conserva la autoría.
- Soporte y Administrador disponen de acciones diferenciadas según sus funciones,
  sin obtener por su rol acceso general a historiales privados ni permiso para
  aceptar informes por el titular.
- Los controles de acceso, persistencia, extracción y aceptación cuentan con
  pruebas y resultados documentados.

Los casos de prueba detallados del resumen y de visibilidad de perfiles, las
métricas de extracción y los tiempos aceptables se definirán antes de implementar
y evaluar esas features.

## 9. Decisiones confirmadas

| Tema | Decisión | Confirmación del usuario |
|---|---|---|
| Historia por cuenta | Solo la del titular, sin familiares ni dependientes en el MVP. | 2026-10-15. |
| Destinatarios | Cualquier persona autorizada, incluidos profesionales de salud. | 2026-10-15. |
| Cuenta común | La misma cuenta permite gestionar el historial propio y colaborar con otros mediante permisos. | 2026-10-21. |
| Aportes | Un informe ajeno se incorpora cuando el titular lo acepta, conservando su autoría. | 2026-10-21. |
| Perfil | Permite indicar una profesión declarada, sin acreditación profesional de MEDLINK ni permisos automáticos. | 2026-10-21. |
| Prioridad del producto | Historial personal y consulta cuando se necesite, incluidas emergencias; los perfiles e interacción lo complementan. | 2026-10-21. |
| Resumen de salud | El panel propio muestra datos como alergias, grupo sanguíneo y enfermedades crónicas. | 2026-10-21. |
| Nombre del perfil | Nombre para mostrar, sin requerir un identificador único. | 2026-11-02; confirmación parcial de FEAT-005. |
| Configuración inicial | Puede omitirse y completarse después. | 2026-11-02; confirmación parcial de FEAT-005. |
| Ofrecimiento inicial | Cuestionario automático solo al primer ingreso. Omitir no lo vuelve a abrir: el futuro dashboard mostrará un mensaje para completar el perfil. | 2026-11-02. |
| Alcance del dashboard | El panel principal se especificará en otra feature; FEAT-005 se limita a configurar y gestionar el perfil. | 2026-11-02. |
| Preguntas iniciales | Nombre, alergias, condiciones, medicamentos, otras terapias, grupo sanguíneo y fecha de nacimiento; estos dos últimos opcionales. Presentación amigable y preguntas independientes para medicamentos y otras terapias. | 2026-11-02; aceptación de la propuesta de preguntas, sin aprobar la spec completa. |
| Consulta por perfiles | Otros usuarios con sesión pueden buscar el perfil y ver los datos que el titular haga visibles; documentos privados y aportes conservan permisos específicos. | 2026-10-21. |
| Exigencia académica | Se requieren como mínimo tres roles. | 2026-10-21. |
| Roles provisionales | Usuario, Soporte y Administrador aceptados como distribución inicial; permisos y paneles por especificar. | 2026-10-21; aceptación provisional. |

Las confirmaciones anteriores fueron parciales. El usuario aprobó el documento
completo el 2026-10-22 como definición de producto y alcance del MVP. Los
mecanismos pendientes de la sección 7 se resolverán en las features pertinentes;
la distribución de roles conserva el carácter provisional indicado. La aprobación
de la misión no aprueba especificaciones futuras ni inicia implementación.

## 10. Antecedentes

La definición recoge las aclaraciones del usuario y los antecedentes académicos
del repositorio hermano `../Capstone_Chavarria_Perez_Yanez-main/`:

- [Arquitectura inicial](../../../Capstone_Chavarria_Perez_Yanez-main/Fase_2/Evidencias_Proyecto/ARQUITECTURA/Arquitectura_inicial_MEDLINK.md).
- [Modelo inicial de datos](../../../Capstone_Chavarria_Perez_Yanez-main/Fase_2/Evidencias_Proyecto/MODELO_DATOS/Modelo_datos_inicial_MEDLINK.md).
- [Mockups](../../../Capstone_Chavarria_Perez_Yanez-main/Fase_2/Evidencias_Proyecto/MOCKUPS/).
- Guías grupales de definición y avance en las carpetas de fases 1 y 2.

Los diseños académicos son propuestas iniciales. Las decisiones posteriores
registradas aquí incluyen la colaboración y aceptación de informes, que amplían
su planteamiento de lectura compartida. El flujo de trabajo del agente se define
en [`AGENTS.md`](../../AGENTS.md).
