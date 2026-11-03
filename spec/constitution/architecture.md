# MEDLINK — Arquitectura

Estado: Aprobado como definición arquitectónica.
Fecha de preparación y aprobación: 2026-10-22.
Última revisión: 2026-10-22.
Aprobación del documento completo: Usuario, 2026-10-22.
Ajuste confirmado por el usuario: Navegación por rutas, 2026-11-01 (sección 5).

## 1. Objetivo y base

Definir cómo organizar y conectar las responsabilidades de MEDLINK. La arquitectura
utiliza el [`tech-stack.md`](tech-stack.md) y la definición de producto de
[`mission.md`](mission.md), ambos aprobados. Las decisiones detalladas pendientes
de la misión se resolverán en sus features.
Las reglas de trabajo están en [`AGENTS.md`](../../AGENTS.md).

Este documento establece límites técnicos; no acredita servicios, modelos ni rutas implementados.
Los campos, contratos y criterios detallados se resolverán por feature mediante SDD.

## 2. Estilo y componentes

Se adopta un monolito modular: una aplicación Django con módulos de negocio,
una base PostgreSQL y almacenamiento privado de archivos. El frontend React
mantiene una responsabilidad separada y consume la API REST del backend.

```mermaid
flowchart TB
    Usuario["Usuario en navegador"]
    UI["Frontend React y TypeScript"]
    subgraph Backend["Una aplicación Django y DRF"]
        API["API: sesión, validación y respuestas"]
        Politicas["Permisos por operación, recurso y campo"]
        Aplicacion["Casos de uso y consultas de los módulos"]
        Procesamiento["Adaptador de extracción documental"]
        ORM["Modelos, restricciones y ORM"]
        Storage["Acceso al almacenamiento privado"]
        API --> Politicas
        API --> Aplicacion
        Aplicacion --> Politicas
        Aplicacion --> ORM
        Aplicacion --> Storage
        Aplicacion --> Procesamiento
        Procesamiento --> Storage
    end
    DB[("PostgreSQL")]
    Archivos[("Originales privados")]
    Usuario --> UI
    UI -->|"HTTP local / HTTPS en producción"| API
    ORM --> DB
    Storage --> Archivos
```

Los bloques representan responsabilidades, no servidores independientes.
Las reglas clínicas no se delegan a una IA: el procesamiento extrae información
y el titular revisa su incorporación. Los informes de otras personas conservan autoría.

## 3. Organización del repositorio

Estructura prevista, a crear gradualmente durante las features correspondientes:

```text
spec/constitution/           Definiciones generales
spec/features/              Especificación, plan y tareas por feature
docs/decisions/              Decisiones relevantes
src/frontend/               Proyecto React, pnpm y sus pruebas
  src/app/                  Configuración global y navegación
  src/features/             Pantallas y lógica por funcionalidad
  src/shared/               Código realmente compartido
src/backend/                Proyecto Django, uv y sus pruebas
  config/                   Configuración, rutas principales y entrada del servidor
  apps/                     Módulos Django por responsabilidad
```

Crear módulos y utilidades cuando exista una necesidad, sin scaffolding completo
anticipado. La estructura concreta de pruebas y nombres de paquetes se fijará
en inicialización y convenciones. Los originales y las bases locales quedan
fuera del código versionado y de la carpeta pública del frontend.

## 4. Responsabilidades de los módulos

Los siguientes son límites de responsabilidad, no una lista de apps que deban crearse
de una vez. Un módulo puede colaborar con otro a través de casos de uso explícitos.

| Módulo | Responsabilidad principal |
|---|---|
| Cuentas y acceso | Identidad, sesiones, estado de cuenta, roles y acciones administrativas sobre cuentas. |
| Perfiles | Datos declarados, búsqueda de personas y presentación del perfil permitido. |
| Salud personal | Resumen de salud, visibilidad de sus campos e historial aceptado con procedencia. |
| Documentos | Validación de cargas, metadatos, titularidad, conservación y entrega privada. |
| Procesamiento | Intentos de extracción, resultado original, borradores, herramienta utilizada y errores. |
| Accesos compartidos | Selección de recursos y permisos de consulta o aporte entre cuentas. |
| Informes y aportes | Propuestas de otros usuarios, contenido presentado y aceptación por el titular. |
| Soporte | Incidencias, atención, estados técnicos y escalamiento. |
| Auditoría | Acciones relevantes de usuario y personal, sin contenido médico en el registro. |

El módulo responsable mantiene las reglas de su información. Una operación que
cruza módulos coordina esas reglas sin duplicar permisos ni crear dependencias
circulares. No se adopta un framework genérico de aprobaciones o repositorios.

## 5. Frontend y API

El frontend presenta panel, perfiles, documentos, historial, revisión de aportes
y vistas de soporte/administración según el usuario. Usa `fetch` y las versiones
aprobadas. Los tipos TypeScript describen las respuestas, pero no sustituyen
la validación del backend.

El usuario confirmó el 2026-11-01 que la aplicación tendrá navegación por rutas:
las pantallas navegables tendrán una URL propia, enlaces directos y recorrido
con Atrás/Adelante. La comprobación de sesión determina qué puede mostrarse y
el backend mantiene la autorización de cada operación y recurso. El mecanismo
y la dependencia se concretaron en el [plan aprobado de FEAT-004](../features/FEAT-004-navegacion-rutas/plan.md),
con implementación autorizada el 2026-11-01. El contexto y sus consecuencias están en
[ADR-001](../../docs/decisions/ADR-001-navegacion-por-rutas.md).
FEAT-003 conserva su cierre con navegación histórica en una URL; la migración
por rutas está implementada como FEAT-004, con revisión final y cierre aprobados
por el usuario el 2026-11-03.

La API recibe solicitudes, valida datos con DRF, aplica permisos y llama al caso
de uso o consulta correspondiente. Las rutas se agruparán bajo `/api/`.
Los recursos, métodos y esquemas definitivos se especificarán por feature.
Las cargas usan solicitudes de archivo y las descargas respuestas protegidas;
no todo intercambio se representa como JSON.

Las operaciones que coordinan cambios pertenecen a servicios de aplicación;
las consultas usan el ORM con filtros de acceso explícitos. Las restricciones
de base de datos refuerzan la integridad. Evitar duplicar la lógica de negocio
en views, serializers, señales y frontend.

## 6. Identidad, permisos y visibilidad

Se mantiene la autenticación aprobada con sesiones Django, protección CSRF y
misma procedencia para frontend y API en la demostración.

Se definirá un modelo de usuario personalizado al inicializar el backend,
antes de sus primeras migraciones. Sus campos e identidad de acceso se resolverán
en esa feature. Django requiere que el modelo intercambiable de usuario esté
en la primera migración de su app, según su
[documentación](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/#changing-to-a-custom-user-model-mid-project).

La autorización combina tres preguntas:

1. ¿Qué operación permite el rol global de la cuenta?
2. ¿Qué habilita esta consulta u operación: titularidad, visibilidad configurada
   por el titular o autorización específica sobre el recurso?
3. ¿Qué campos pueden devolverse en ese contexto de consulta?

Cada base de acceso se aplica únicamente al alcance correspondiente. La consulta
de perfiles ajenos requiere sesión; la visibilidad de sus campos no concede
acceso a documentos privados ni permiso para aportar informes.

Se usarán grupos/permisos Django para capacidades de Usuario, Soporte y
Administrador, y políticas explícitas de aplicación para recursos y campos.
La asignación y posible combinación de roles se detallarán en su feature.
La profesión declarada no participa como permiso. El rol Administrador de
MEDLINK tampoco equivale a conceder `is_superuser` de Django.

| Contexto | Regla de acceso |
|---|---|
| Panel e historial propio | Cuenta autenticada que sea titular. |
| Perfil ajeno | Sesión válida y respuesta limitada a campos visibles. |
| Documento ajeno | Permiso específico de consulta vigente y aplicable al documento. |
| Propuesta de informe | Autorización específica de aporte sobre el alcance permitido. |
| Aceptación de informe | Titular del historial, conforme al estado y reglas del aporte. |
| Atención de soporte | Permiso de función y datos técnicos mínimos para el caso. |
| Gestión administrativa | Permiso administrativo de la acción, sin acceso clínico implícito. |

Aplicar estas reglas a listas, detalle, creación, cambios y entrega de archivos.
Filtrar campos en el backend antes de serializar la respuesta. Ocultar un botón
o una propiedad en React no protege datos ya entregados.
DRF no aplica automáticamente permisos por objeto a cada elemento de las listas
ni a la creación; requiere filtros y comprobaciones explícitos, según su
[guía de permisos](https://www.django-rest-framework.org/api-guide/permissions/#limitations-of-object-level-permissions).

La consulta en emergencias utiliza el resumen propio o la proyección visible
del perfil con sesión. No incorpora una vía para saltarse permisos.
El cambio de visibilidad debe aplicarse a respuestas posteriores; la estrategia
de caché, si se añade, debe respetar identidad, permisos y cambios de visibilidad.

## 7. Información y procedencia

La persistencia distingue estos conceptos, sin fijar todavía tablas ni columnas:

| Información | Relación que debe conservar |
|---|---|
| Cuenta y perfil | Identidad y datos declarados de la misma persona. |
| Documento | Titular, original privado y metadatos de almacenamiento. |
| Extracción | Documento procesado, intento, resultado original y versión del motor. |
| Antecedente extraído | Documento de origen, intento cuando corresponda y revisión del titular. |
| Resumen de salud | Titular, procedencia de cada dato, actualización y visibilidad. |
| Acceso compartido | Otorgante, destinatario, alcance, operaciones y estado de vigencia. |
| Informe propuesto | Historial destinatario, cuenta autora y contenido presentado para aceptación. |
| Informe aceptado | Contenido aceptado, autor, titular que lo aceptó y referencias correspondientes. |
| Incidencia y auditoría | Acción o problema, actor y resultado con metadatos mínimos. |

El resumen, el historial y los documentos son vistas y recursos relacionados,
no permisos equivalentes. Mostrar una alergia no expone automáticamente el
documento del que pudiera proceder. El origen manual o documental de los campos
del resumen se decidirá en su feature; un dato ausente no se interpreta como negativo.

Los informes aportados pueden ser información nueva con autoría propia; no deben
forzarse a parecer resultados de una extracción. La revisión de datos extraídos
y la aceptación de informes son procesos diferentes. No sobrescribir en silencio
la información confirmada ni el contenido que fue aceptado.

## 8. Recorridos y consistencia

### Carga, extracción e historial

1. Comprobar sesión, titular, archivo y límites permitidos.
2. Guardar el original privado y registrar sus metadatos con estado de carga veraz.
3. Comunicar guardado correcto solo cuando archivo y registro estén disponibles.
4. Crear un intento de procesamiento y registrar éxito o error por separado.
5. Presentar borradores para revisión e incorporar al historial solo lo confirmado.

El almacenamiento de archivos y PostgreSQL no forman una sola transacción.
La feature de carga debe definir estados, compensación y detección de registros
o archivos incompletos; un fallo no puede ocultarse como guardado correcto.
La extracción no debe mantener una transacción de base de datos abierta durante
una operación larga o una llamada externa.

### Consulta de perfil

La API identifica al visitante y al titular, aplica las reglas de visibilidad
y devuelve únicamente el perfil y los campos permitidos. Las búsquedas y sus
filtros también deben respetar ese límite, evitando revelar datos privados por
resultados o conteos. Las reglas exactas de búsqueda se especificarán por feature.

### Compartición, propuesta y aceptación

El otorgante selecciona recursos y operaciones. El backend verifica que puede
otorgarlos; recibir acceso no habilita a compartir de nuevo. El destinatario
consulta o propone dentro de ese alcance. La propuesta se conserva como pendiente
fuera del historial aceptado, según el ciclo que se defina para informes.

La aceptación vuelve a comprobar titular, propuesta y reglas aplicables. Debe
registrar la aceptación y su incorporación de forma transaccional, preservando
el contenido aceptado y evitando duplicarlo ante solicitudes repetidas o concurrentes.
La estrategia concreta de concurrencia y qué ocurre al revocar permisos con
propuestas pendientes se decidirán antes de implementar esa feature.

Usar transacciones Django para cambios relacionados en PostgreSQL. Los efectos
posteriores al commit requieren su propio manejo de errores: un callback fallido
no deshace el commit, como explica la
[documentación de transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/#performing-actions-after-commit).
Los momentos de aceptación, carga y procesamiento no sustituyen la fecha del
evento de salud; las fechas técnicas deben almacenarse con zona horaria.

## 9. Procesamiento y almacenamiento

El procesamiento se encapsula detrás de un adaptador: recibe un documento
autorizado y devuelve información estructurada o un error identificable.
La elección de PDF, OCR o IA y sus bibliotecas queda pendiente.

La modalidad inmediata o en segundo plano se decidirá con documentos de prueba,
límites y mediciones de duración antes de implementar el procesamiento. Esta
arquitectura no selecciona ni requiere todavía Redis, Celery u otra cola.
Los intentos deben permitir distinguir fallos de guardado, extracción y revisión.

En desarrollo, el backend accede al almacenamiento privado mediante la API de
storage de Django, con claves internas en vez de rutas elegidas por el usuario.
La entrega de originales siempre comprueba acceso. El proveedor de producción,
las copias de respaldo y la restauración se definirán antes del despliegue.

## 10. Soporte, administración y auditoría

Las pantallas del personal usan la misma API con permisos de función y datos
limitados al trabajo autorizado. Soporte puede trabajar con identificadores,
fechas, estados y códigos de error depurados, sin abrir historiales privados.
Administrador gestiona las acciones previstas en la misión; la matriz detallada
se definirá en su feature. Los modelos médicos no deben exponerse en Django
Admin por conveniencia de desarrollo sin revisar su acceso.

La auditoría registra las acciones relevantes y su resultado, evitando contenido
clínico, contraseñas o tokens. Un log técnico no sustituye el registro de autoría
y aceptación del historial. Las políticas de retención y eliminación permanecen
pendientes; no se asumen borrados en cascada sobre información trazable.

## 11. Entorno y despliegue

Docker Compose coordina frontend, backend y PostgreSQL según el stack aprobado.
Los datos de PostgreSQL y los originales tienen persistencia independiente;
las pruebas usan almacenamiento y base aislados. El navegador nunca se conecta
directamente a PostgreSQL ni a una ruta pública de originales.

Durante desarrollo, Vite reenviará las solicitudes `/api/` a Django,
manteniendo el contexto de sesión y CSRF. Los puertos y cookies concretos se
comprobarán durante integración. Los servidores de desarrollo no definen la
configuración de producción.

En demostración y producción, la distribución de frontend estático y API debe
respetar el mismo origen y la protección de archivos aprobados. Alojamiento,
servidor de producción, secretos y estrategia de publicación quedan pendientes.

## 12. Verificación y evolución

Las features deben demostrar aislamiento entre usuarios y entre vistas propias,
visibles y compartidas; restricciones de roles del personal; persistencia y
recuperación de originales; y aceptación sin duplicados ni cambios silenciosos.
También deben probar fallos y cambios de permisos, no solo recorridos exitosos.

Antes de cada implementación se concretarán los campos, restricciones, endpoints,
estados y reglas pendientes de su área. El modelo de usuario se definirá antes
de las primeras migraciones. Cualquier dependencia o infraestructura nueva debe
justificarse con una necesidad y seguir SDD.

Este documento adapta los [antecedentes de arquitectura](../../../Capstone_Chavarria_Perez_Yanez-main/Fase_2/Evidencias_Proyecto/ARQUITECTURA/Arquitectura_inicial_MEDLINK.md)
a perfiles visibles, resumen de salud e informes aceptados. No adopta como
contrato final el modelo académico ni acredita que estos controles ya funcionen.
El usuario aprobó esta definición arquitectónica el 2026-10-22. La aprobación
no equivale a implementación ni resuelve las decisiones detalladas reservadas
a las features. Los otros documentos conservan sus estados de revisión.

El usuario aprobó la precisión del modelo de autorización el 2026-10-22 para
incluir expresamente la visibilidad configurada por el titular. Este ajuste
aclara las reglas existentes y conserva los límites de acceso y la arquitectura
aprobados.
