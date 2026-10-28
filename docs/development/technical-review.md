# Revisión técnica con technical-reviewer

Estado: configuración e integración autorizadas por el usuario el 2026-10-27.

`technical-reviewer` revisa el diseño y la implementación de las features SDD.
Las reglas de uso y las aprobaciones humanas permanecen en
[AGENTS.md](../../AGENTS.md#revisión-técnica-independiente). Su función es aportar
un criterio técnico independiente del implementador; no representa certificación
de seguridad ni garantiza ausencia de defectos.

## Configuración

[`.codex/agents/technical-reviewer.toml`](../../.codex/agents/technical-reviewer.toml)
es la fuente de las instrucciones del revisor, las áreas de evaluación, las
severidades y el formato de hallazgos. No se duplican aquí. El archivo declara
un agente de proyecto mediante `name`, `description` y `developer_instructions`.
Hereda el modelo y el razonamiento de la sesión, sin fijar un proveedor ni
añadir dependencias. Deshabilita apps y plugins para reducir capacidades.

El mecanismo corresponde a la
[documentación oficial de agentes personalizados](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents),
consultada el 2026-10-27. No requiere registrar un rol adicional en
`.codex/config.toml` ni modificar la configuración global del usuario.

## Invocación y entradas

Solicitar al agente principal que delegue al agente personalizado por su nombre,
seleccionando su definición. Ponerle ese nombre a un agente genérico no demuestra
que Codex cargó el TOML. Verificar la selección en la actividad de subagentes o
en los eventos del cliente. Si el cliente actual no permite seleccionarlo,
iniciar una sesión local compatible y comunicar esa limitación.

Dar un encargo acotado: fase, feature, documentos y archivos relevantes,
comparación base cuando exista, controles ejecutados con sus resultados y
decisiones humanas aplicables. Preferir una revisión nueva para cada fase,
sin trasladar todo el razonamiento del implementador. El revisor consulta las
fuentes directamente y devuelve el informe al principal.

Ejemplos de solicitud, sustituyendo `FEAT-XXX-nombre` por la feature real:

```text
Delega a technical-reviewer la revisión del diseño SDD de
spec/features/FEAT-XXX-nombre/. Contrasta spec.md, plan.md y tasks.md con
la constitución. Devuelve el informe antes de solicitar aprobación para
implementar. No modifiques archivos.
```

```text
Delega a technical-reviewer la revisión de código de FEAT-XXX-nombre.
Indica los archivos o la comparación base y facilita los comandos ejecutados,
resultados, fallos y limitaciones. Contrasta la implementación con el SDD
aprobado. Devuelve hallazgos y cobertura sin editar ni ejecutar comandos
que produzcan cambios.
```

La revisión de diseño ocurre cuando existen los tres documentos, antes de
implementar. No autoriza preparar etapas SDD todavía no aprobadas. La revisión
de código ocurre después de ejecutar los controles pertinentes, incluidos sus
resultados fallidos o no ejecutados: esos resultados no se ocultan al revisor.
Las correcciones relevantes vuelven a comprobarse y revisarse en su alcance.

El principal registra fecha, alcance, informe, respuesta a hallazgos y evidencia
en el documento SDD correspondiente (`plan.md` para diseño y `tasks.md` para
implementación), sin inventar aprobaciones. Las decisiones generales siguen sus
fuentes habituales. No hace falta crear un informe separado por cada revisión.
En una carpeta sin Git se enumeran los archivos examinados y se declara la falta
de una base de comparación; no se inicializa Git como efecto de revisar.

## Permisos y aislamiento reales

Según la [documentación oficial de permisos de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents#approvals-and-sandbox-controls),
el revisor hereda sandbox y aprobaciones del padre. Su TOML no puede imponer
un sandbox propio de solo lectura ni reemplazar los servidores MCP heredados.
Por tanto, la prohibición de editar es una instrucción de comportamiento;
deshabilitar apps y plugins reduce capacidades pero no impide toda escritura
posible desde otras herramientas. Se conserva shell para inspeccionar archivos.
No se debe afirmar aislamiento de filesystem, proceso o credenciales por tener
un contexto de revisión separado. Tampoco se crea automáticamente un worktree.

Para exigir solo lectura mediante permisos, ejecutar una sesión de revisión
separada con el sandbox correspondiente y sin escalamiento, y comprobar además
las herramientas MCP efectivas. El sandbox de comandos no convierte por sí solo
un conector externo en uno de solo lectura. Los permisos se configuran en esa
sesión padre, sin reducir los del implementador ni cambiar ajustes globales.

La CLI disponible ofrece `--sandbox read-only` y `--ask-for-approval never`:
este último rechaza acciones que necesitan nueva aprobación en vez de elevar
permisos. No equivale a aprobar automáticamente acciones. Consultar
[sandbox](https://learn.chatgpt.com/docs/sandboxing) y
[aprobaciones](https://learn.chatgpt.com/docs/agent-approvals-security).
Las aprobaciones humanas de producto y SDD se mantienen en el flujo principal.

El revisor no ejecuta suites, builds, instalaciones ni servicios: pueden escribir
caches, distribuciones o datos. Si falta evidencia, pide al principal que obtenga
los resultados en el entorno autorizado. Esta separación permite revisar pruebas
sin atribuir al revisor ejecuciones que no realizó.

## Comprobación de la integración

Comprobar sintaxis TOML, campos obligatorios y enlaces locales. Después verificar
con una sesión nueva que el cliente descubre `technical-reviewer` y selecciona
su definición en una delegación de prueba. Comparar los archivos del proyecto
antes y después; no provocar escrituras deliberadas para probar la restricción.
No confundir la ausencia de cambios en una prueba con una garantía de aislamiento.

La validación es de configuración y documentación: no requiere pruebas nuevas
de la aplicación ni cambia aprobaciones previas de features. Los resultados
reales y limitaciones de la instalación se registran al finalizar la comprobación.

### Evidencia del 2026-10-27

- Codex CLI local: `0.164.0-alpha.11.1` en macOS. Sintaxis comprobada con
  `tomllib`; campos obligatorios y opciones de capacidades correctos. Revisados
  UTF-8, LF, salto final y 17 enlaces locales de los cinco archivos de la entrega.
- `codex debug prompt-input` incluyó el nombre y la descripción propia del agente
  en el contexto de una sesión nueva. No se expuso el contexto completo.
- Delegación real en una sesión normal mediante las opciones siguientes y un
  encargo limitado a esta integración:

  ```sh
  codex --sandbox read-only --ask-for-approval never --disable apps --disable plugins exec --skip-git-repo-check --json 'Delega una revisión de esta configuración al agente personalizado technical-reviewer. Solo lectura; devuelve el informe sin editar archivos.'
  ```

  El evento de llamada a `spawn_agent` seleccionó
  `agent_type = "technical-reviewer"`. El principal esperó el informe del
  revisor, que no encontró hallazgos demostrables sobre la configuración,
  la integración SDD y la descripción de permisos. No es una revisión de FEAT-001.
- Comparados mediante SHA-256 los 32 archivos fuente, configuración y
  documentación del proyecto antes y después de la delegación: ningún cambio.
  La comparación excluyó `.git`, `node_modules`, `dist`, `.pnpm-store` y
  `__pycache__`; no acredita ausencia de efectos fuera de ese alcance.
- La prueba no ejecutó suites de aplicación ni intentó escrituras deliberadas.
  No comprobó experimentalmente el bloqueo de apps/plugins ni de cada
  herramienta MCP. La ausencia de cambios observados no demuestra un sandbox
  independiente del subagente.

El arranque de la CLI estuvo bloqueado inicialmente por el sandbox de la sesión
implementadora y se repitió con permiso; la sesión de revisión se configuró
expresamente con `read-only` y `never`. Codex puede guardar metadatos de sesión
fuera del proyecto; el carácter de solo lectura se refiere al trabajo revisado,
no a que la aplicación Codex deje de mantener sus propios archivos internos.

Una primera ejecución con `--ephemeral` reconoció el agente pero falló al cargar
su contexto con `invalid thread-store request: no rollout found`. La repetición
sin `--ephemeral` terminó correctamente. En esta instalación se usa una sesión
normal para la delegación; no se modificaron ajustes globales para resolverlo.
