# MEDLINK — Registro de cambios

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
