# FEAT-010 — Plan técnico de preparación de la evaluación

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-07.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-07.
Aprobación del plan completo: Usuario, 2026-11-07.
Autorización vigente: Tareas e implementación aprobadas por el usuario el 2026-11-08.
Estado de la feature: Completada; revisión final y cierre aprobados por el usuario el 2026-11-08.

## 1. Enfoque y decisiones técnicas

Preparar herramientas locales independientes de Django y un conjunto de
evaluación versionado, dentro del repositorio existente y conforme a
[arquitectura](../../constitution/architecture.md),
[stack](../../constitution/tech-stack.md) y
[convenciones](../../constitution/conventions.md). Los campos, casos, métricas
y criterios de aceptación permanecen en la spec; este plan concreta su ejecución.

Antes de redactarlo, el usuario confirmó generación reproducible mediante scripts
Python y ReportLab, sin servicios externos; registro en la
[spec, sección 13](spec.md#13-aclaración-confirmada-para-el-plan--2026-11-07).

| Área | Elección técnica |
|---|---|
| Entorno | Python 3.13.18 y uv existentes. Añadir ReportLab 5.1.0 al grupo `dev` del backend, con resolución en `uv.lock`; reutilizar Pillow 13.0.0, pypdf 7.0.0 y biblioteca estándar. |
| Herramientas | Scripts en `src/backend/tools/laboratory_evaluation/`, sin importar modelos ni inicializar Django. Ejecución con la imagen de desarrollo existente, sin red, credenciales ni volúmenes de datos de la aplicación. |
| Material de evaluación | `docs/evaluation/laboratory/`: definiciones de generación, archivos finales, catálogo, referencias JSON, guía y plantilla de informe. Versionado normal de Git; las regeneraciones se escriben en una ubicación temporal. |
| Tipografía | Reutilizar `K2D-Regular.ttf` ya versionada, identificando sus bytes y conservando la referencia a su licencia; cargar la misma fuente local en PDF e imágenes. |

La compatibilidad declarada de ReportLab con Python 3.13 se contrastó en fuentes
oficiales. La resolución e instalación conjunta se comprobarán al implementar;
esta preparación no cambia dependencias ni acredita su instalación.

## 2. Hoja de ruta técnica

### 1. Definir las entradas de generación y la identidad del conjunto

Representar contenido ficticio, distribución de páginas y transformaciones como
datos JSON en UTF-8. Relacionar los identificadores y familias de la spec con
los archivos finales. Mantener separados esos datos de generación de los
resultados esperados, para que estos últimos no se den por correctos solo por
haber servido de entrada al generador.

Registrar versión del conjunto y del formato de referencia, herramientas,
parámetros, fuente y SHA-256 de archivos y referencias en un catálogo verificable.
Usar rutas relativas al conjunto; detectar entradas faltantes o repetidas y
referencias a otra versión antes de permitir su uso como base de evaluación.

### 2. Generar PDF e imágenes de manera controlada

Usar ReportLab para PDF con texto y páginas de tabla; Pillow para dibujar las
variantes rasterizadas a partir del mismo contenido y disposición. Envolver las
páginas de imagen con ReportLab para los PDF rasterizados, sin añadir una capa
de texto oculta. Aplicar inclinación, compresión e ilegibilidad según los casos
de la spec, manteniendo visible la leyenda ficticia.

Fijar fuentes, dimensiones, parámetros de imagen y metadatos variables, incluida
la configuración de salida invariante de PDF. Generar en un directorio temporal
sin sobrescribir el conjunto revisado. Comparar dos generaciones en el mismo
entorno fijado; una diferencia de bytes exige explicación y revisión, no una
actualización automática de los hashes de referencia.

### 3. Construir y revisar las referencias sobre los archivos finales

Preparar JSON por caso con estado global, filas identificables y campos con
valor, ausencia o ambigüedad explícitos. Asociar cada dato a página y ubicación
de fila/columna; conservar texto de origen y fecha normalizada cuando corresponda.
Representar los conflictos sin resolverlos con información de la generación.

Abrir cada PDF final en un visor local y revisar todas sus páginas, además de
las imágenes finales. Contrastar visualmente cada referencia y registrar revisor,
versión y hashes revisados, con capturas localizables. La imagen usada para
fabricar un PDF no sustituye la revisión del PDF resultante. Cualquier cambio
posterior en archivo o referencia invalida ese registro hasta volver a revisarlo.

### 4. Preparar la guía y el informe de evaluación futura

Traducir las reglas de la spec a un procedimiento de comparación por caso:
correspondencia uno a uno usando procedencia y fila, normalizaciones permitidas
y cálculo de conteos y métricas. Documentar cómo tratar predicciones adicionales,
duplicados, campos sin valor y formatos no soportados sin ocultar casos.

Entregar una plantilla JSON de informe con los datos de identificación del
conjunto y espacio para configuración, entorno, resultados y tiempos. Mantener
esos resultados como pendientes; no implementar un evaluador automático ni
ejecutar extracción en esta entrega.

### 5. Verificar y entregar el conjunto reproducible

Comprobar catálogo, esquema de las referencias, hashes, relaciones entre casos y
cobertura de la spec mediante un verificador local de artefactos. Reutilizar el
inspector de FEAT-009 en un proceso separado con sus límites, más comprobaciones
de tamaño y cantidad, sin crear registros ni acceder a storage. Usar pypdf para
comprobar estructura, páginas y distinción entre PDF con texto y rasterizados,
sin extracción de datos de salud. La revisión visual confirma legibilidad y
correspondencia; la validación estructural no la sustituye.

Verificar instalación limpia con el lockfile, ejecutar Ruff sobre las herramientas
y repetir generación y comprobación en el entorno fijado. Documentar los comandos
reales al implementarlos, junto a evidencia y límites por criterio en las futuras
tareas. Actualizar la guía de uso, README, índice documental, roadmap y changelog;
solicitar revisión independiente de herramientas, artefactos y evidencia antes de
entregar para revisión final del usuario.

## 3. Fundamento y estado de revisión

Consultados el 2026-11-07: [ReportLab 5.1.0 y compatibilidad declarada](https://pypi.org/project/reportlab/5.1.0/),
[generación PDF con canvas](https://docs.reportlab.com/reportlab/userguide/ch2_graphics/),
[fuentes TrueType](https://docs.reportlab.com/reportlab/userguide/ch3_fonts/),
[dibujo con Pillow 13.0.0](https://pillow.readthedocs.io/en/stable/reference/ImageDraw.html)
y [formatos de imagen](https://pillow.readthedocs.io/en/stable/handbook/image-file-formats.html).
La fuente local y su licencia constan en el
[inventario de recursos](../../../src/frontend/src/shared/assets/README.md).

Revisión del principal: cinco etapas técnicas derivadas de la spec, sin repetir
sus tablas de campos, casos ni fórmulas ni convertir el plan en tareas. Verificados
seis documentos, 163 enlaces locales/anclas, UTF-8/LF, salto final, espacios y
`git diff --check`, sin incidencias. Comprobados estados de aprobación y carpeta
con solo spec y plan. No se ejecutaron pruebas de aplicación ni instalaciones
por este cambio documental.

Revisión preliminar independiente de `technical-reviewer`, con contexto nuevo,
frente a HEAD `80838a2f9f82a62e95bfb1e9de5cb89ef333eb94`: sin hallazgos demostrables,
bloqueos ni decisiones adicionales indispensables. Confirmó viabilidad al nivel
propuesto, separación entre generación y referencia y ausencia de redundancia
sustancial con la spec. Inspeccionó documentos y base pertinente sin editar ni
ejecutar controles; los resultados del principal son evidencia comunicada. La
restricción de lectura fue de comportamiento sobre el sandbox heredado, sin
aislamiento independiente acreditado.

La revisión preliminar no sustituye la del SDD completo ni aprueba el plan.
La aprobación humana posterior se registra en la sección 4; no autoriza implementar.

## 4. Aprobación del plan — 2026-11-07

El usuario indica «Plan.md queda aprobado» y autoriza preparar únicamente
`tasks.md` desde spec y plan, sin decisiones nuevas ni código. La aprobación
comprende la hoja de ruta y sus elecciones técnicas. El desglose posterior
requiere aprobación propia antes de implementar.

## 5. Revisión técnica del diseño SDD — 2026-11-07

Se delegó al agente configurado `technical-reviewer`, con contexto nuevo, la
revisión íntegra de spec, plan y las 39 tareas en borrador, contrastando la
constitución, autorizaciones y referencias de estado frente a HEAD
`80838a2f9f82a62e95bfb1e9de5cb89ef333eb94`. Consultó además la base técnica
pertinente de FEAT-009 y el entorno existente, sin editar ni ejecutar controles.

**Resultado: sin hallazgos demostrables, bloqueos técnicos, ampliaciones de alcance
ni decisiones adicionales indispensables.** Confirmó trazabilidad exclusiva a
las fuentes aprobadas, granularidad proporcionada, resultados observables,
dependencias coherentes y cobertura de los diez criterios. No se requieren
correcciones ni aceptación de riesgos. Al implementar T32 deberán conservarse
los límites existentes del proceso inspector y de su padre, como exige el plan.

El principal comprobó siete documentos, enlaces locales/anclas, formato y diff,
secuencia T01–T39, 77 dependencias a tareas anteriores y matriz de criterios;
sin incidencias. El revisor utilizó esos resultados como evidencia aportada,
sin atribuirse su ejecución. No se ejecutaron pruebas de aplicación,
instalaciones ni generación por este cambio documental.

La revisión fue de lectura por comportamiento sobre el sandbox heredado, sin
aislamiento independiente acreditado. No verifica todavía herramientas ni
artefactos inexistentes, no garantiza ausencia de defectos y no aprueba tareas,
implementación o cierre. El desglose queda pendiente de aprobación humana.

## 6. Aprobación de tareas e implementación — 2026-11-08

El usuario indica «feat010 aprobada, marcala e implementala». Se registra la
aprobación de las 39 tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. La revisión técnica del SDD ya consta en el
plan, sección 5. Esta autorización no sustituye la revisión final ni cierra la
feature.
