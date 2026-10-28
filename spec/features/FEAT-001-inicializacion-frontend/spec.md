# FEAT-001 — Inicialización del frontend

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-10-26.
Última actualización: 2026-10-28.
Aprobación del documento completo: Usuario, 2026-10-26.
Reducción del alcance de verificación: aprobada por el usuario, 2026-10-27.

## 1. Problema y objetivo

MEDLINK tiene su constitución aprobada, pero todavía no dispone de una aplicación
inicializada. El equipo necesita una base de frontend que pueda instalar,
ejecutar y comprobar de forma reproducible antes de desarrollar las pantallas
del producto.

Esta feature corresponde al primer paso de la fundación técnica del
[roadmap](../../constitution/roadmap.md#5-secuencia-dentro-de-las-etapas).
Su resultado será una base técnica verificable con el stack aprobado.

Esta especificación define el alcance y los criterios aprobados. El enfoque
técnico está en [plan.md](plan.md). La revisión del 2026-10-27 limita el cierre
a la base técnica comprobada en el entorno disponible; difiere la validación
completa de compatibilidad hasta disponer de pantallas y recorridos funcionales.

## 2. Fuentes y antecedentes

- [AGENTS.md](../../../AGENTS.md): flujo SDD, autorizaciones y entrega.
- [Misión](../../constitution/mission.md): propósito del producto e interfaz en español.
- [Stack](../../constitution/tech-stack.md): tecnologías, líneas de versión,
  reproducibilidad, herramientas de calidad y encargo de definir los navegadores
  objetivo en esta especificación.
- [Arquitectura](../../constitution/architecture.md): separación del frontend,
  organización gradual e integración posterior con la API.
- [Convenciones](../../constitution/conventions.md): TypeScript estricto,
  alias de imports, calidad, pruebas y documentación.

La revisión local del 2026-10-26 encontró únicamente documentación: no existen
código de aplicación, manifiestos de dependencias, lockfiles, comandos propios
ni features anteriores. La carpeta tampoco tiene un repositorio Git inicializado.
No hay contratos ni pruebas existentes que preservar o extender.

## 3. Usuarios y recorridos

Los usuarios directos de esta capacidad son quienes desarrollan y revisan MEDLINK.
Los usuarios finales todavía no obtienen funciones de historial médico.

1. Una persona del equipo sigue las instrucciones y prepara las dependencias
   fijadas del frontend.
2. Inicia el entorno de desarrollo y abre una página mínima de MEDLINK.
3. Modifica el contenido o los estilos y comprueba que el entorno refleja el cambio.
4. Ejecuta los controles del componente y genera su distribución estática.
5. Otra persona dispone de las versiones y comandos documentados para repetir
   el recorrido, con evidencia desde una copia limpia en macOS. La repetición
   en Windows queda diferida.

## 4. Alcance

### Base ejecutable

- Inicializar el frontend en `src/frontend/` con React, TypeScript, Vite y
  Tailwind CSS, gestionado con pnpm, conforme a la constitución.
- Permitir su ejecución independiente del backend y de PostgreSQL.
- Mostrar una página mínima en español que identifique MEDLINK y permita
  comprobar el renderizado de React y la aplicación de estilos Tailwind.
  No constituye un diseño definitivo ni un prototipo de funciones de negocio.
- Mantener el contenido legible y sin desbordamiento horizontal en tamaños
  representativos de móvil y escritorio. Los tamaños de comprobación se
  concretarán en la preparación técnica para los entornos acordados.
- Aplicar las convenciones de semántica y accesibilidad pertinentes al contenido
  real de esa página, sin añadir controles artificiales para verificarlas.

### Reproducibilidad y organización

- Fijar las versiones exactas compatibles dentro de las líneas aprobadas,
  declarar los requisitos de Node.js y pnpm y conservar el lockfile de pnpm.
- Mantener TypeScript estricto y verificar el alias `@/` a la raíz `src/` del
  frontend. Crear únicamente la estructura que necesite esta inicialización.
- Documentar requisitos, instalación, desarrollo, comprobaciones, generación
  y previsualización de la distribución con comandos efectivamente verificados.
- Comprobar el recorrido de desarrollo desde una copia limpia en el entorno
  disponible y documentar las limitaciones. macOS y Windows se mantienen como
  sistemas del equipo; verificar ambos no es condición de cierre de esta base.
- Excluir de los archivos versionables las dependencias descargadas, salidas
  generadas y secretos según las convenciones existentes.

### Comprobación de la base

- Disponer de análisis estático con ESLint, formato con Prettier y comprobación
  de tipos diferenciada del build de Vite.
- Configurar Vitest y React Testing Library para comprobar el renderizado
  inicial relevante, sin introducir lógica de negocio solo para añadir pruebas.
- Poder generar y previsualizar localmente la distribución estática.
- Registrar los controles ejecutados y las versiones y entornos realmente
  utilizados; distinguir fallos, limitaciones y comprobaciones pendientes.

## 5. Fuera de alcance

- Backend, base de datos, modelos, migraciones y contratos de API.
- Integración con Django, proxy `/api/`, autenticación, sesiones y CSRF.
- Configuración de Docker Compose y persistencia de sus servicios. La adopción
  de Compose se mantiene; el roadmap sitúa su integración después de las
  inicializaciones correspondientes.
- Registro, perfiles, resumen de salud, documentos, historial y colaboración.
- Diseños definitivos, sistema de componentes, navegación entre pantallas,
  librerías de formularios y estado global.
- Procesamiento de documentos, servicios externos y datos médicos.
- Playwright, integración continua, publicación y despliegue.
- Como condición de cierre: instalación global mediante instaladores específicos,
  repetición en Windows y matriz completa de navegadores y teléfonos. Su
  comprobación se retoma con las primeras pantallas y recorridos funcionales.

## 6. Reglas y restricciones

Se conservan las decisiones aprobadas en las fuentes, sin volver a seleccionarlas
en esta feature. La preparación técnica concretará parches, versiones de
herramientas y configuración; esta especificación define resultados observables.
Una incompatibilidad que obligue a salir de las líneas aprobadas deberá exponerse
y resolverse antes de aplicar el cambio correspondiente.

La página inicial no solicitará datos personales, enviará documentos ni simulará
operaciones médicas o guardados. No necesita API, credenciales ni servicios externos
para funcionar. Las reglas de protección de datos del proyecto siguen vigentes.

Los navegadores y la política de versiones objetivo están confirmados en la
sección 8, conforme al stack. La compatibilidad declarada por una herramienta
no equivale a una comprobación de MEDLINK en ese navegador.

## 7. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | Desde una copia limpia en el entorno disponible, con las versiones fijadas y documentadas, se instalan las dependencias utilizando el lockfile de pnpm sin regenerarlo. Se admite un entorno temporal sin instalación global. |
| CA-02 | El frontend arranca sin backend ni base de datos y muestra la página mínima de MEDLINK en español con los estilos previstos, sin errores de aplicación en consola. |
| CA-03 | Una modificación local de contenido o estilos se refleja durante desarrollo sin reconstruir manualmente la distribución. |
| CA-04 | TypeScript está en modo estricto y el alias `@/` funciona tanto en las comprobaciones como en la ejecución y generación del frontend. |
| CA-05 | Pasan análisis estático, comprobación de formato, comprobación de tipos y la prueba pertinente de renderizado inicial; cada control dispone de un comando documentado. |
| CA-06 | Se genera la distribución estática y su previsualización muestra correctamente la página y sus estilos. Esto no acredita un despliegue de producción. |
| CA-07 | La página conserva legibilidad y disposición, sin desbordamiento horizontal, a 360 y 1280 píxeles CSS en desarrollo y previsualización en el navegador disponible. Se registra el entorno real y sus limitaciones; esta revisión no acredita teléfonos ni la matriz completa de la sección 8. |
| CA-08 | La documentación permite repetir instalación, ejecución y comprobaciones; registra las versiones fijadas y las limitaciones encontradas, sin presentar verificaciones pendientes como exitosas. |
| CA-09 | La entrega mantiene frontend separado y no incorpora pantallas de negocio, dependencias importantes ajenas al alcance, secretos ni datos médicos. |
| CA-10 | Desde una copia limpia en el entorno disponible se puede arrancar el frontend, reflejar cambios de contenido y estilos, ejecutar los controles de calidad y generar y previsualizar la distribución siguiendo la documentación. Se documenta el entorno realmente utilizado. |

El cumplimiento de estos criterios se registra con sus comandos, resultados y
limitaciones en [tasks.md](tasks.md#7-evidencia-de-implementación). La aprobación
de esta especificación no acredita por sí misma su verificación.

## 8. Decisiones y entornos confirmados

### D-01 — Cobertura de navegadores

El usuario aceptó el 2026-10-26 la cobertura propuesta con versiones estables
actuales:

| Entorno | Navegadores objetivo |
|---|---|
| Escritorio macOS | Chrome, Edge, Firefox y Safari. |
| Escritorio Windows | Chrome, Edge y Firefox. |
| Móvil Android | Chrome. |
| Móvil iPhone (iOS) | Safari. |

Al retomar la verificación completa se identificarán y registrarán las
versiones estables actuales de cada navegador objetivo, junto con la fecha.
La evidencia indicará la versión exacta de navegador y sistema operativo y,
para móviles, el dispositivo utilizado. La matriz se revisará al evolucionar
el proyecto; no se promete compatibilidad con versiones históricas sin evaluar.

Esta decisión define la cobertura objetivo de MEDLINK. Por aprobación del usuario
del 2026-10-27, la matriz completa se difiere hasta las primeras pantallas y
recorridos funcionales y no condiciona el cierre de FEAT-001. Las comprobaciones deberán
respetar también los requisitos del stack y registrar cualquier limitación
encontrada. Una comprobación pendiente no se considera aprobada por disponer
del equipo o por existir soporte declarado de una herramienta.

Como referencias técnicas se consultaron el 2026-10-26 la
[compatibilidad de Tailwind](https://tailwindcss.com/docs/compatibility) y la
[guía de build de Vite](https://vite.dev/guide/build.html#browser-compatibility).
Las versiones exactas de las dependencias se concretarán en la preparación
técnica dentro de las líneas aprobadas; no se seleccionan en esta decisión.

### I-01 — Entornos y dispositivos disponibles

El usuario confirmó el 2026-10-26 que el equipo desarrolla con Mac y Windows
y dispone de Android e iPhone para las comprobaciones móviles. Esos entornos
siguen siendo objetivos del proyecto; la repetición en Windows y las pruebas
en dispositivos reales quedan diferidas por la revisión del 2026-10-27.
Linux no forma parte del alcance de verificación de esta feature.

Reducir el ancho de una ventana sirve para revisar la disposición; no acredita
por sí solo funcionamiento en un navegador de un teléfono real. Las versiones
de sistema, navegador y modelos concretos disponibles se registrarán al realizar
las comprobaciones; su disponibilidad no acredita que estas ya se ejecutaron.

No quedan preguntas de alcance identificadas para esta especificación. La
aprobación completa del documento se registra en la sección siguiente.

## 9. Revisión documental

| Fecha | Hecho | Efecto |
|---|---|---|
| 2026-10-26 | El usuario solicita preparar únicamente `spec.md` de la primera feature y consultar las decisiones necesarias. | Autoriza esta preparación; no aprueba el borrador, el plan, las tareas ni la implementación. |
| 2026-10-26 | El usuario acepta la cobertura de navegadores con versiones estables actuales y confirma Mac, Windows, Android e iPhone disponibles. | Resuelve D-01 e I-01; se ajustan la matriz y los criterios de aceptación. La aprobación completa de la especificación sigue pendiente. |
| 2026-10-26 | El usuario aprueba expresamente `spec.md` y solicita preparar `plan.md`, consultando antes las decisiones técnicas relevantes pendientes. | Aprueba esta especificación y autoriza la preparación del plan; no autoriza tareas ni implementación. |
| 2026-10-26 | El usuario aprueba la primera feature y solicita marcarla e implementarla. | Ratifica la especificación y el plan aprobados, aprueba las tareas y autoriza implementar el alcance definido. La revisión final de los resultados queda pendiente. |
| 2026-10-27 | El usuario acepta reducir el alcance de cierre a la inicialización técnica y diferir la comprobación completa de compatibilidad. | Aprueba el ajuste de esta especificación y sus documentos derivados. Se admite la evidencia existente en macOS con entorno temporal y navegador integrado; no acredita las pruebas diferidas ni constituye revisión final de la feature. |
| 2026-10-28 | El usuario aprueba el resultado de FEAT-001 y solicita cerrarla. | Registra la aprobación final del alcance reducido; el informe técnico y el cierre se documentan en las tareas y el roadmap. Las verificaciones diferidas conservan su estado. |

La especificación, el plan y las tareas están aprobados. La aprobación final
del usuario está registrada; el estado y la evidencia se consultan en el roadmap
y las tareas.
