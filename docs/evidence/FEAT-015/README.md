# FEAT-015 — Evidencia de implementación

Fecha local: 2026-11-11, America/Santiago. Solo datos ficticios `example.test`.
Revisión técnica independiente sin hallazgos; revisión final y cierre aprobados
por el usuario el 2026-11-12, con [registro en tareas, sección 15](../../../spec/features/FEAT-015-visibilidad-resumen-salud/tasks.md#15-revisión-final-y-cierre--2026-11-12).
La fuente detallada de resultados y cobertura es
[tasks.md, sección 12](../../../spec/features/FEAT-015-visibilidad-resumen-salud/tasks.md#12-implementación-y-evidencia--2026-11-11).

- Backend: 362 pruebas correctas, incluidas 88 nuevas, en PostgreSQL aislado;
  Ruff, formato, Django y migraciones correctos. Migración aditiva aplicada en desarrollo.
- Frontend: 195 pruebas correctas, incluidas 23 nuevas; lint, formato, tipos y
  build correctos. La repetición completa usó `--maxWorkers 1` tras dos tiempos
  de espera del dashboard al ejecutar controles simultáneamente.
- [Resultados HTTP](api-results.json): cuatro estados del cuestionario, recursos
  propios, todas visibles/ocultas, persistencia tras nuevo ingreso, CSRF,
  manipulación y conflicto entre dos sesiones. Edición real de primera respuesta,
  alta, corrección, retiro/cambio de estado y sección oculta conserva preferencias.
- [Recorridos de navegador](browser-states.json): ambas vistas con cuatro cuentas
  ficticias; desarrollo en localhost:5175 y preview del build en localhost:4176.
  Se conservó el servicio que ocupaba 4175. Dos pestañas reales producen conflicto
  visible y recuperación; datos ocultos siguen en dashboard y Mi perfil propios.
- Navegador integrado: 360 × 800 y 1280 × 900 CSS; ancho del documento igual al
  viewport y veinte entradas largas completas (21 elementos con una terapia).
  Tab pasó de alergias a condiciones; Espacio cambió un control; foco al título
  y decisión de salida comprobados. Se retiró el override de viewport al terminar.
- Respuestas perdidas, fallo de recuperación, CSRF y validación, errores de
  lectura, navegación y resultados tardíos se simularon con Vitest/jsdom. Rollback
  y esperas entre conexiones se comprobaron en pytest/PostgreSQL. No se cortaron
  servicios reales ni se simuló transporte mediante el navegador.

Capturas del navegador, sin datos reales ni credenciales:

| Captura | Resultado |
|---|---|
| [Configuración a 360 px](settings-360.jpg) | Selección independiente de medicamentos y terapias en desarrollo. |
| [Configuración del build a 360 px](settings-preview-360.jpg) | Persistencia de selección en preview. |
| [Configuración a 1280 px](settings-1280.jpg) | Presentación del build de escritorio. |
| [Vista previa a 360 px](preview-360.jpg) | Lista máxima y textos largos en desarrollo. |
| [Vista previa del build a 360 px](preview-build-360.jpg) | Lista máxima con API real en preview. |
| [Vista previa a 1280 px](preview-1280.jpg) | Cinco secciones y procedencia/fecha técnica en preview. |
| [Conflicto real](conflict-360.jpg) | No se sobrescribe la elección de otra pestaña. |
| [Todas ocultas](hidden-360.jpg) | Mensaje de ausencia de información visible sin negar antecedentes. |

Windows y matriz real de navegadores/teléfonos siguen diferidos según el roadmap.
Esta revisión no acredita consulta ajena, disponibilidad continua, producción ni
validación clínica. El cierre conserva estas limitaciones y la evidencia original.
