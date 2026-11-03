# FEAT-006 — Plan técnico del dashboard de inicio

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-03.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-03.
Autorización de implementación: Tareas aprobadas; implementación y verificación
autorizadas por el usuario el 2026-11-03, conservando los prerrequisitos del plan.
Aprobación del plan completo: Usuario, 2026-11-03.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Base y decisiones técnicas

Hoja de ruta derivada de la spec y de la
[arquitectura](../../constitution/architecture.md), el
[stack](../../constitution/tech-stack.md) y las
[convenciones](../../constitution/conventions.md). La spec conserva el contenido,
las reglas de presentación y los criterios de aceptación.

| Área | Enfoque |
|---|---|
| Datos | Reutilizar `GET /api/profile/`, su cliente y los datos confirmados por `useProfile`. Sin endpoint nuevo, cambios de contrato ni migraciones; elección confirmada por el usuario antes de redactar el plan. |
| Navegación móvil | Panel lateral superpuesto abierto con «Menú», confirmado por el usuario. Implementar con diálogo modal nativo y controles React, sin biblioteca adicional. |
| Sesión y recorrido | Mantener `useAccess` y `useProfile` como coordinadores persistentes; el dashboard consume su estado y acciones, sin otro ciclo de consultas ni de ofrecimiento. |
| Presentación | React y TypeScript estricto, Tailwind y recursos locales originales de Figma. Componentes específicos del dashboard; compartir solo piezas reutilizadas realmente. |
| Dependencias | Conservar React 19.3.1, React Router 8.5.1, Vite 8.3.3, Tailwind 4.3.3 y herramientas fijadas. Sin dependencias nuevas ni cambios de lockfiles previstos. |

## 2. Secuencia técnica

### 1. Obtener la referencia detallada y preparar sus recursos

Resolver el acceso de lectura mediante el conector para obtener contexto de alta
fidelidad, captura y recursos del frame identificado en la spec. La vista de
navegador disponible permite planificar, pero no reemplaza esa extracción antes
de implementar la presentación. Si el acceso sigue limitado, dejar pendiente el
trabajo visual afectado sin sustituir originales ni cambiar la fidelidad acordada.

Identificar tipografía, colores, espaciados, geometría e iconos; contrastar con
los recursos existentes. Incorporar los originales necesarios como archivos
locales importados por Vite, con procedencia y condiciones de uso identificadas.
Si la fuente requiere archivos, servirlos localmente cuando su licencia lo permita.
No usar capturas como pantalla implementada ni mantener URLs temporales de Figma.
Centralizar los valores visuales repetidos mediante variables CSS/Tailwind
limitadas al dashboard, sin alterar el tema de las pantallas existentes.

### 2. Separar el layout de inicio e integrar sus estados

Incorporar `features/dashboard/` para la página y su presentación. Ajustar la
composición de `app/` para que `/inicio` use el layout amplio del dashboard y las
demás pantallas conserven el contenedor actual. Mantener un catálogo de rutas y
los coordinadores montados fuera de los layouts; no remontarlos al abrir el menú
ni al pasar entre inicio y perfil.

El adaptador de inicio entrega a la página los datos y acciones vigentes de los
coordinadores. Solo renderizar datos de un perfil asociado a la cuenta y ubicación
actuales, tras resolver la carga; contemplar error y recuperación sin representar
la incertidumbre como datos vacíos. Conservar invalidación de respuestas antiguas,
retirada por sesión y coordinación del ofrecimiento y de escrituras pendientes.
Reutilizar los reintentos explícitos existentes sin añadir reenvíos automáticos.
El cierre de sesión usa el flujo de acceso actual, con sus avisos y errores.

### 3. Derivar el contenido y componer la página

Transformar el snapshot confirmado en datos de presentación con funciones puras
y tipos explícitos: estados de secciones, listas, recuento, procedencia y marcas
de actualización según la spec. Derivar estos valores al renderizar, sin otra
copia persistida ni estado clínico paralelo. Usar formateo de fechas de la
plataforma con etiquetas claras, conservando los instantes recibidos.

Componer cabecera, navegación, indicadores y paneles desde esas proyecciones.
Mantener una definición de destinos reales y elementos futuros para ambas
variantes de navegación; solo los destinos disponibles generan enlaces. Los
paneles futuros son presentación estática, sin clientes ni solicitudes a módulos
inexistentes. Enlazar la revisión y edición al recorrido ya existente de perfil.

### 4. Construir la adaptación y el menú accesible

Usar Grid/Flex y variantes responsive de Tailwind para pasar de una columna en
móvil a la composición de escritorio. Ajustar los puntos de cambio al contenido
y la referencia, con anchos mínimos y alturas flexibles que admitan textos largos.
Evitar posicionar toda la página con coordenadas del frame.

Reutilizar el contenido de navegación de escritorio dentro de un `dialog` nativo
abierto de forma modal en móvil. Sincronizar su apertura/cierre con React;
darle nombre accesible, foco inicial, cierre visible y con Escape, contención
del foco y retorno al disparador cuando siga disponible. Cerrar y limpiar el
panel al navegar, invalidar sesión o cambiar a escritorio; liberar bloqueos de
desplazamiento y colocar el foco en un destino visible si desapareció el botón.
Validar su comportamiento real, sin asumir que las pruebas DOM acreditan la
modalidad y el foco del navegador. Mantener semántica de navegación y enlaces,
sin convertir los destinos en comandos de un menú ARIA.

### 5. Verificar la integración y documentar

| Cobertura | Enfoque de verificación |
|---|---|
| CA-02–CA-05 | Vitest/Testing Library con fixtures ficticios: proyecciones, estados, listas, indicadores, recordatorio y destinos. |
| CA-01, CA-06, CA-08 | Regresiones con `App` y router de memoria: ofrecimiento, navegación, carga/error, respuestas tardías, cierre y cambio de cuenta. Conservar los casos de perfil existentes. |
| CA-07 | Comprobar semántica y ausencia de navegación/solicitudes en secciones futuras. |
| CA-09–CA-10 | Navegador real: comparación contra la referencia, recursos y geometría, contenido máximo, teclado y panel móvil. Registrar capturas a 360 y 1280 px; distinguir simulación de eventos y comprobaciones reales. |
| CA-11–CA-12 | Controles vigentes del README para frontend y regresión backend aislada; desarrollo, preview y copia limpia macOS con lockfiles conservados. Documentación y revisiones posteriores según AGENTS.md. |

Mantener las herramientas existentes. Documentar funcionamiento, integración y
límites en `docs/modules/dashboard.md`, actualizar README e índice y registrar
evidencia en las tareas cuando se autorice esa etapa. No anticipar pruebas
aprobadas ni compatibilidad fuera del entorno realmente comprobado.

## 3. Fundamento técnico consultado

- [Estado derivado en React 19.3](https://react.dev/learn/choosing-the-state-structure):
  evitar duplicación del snapshot en el estado de presentación.
- [Recursos estáticos de Vite](https://vite.dev/guide/assets.html): imports de
  imágenes y fuentes locales integrados en desarrollo y build.
- [Responsive de Tailwind 4.3](https://tailwindcss.com/docs/responsive-design) y
  [variables de tema](https://tailwindcss.com/docs/theme): adaptación y valores
  visuales reutilizables dentro de la base existente.
- [Diálogo HTML](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element)
  y [patrón modal WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/):
  modalidad, foco, teclado y cierre del panel móvil.

Consultas del 2026-11-03 compatibles con las líneas de versión fijadas. Son
fundamento documental, no evidencia de implementación ni de compatibilidad real.

## 4. Revisión y siguiente etapa

El usuario aprobó el plan completo el 2026-11-03 y autorizó preparar las
[tareas](tasks.md) exclusivamente desde spec y plan aprobados. El acceso detallado
a Figma sigue como prerrequisito del trabajo visual. La revisión del SDD completo
está registrada en la sección 7; el usuario aprobó las tareas y autorizó implementar
el 2026-11-03, según la sección 8. La revisión acotada siguiente conserva el estado y los límites
anteriores a aprobar este plan.

## 5. Revisión técnica acotada — 2026-11-03

Revisor configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`, con contexto independiente. Inspeccionó spec,
plan, constitución, guía de revisión, módulos de acceso/perfil y sus contratos
y pruebas existentes. Informe: **sin hallazgos confirmados, sin redundancia
sustancial con la spec y sin nuevas decisiones humanas necesarias** para
completar este borrador. No hubo correcciones ni ampliaciones necesarias.

El acceso detallado a Figma conserva su condición de prerrequisito visual.
La revisión no aprueba el plan ni sustituye el SDD completo posterior. El revisor
solo inspeccionó; no modificó archivos, ejecutó pruebas ni verificó Figma o las
fuentes externas directamente. Sandbox heredado con restricción de escritura
de comportamiento, sin aislamiento independiente de solo lectura acreditado.

El principal comprobó 17 documentos Markdown nuevos o modificados en UTF-8/LF
con salto final, 205 enlaces locales/anclas y doce criterios conservados. Solo
existen spec y plan en esta feature; `git diff --check` sin incidencias. No se
ejecutaron suites, builds, migraciones ni servicios por esta preparación documental.

## 6. Aprobación del plan y preparación de tareas — 2026-11-03

El usuario aprobó expresamente este plan y solicitó tareas pequeñas, ordenadas,
verificables y con resultado observable, sin decisiones nuevas. Preparadas
38 tareas pendientes desde spec y plan, con dependencias y cobertura de los doce
criterios. No se identificó una decisión adicional necesaria para el desglose.
T01 conserva el prerrequisito de Figma, sin resolverlo por inferencia. No se
implementó código ni se aprobaron las tareas por su preparación.

## 7. Revisión del diseño SDD completo — 2026-11-03

Invocado el agente configurado `technical-reviewer` mediante
`agent_type="technical-reviewer"`, con contexto independiente. Inspeccionó los
tres documentos SDD, constitución, guía de revisión, contratos y código pertinente
de acceso/perfil, pruebas existentes y documentación relacionada. Los documentos
de FEAT-006 todavía estaban sin seguimiento y se leyeron directamente; los cambios
documentales previos de otras features quedaron fuera del encargo.

Informe: **sin defectos demostrables ni bloqueos técnicos en el diseño examinado**.
Confirmó derivación de las decisiones aprobadas, granularidad, resultados
observables, dependencias anteriores y cobertura de los doce criterios. No
identificó decisiones adicionales necesarias ni mejoras opcionales para el
desglose. No hubo hallazgos que corregir.

El contexto y los recursos detallados de Figma continúan pendientes; T01–T04
conservan el prerrequisito sin acreditar fidelidad visual. El informe permite
entregar las tareas para revisión humana, sin aprobarlas ni autorizar implementar.

El revisor solo inspeccionó: no editó archivos ni ejecutó pruebas, builds,
instalaciones, migraciones o servicios. Leyó pruebas existentes y recibió los
controles documentales del principal, sin atribuirse sus ejecuciones. No consultó
Figma ni fuentes externas. Sandbox heredado con restricción de escritura de
comportamiento, sin aislamiento independiente de solo lectura acreditado.

## 8. Autorización de implementación — 2026-11-03

El usuario aprobó FEAT-006 y solicitó marcarla e implementarla. Quedan aprobadas
las tareas, con implementación y verificación autorizadas dentro del alcance
vigente. No se requiere repetir la aprobación para continuar una vez resuelto
el acceso de Figma; el prerrequisito de la etapa 1 permanece aplicable.

El conector rechazó `get_design_context` y `get_screenshot` para el frame `1:3`
por falta de acceso de edición. La comprobación de identidad del conector se
realizó; el impedimento y la acción externa necesaria quedan en las tareas.
No se sustituyen los recursos originales ni se acredita implementación visual.

## 9. Ejecución del plan — 2026-11-03

Resuelto el acceso de Figma tras la confirmación del usuario. Contexto completo,
captura y originales obtenidos; implementadas las etapas del plan sin nuevas
dependencias, endpoints o esquema. Se añadió la asociación explícita del snapshot
a la sesión confirmada en `useProfile` para cumplir la retirada durante
revalidación. Copia limpia y workspace conservan código/recursos ejecutables
idénticos y ambos lockfiles; evidencia, controles, fallos y revisión posterior
se registran en [tasks.md, sección 12](tasks.md#12-implementación-y-controles--2026-11-03).
El usuario aprobó después el resultado y el cierre el 2026-11-03; registro
en tareas, sección 15. La aprobación conserva el alcance técnico ejecutado.
