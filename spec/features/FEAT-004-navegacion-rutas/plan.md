# FEAT-004 — Plan técnico de navegación por rutas

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-01.
Última actualización: 2026-11-03.
Aprobación del documento completo: Usuario, 2026-11-01.
Base: Especificación aprobada por el usuario el 2026-11-01.
Autorización de implementación: Implementar y verificar; tareas aprobadas por el usuario el 2026-11-01 (tasks.md, sección 10).

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Base y decisiones técnicas

Plan derivado de [spec.md](spec.md),
[arquitectura](../../constitution/architecture.md),
[stack](../../constitution/tech-stack.md),
[convenciones](../../constitution/conventions.md) y
[ADR-001](../../../docs/decisions/ADR-001-navegacion-por-rutas.md).
El catálogo de rutas y las reglas de producto permanecen en la spec.

| Área | Enfoque aprobado |
|---|---|
| Navegación | Añadir `react-router` **8.5.1**, con `BrowserRouter`, `Routes`, `Route`, `Link` y navegación con `replace` para redirecciones. Modo declarativo, con la API `fetch` y coordinación de sesión propias. |
| Compatibilidad | Mantener React/React DOM 19.3.1, Node 24.22.1, TypeScript 6.0.3, Vite 8.3.3 y pnpm 12.15.0. Los requisitos publicados del router son React/React DOM ≥19.2.7, tipos React ≥19.2.0 y Node ≥22.22.0, satisfechos documentalmente por la base. |
| Dependencias | Una dependencia directa nueva y sus transitivas fijadas en `pnpm-lock.yaml` durante la implementación autorizada; sin actualizar versiones ajenas. Usar los tipos incluidos. No añadir otro framework, servidor, cliente HTTP, gestor de estado o herramienta de pruebas. |
| Backend | Conservar API, sesiones Django, CSRF, cuotas, políticas y datos. Sin nuevos endpoints, modelos o migraciones. |
| Entorno | Conservar Compose y proxy del mismo origen. Definir resolución HTML controlada en desarrollo y preview; el alojamiento de producción sigue pendiente. |

React Router 8.5.1 está publicado en la documentación oficial consultada; la
compatibilidad indicada es documental, sin instalación ni build acreditados.
El modo declarativo permite integrar las rutas con la capa de acceso existente
y resolver la sesión con una sola autoridad de estado en frontend.

## 2. Secuencia de implementación

### 1. Separar navegación y coordinación de acceso

Situar la configuración de rutas y la estructura de página en `src/app/`.
Mantener formularios, cliente HTTP y coordinación de sesión en `features/auth/`;
extraer de `App` las responsabilidades necesarias sin crear capas genéricas.
El inicio básico reutiliza los datos y acciones actuales de cuenta. La pantalla
desconocida solo ofrece el estado de página no encontrada y vuelta a `/`.

Montar un coordinador de acceso persistente por encima de las pantallas. Tendrá
estados explícitos de comprobación, visitante, cuenta y error, bloqueo de escritura
y generación de consultas. Los formularios se desmontan al abandonar la ruta:
contraseñas y errores permanecen locales y no se almacenan en URL, historial o
almacenamiento web. Los avisos de registro/cierre serán transitorios en memoria,
sin identidad ni credenciales en el historial.

### 2. Resolver rutas y comprobar sesión antes de mostrar identidad

El coordinador conserva la secuencia de CSRF y consulta de cuenta existentes.
Asociar cada comprobación a la ubicación y generación actuales: una identidad
verificada para una entrada anterior no habilita por sí sola la siguiente.
Antes de resolver entrada general, páginas de acceso o inicio privado, mostrar
comprobación; solo su resultado vigente habilita contenido o redirección.
En fallo de red, mantener incertidumbre y recuperación explícita en esa ruta.

Usar `BrowserRouter` con `useTransitions={false}` en esta etapa y hacer que la
protección derive de la ubicación vigente durante el render. Así el cambio de
ruta no conserva la pantalla privada anterior mientras se resuelve la siguiente;
la comprobación asíncrona completa después el estado neutro.

Enlaces ordinarios crean entradas del historial. Redirecciones por sesión,
registro completado, ingreso y cierre usan `replace` y destinos constantes de la
spec; no hay retornos externos ni parámetros de redirección. La página desconocida
no necesita revelar identidad para mostrar su mensaje. Gestionar título y foco
del nuevo contenido después de resolver la pantalla; respetar recuperación de
foco al mostrar errores.

### 3. Coordinar escrituras, cambios de ruta y respuestas tardías

El bloqueo de escritura pertenece al coordinador, no al formulario desmontable.
Mientras una escritura esté pendiente, deshabilitar envío y navegación ofrecida
por la aplicación; dejar funcionar Atrás/Adelante del navegador sin crear un
bloqueador global. Un cambio de ubicación invalida las actualizaciones y
redirecciones del intento sobre su pantalla de origen y limpia sus campos.

Una solicitud ya enviada puede producir efectos en Django aunque se abandone la
pantalla. Por ello se conserva el bloqueo hasta que termine y, si fue abandonada,
se descartan sus avisos y redirecciones y se vuelve a consultar la sesión sobre
la ubicación vigente. Esa consulta reconcilia el posible efecto del servidor;
no repite la escritura ni finge que fue cancelada. No habilitar otra escritura
ni identidad privada mientras la operación y su reconciliación estén pendientes.

Para operaciones no abandonadas, conservar la recuperación aprobada de FEAT-003:
consulta tras ingreso/cierre inciertos, registro incierto sin éxito inventado,
renovación de CSRF con nuevo envío explícito y errores/cuotas sin reintentos
automáticos. Cada resultado comprueba tanto vigencia de consulta como pantalla
de origen antes de modificar la interfaz.

### 4. Invalidar vistas al ocultar y recuperar la página

Revalidar al entrar en una ruta relevante, recuperar foco y volver a mostrar una
página conservada por el navegador (`pageshow`). Invalidar consultas antiguas y
retirar la identidad al ocultarse la página (`pagehide` y cambio de visibilidad)
para que la instantánea que pueda restaurarse no contenga una vista privada
visible. La retirada debe ser síncrona sobre la región privada, sin depender de
un efecto React posterior a pintar; conservar un estado neutro hasta completar
la consulta de sesión al recuperar la página.
Al abandonar el documento mediante `pagehide`, limpiar también los campos
sensibles de los formularios para que una restauración no recupere contraseñas.

Deduplicar eventos de recuperación coincidentes y coordinar revalidación con el
bloqueo de escritura anterior. No confiar en `Cache-Control` como única protección
de la caché de navegación ni intentar leer la cookie de sesión `HttpOnly` desde
JavaScript. La garantía se comprobará en el navegador integrado, incluyendo
abandono real y vuelta; si no restaura desde caché, distinguir esa limitación de
las pruebas de los manejadores y no acreditar una restauración no observada.

### 5. Resolver enlaces directos y separar HTML, API y archivos

Usar un pequeño plugin local de Vite con la misma política en `configureServer`
y `configurePreviewServer`. Configurar `appType: 'mpa'` para conservar los
middlewares HTML de Vite y sustituir su fallback SPA global por resolución
controlada; la aplicación continúa siendo una SPA React con rutas de cliente.
Esta elección evita devolver `index.html` a solicitudes de archivos inexistentes.

Resolver a `index.html` únicamente solicitudes GET/HEAD de documento HTML para
las rutas conocidas o rutas de interfaz desconocidas. Reservar `/api` y `/api/`
para el proxy, y los espacios de archivos y herramientas (`/assets/`, `/src/`,
`/node_modules/`, `/@…`) y rutas de archivo con extensión para Vite. No convertir
fallos de esos recursos ni métodos de escritura en HTML. La clasificación usa el
pathname y encabezados de documento; no concatena rutas de filesystem desde
entradas del usuario. Mantener transformaciones HTML y HMR de Vite.

Compartir la regla de proxy de `/api` y sus subrutas para desarrollo y preview,
con destino y Host existentes; conservar respuestas y errores del backend.
Una ruta de interfaz desconocida recibe el documento de la SPA y muestra el
estado previsto de página no encontrada; un recurso estático ausente conserva
404. La configuración futura del alojamiento deberá respetar esa separación,
sin elegir ni desplegar un servidor de producción en esta feature.

### 6. Verificar, documentar y entregar

Conservar Vitest/Testing Library y jsdom. Probar rutas y redirecciones con router
de memoria y la misma configuración de pantallas; usar eventos de navegador y
promesas controladas para verificar respuestas tardías, bloqueo persistente,
sesión vencida, cambio de cuenta y recuperación. Las pruebas de componente no
sustituyen la comprobación real de historial, recarga, proxy y reactivación.

| Cobertura | Evidencia prevista |
|---|---|
| CA-01–CA-02, CA-06 | Matriz de rutas con visitante/cuenta, navegación y avisos de registro/ingreso/cierre; destinos internos constantes. |
| CA-03, CA-07 | HTTP y navegador reales en desarrollo/preview: apertura directa, recarga, ruta desconocida, `/api/health/`, API inexistente y archivos inexistentes incluso con `Accept: text/html`. Copia limpia macOS con lockfile conservado. |
| CA-04–CA-05 | Atrás/Adelante, operaciones pendientes abandonadas, respuestas fuera de orden, comprobación fallida, sesión vencida y recuperación de página, sin identidad anterior ni escrituras repetidas. |
| CA-08 | Teclado, foco, título, errores largos y ausencia de desbordamiento a 360 y 1280 px en navegador integrado. |
| CA-09–CA-10 | Controles existentes, regresiones backend de acceso/CSRF/cuotas con PostgreSQL aislado, documentación y revisión independiente antes de entrega final. |

Ejecutar los comandos existentes de calidad y pruebas del README, sin inventar
scripts nuevos: lint, formato, tipos, pruebas y build frontend; Ruff, Django,
regresiones backend y comprobación de migraciones. Reconstruir la imagen frontend
tras añadir la dependencia y repetir el recorrido desde copia limpia con datos
ficticios y recursos separados. Registrar versiones, comandos, resultados y
limitaciones en las tareas y actualizar documentación operativa al implementar.
Windows y matriz real permanecen diferidos; no se habilita Playwright en esta etapa.

## 3. Fuentes técnicas consultadas — 2026-11-01

- [React Router: modos](https://reactrouter.com/start/modes),
  [instalación declarativa](https://reactrouter.com/start/declarative/installation)
  y [BrowserRouter](https://reactrouter.com/api/declarative-routers/BrowserRouter):
  integración de rutas de cliente con la aplicación React existente.
- [Manifiesto oficial de React Router 8.5.1](https://raw.githubusercontent.com/remix-run/react-router/react-router%408.5.1/packages/react-router/package.json)
  y [versiones publicadas](https://reactrouter.com/changelog): versión y requisitos
  de Node, React y tipos. No acredita instalación ni resolución del lockfile.
- [Vite: appType](https://vite.dev/config/shared-options#apptype),
  [hooks de servidor y preview](https://vite.dev/guide/api-plugin#configureserver)
  y [proxy de preview](https://vite.dev/config/preview-options#preview-proxy):
  soporte para resolución HTML controlada y proxy en ambos modos.
- [Fallback HTML de Vite 8.3.3](https://raw.githubusercontent.com/vitejs/vite/v8.3.3/packages/vite/src/node/server/middlewares/htmlFallback.ts):
  el fallback SPA general puede convertir solicitudes GET/HEAD en `index.html`.
  De ahí la separación explícita de rutas de interfaz, API y archivos en este plan.
- [Guía de caché Atrás/Adelante](https://web.dev/articles/bfcache#update_stale_or_sensitive_data_after_bfcache_restore):
  recuperación desde memoria y necesidad de actualizar o retirar datos sensibles.
  Los manejadores propuestos requieren comprobación de funcionamiento real.

Estas consultas sustentan el plan; no acreditan código implementado ni controles
ejecutados. La selección del router y el resto del plan fueron aprobados por el
usuario el 2026-11-01; la incorporación efectiva requiere autorizar la implementación.

## 4. Estado de revisión y siguiente etapa

El usuario aprobó spec, plan y [tareas](tasks.md) y autorizó implementar el
2026-11-01. El SDD completo fue revisado independientemente según la sección 7.
La implementación y las verificaciones están disponibles; evidencia, hallazgos y
su tratamiento se registran en las tareas. El usuario aprobó el resultado y
el cierre el 2026-11-03 (sección 15 de tareas). Las revisiones previas de las
secciones siguientes son antecedentes fechados y no describen el estado actual
de implementación.

## 5. Revisión acotada del plan anterior a su aprobación — 2026-11-01

Revisor: agente configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`. Inspeccionó este plan, la spec aprobada,
constitución, ADR-001, guía de revisión, código actual de frontend/acceso,
configuración Vite y pruebas. Contrastó documentación oficial pertinente.
Informe: **sin hallazgos demostrables ni bloqueos técnicos identificados**;
no hubo correcciones ni decisiones adicionales necesarias para entregar el plan.
Confirma coherencia del alcance, compatibilidad documental del router,
coordinación persistente, recuperación de página y separación HTML/API/archivos.

El principal verificó trece documentos Markdown modificados o nuevos en UTF-8/LF
con salto final, 133 enlaces locales y anclas válidos, spec aprobada y plan
pendiente, y FEAT-004 únicamente con spec y plan. Principal y revisor ejecutaron
`git diff --check` sin incidencias; el revisor comprobó también la ausencia de
tareas. No se ejecutaron aplicación, suites, builds, instalaciones, migraciones
o servicios por esta preparación. La compatibilidad y el comportamiento requieren
la verificación futura prevista y no se presentan como acreditados.

El revisor no modificó archivos ni amplió permisos; sandbox heredado y restricción
de escritura de comportamiento, sin aislamiento independiente acreditado. Esta
revisión no aprueba el plan, no sustituye la revisión posterior de spec, plan y
tareas completos ni garantiza ausencia de defectos.

## 6. Aprobación del plan y preparación de tareas — 2026-11-01

El usuario indicó «aprobado, continuemos con tasks». Aprueba el plan completo,
incluido el router, su versión y las decisiones técnicas, y autoriza preparar
únicamente las tareas. No aprueba su desglose por anticipación ni autoriza
instalar dependencias o implementar. Los estados de la sección 5 describen el
momento previo a esta aprobación; no cambian la evidencia ni sus límites.

## 7. Revisión del diseño SDD completo — 2026-11-01

Revisor: agente configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`. Inspeccionó spec y plan aprobados, las 31 tareas
en borrador, AGENTS, constitución pertinente, ADR-001, guía de revisión y fuentes
actuales de frontend, acceso, Vite y pruebas. Distinguió los cambios documentales
anteriores todavía locales.

Informe: **sin hallazgos demostrables ni bloqueos técnicos identificados**.
Las tareas derivan del alcance aprobado, conservan resultados observables,
dependencias anteriores y cobertura de los diez criterios. Contemplan navegación,
redirecciones, sesión, operaciones abandonadas, reconciliación, retirada síncrona,
recuperación de página y separación de HTML/API/archivos. Distinguen pruebas
controladas, recorridos reales y restauración de caché observada, con HMR solo
en desarrollo. No introducen herramientas o reglas nuevas ni omiten regresiones,
copia limpia, documentación, revisión de código o aprobación final humana.
Tratamiento: no hubo hallazgos que corregir, decisiones adicionales necesarias
ni mejoras opcionales justificadas.

Principal: catorce documentos Markdown modificados o nuevos en UTF-8/LF con
salto final y 158 enlaces locales/anclas válidos; 31 tareas consecutivas pendientes
con resultados y dependencias a tareas anteriores, sin ciclos, y trazabilidad
de CA-01–CA-10. El revisor comprobó directamente la secuencia, estados, resultados,
dependencias y matriz; principal y revisor ejecutaron `git diff --check` sin
incidencias. No se ejecutaron aplicación, suites, builds, instalaciones,
migraciones o servicios. No hay cambios de código o configuración ejecutable.

El revisor no modificó archivos ni amplió permisos; sandbox heredado y restricción
de escritura de comportamiento, sin aislamiento independiente acreditado.
La revisión permite solicitar aprobación humana de tareas y autorización para
implementar, sin concederlas. No acredita funcionamiento, no cierra la feature
ni garantiza ausencia de defectos.
