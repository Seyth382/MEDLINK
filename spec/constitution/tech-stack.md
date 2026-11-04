# MEDLINK — Stack tecnológico

Estado: Aprobado como definición técnica.
Fecha de preparación: 2026-10-21.
Última actualización y revisión de versiones: 2026-10-22.
Aprobación del documento completo: Usuario, 2026-10-22.
Ajuste de verificación aprobado por el usuario: 2026-10-31 (sección 2, sin revisión de versiones).
Navegación por rutas confirmada por el usuario: 2026-11-01 (sección 2, React Router 8.5.1 en FEAT-004).
Referencia y trabajo visual confirmados por el usuario: 2026-11-03 (sección 2, dashboard implementado de FEAT-006).

## 1. Objetivo y estado de las decisiones

Definir las tecnologías de MEDLINK y las herramientas para desarrollar,
verificar y ejecutar el proyecto. El funcionamiento del producto está en
[`mission.md`](mission.md) y las reglas del agente en [`AGENTS.md`](../../AGENTS.md).

Las decisiones se registran con su procedencia:

- **Definido en los antecedentes:** React, TypeScript, Vite, Tailwind CSS,
  Python, Django, Django REST Framework y PostgreSQL.
- **Confirmado por el usuario el 2026-10-21:** pnpm para JavaScript/TypeScript,
  uv para Python y Docker Compose para frontend, backend y PostgreSQL.
- **Aprobado por el usuario el 2026-10-22:** las líneas de versión de la sección 4,
  herramientas de pruebas y calidad, y decisiones técnicas de este documento.
  Las selecciones pendientes de la sección 9 conservan ese estado.

La aprobación define la base técnica; no acredita instalación, configuración
ni ejecución del sistema. La implementación de features sigue el flujo SDD.
Los otros documentos de la constitución conservan su estado de revisión.

## 2. Frontend

La base definida es React con TypeScript, Vite para desarrollo y build, y
Tailwind CSS para estilos.

Se construirá una aplicación web adaptable a escritorio y móvil,
con TypeScript estricto. Tailwind no determina por sí mismo el diseño visual;
por confirmación del usuario del 2026-11-03, las pantallas tomarán como referencia
el dashboard implementado de [FEAT-006](../features/FEAT-006-dashboard-inicio/spec.md)
y las especificaciones vigentes. Su estilo se extenderá pantalla por pantalla
directamente en el proyecto y se revisará en el navegador. Se reutilizarán
estilos y componentes cuando exista una necesidad real compartida.

Figma queda de lado por ahora; actualizar los mockups no es un prerrequisito
para continuar. Los diseños anteriores conservan su carácter de antecedentes.
Este acuerdo establece la referencia y la forma de revisión visual; el alcance,
el comportamiento y la autorización de implementación de cada cambio siguen
el flujo SDD vigente.

Los navegadores y versiones objetivo se definirán en la especificación de
inicialización del frontend, respetando los requisitos de compatibilidad del
stack aprobado. Se registrarán las versiones utilizadas en la verificación.
Por ajuste aprobado el 2026-10-31, Windows y la matriz de navegadores de
escritorio y teléfonos reales quedan como validación diferida fuera de los
requisitos actuales de cierre y avance. Se mantienen el diseño adaptable y
sus comprobaciones en el entorno disponible. El seguimiento y los procedimientos
para retomarlas cuando se acuerde y haya equipos están en el
[roadmap](roadmap.md#compatibilidad-diferida-de-feat-001); no se acredita
compatibilidad en entornos no comprobados.

Se usará la API `fetch` del navegador para comunicarse con el backend.
La navegación será por rutas, por confirmación del usuario del 2026-11-01;
el mecanismo y la dependencia se definieron en el
[plan aprobado de FEAT-004](../features/FEAT-004-navegacion-rutas/plan.md).
React Router 8.5.1 está incorporado con autorización del usuario del 2026-11-01,
con tipos incluidos y transitivas fijadas en pnpm-lock.yaml. La decisión y sus límites están en
[ADR-001](../../docs/decisions/ADR-001-navegacion-por-rutas.md).
Formularios y gestión de datos remotos se concretarán según las features.
No se seleccionan todavía un framework de componentes, un cliente HTTP adicional
o una librería de estado global.

Node.js será una herramienta de desarrollo y build del frontend; la lógica
principal del servidor seguirá en Django.

## 3. Backend y datos

Python, Django y Django REST Framework constituyen la base definida para el
backend y la API. PostgreSQL es la base de datos principal.

Se utilizarán el ORM y las migraciones de Django para la información
estructurada, con un controlador Psycopg 3 compatible con las versiones elegidas.
Los archivos originales requieren almacenamiento privado separado de las tablas.
No se sustituye PostgreSQL por SQLite en la integración para simplificar el entorno.

Los módulos, modelos y contratos de API se definirán en arquitectura y features.
Este documento no da por implementados el modelo académico ni sus endpoints.

## 4. Líneas de versión aprobadas

Estas líneas fueron aceptadas el 2026-10-22. En las features de inicialización
se elegirá el parche estable mantenido dentro de cada línea, se comprobará la
compatibilidad conjunta y se registrarán las versiones exactas en configuración,
imágenes y lockfiles. La aprobación documental no reemplaza esas verificaciones:

| Componente | Línea aprobada | Criterio |
|---|---|---|
| Node.js | 24 LTS, con parche mantenido. | Línea LTS vigente en la fecha de consulta. |
| React y React DOM | 19.3.x, ambos en la misma versión. | Mantener ambos paquetes alineados. |
| TypeScript | 6.0.x. | Conservar comprobación estricta y build correcto. |
| Vite | 8.3.x. | Usar la línea con mantenimiento regular consultada y comprobar integración. |
| Tailwind CSS | 4.3.x con `@tailwindcss/vite` compatible. | Usar la integración oficial con Vite. |
| Python | 3.13, con parche mantenido. | Combinación admitida por Django 5.2 y DRF. |
| Django | 5.2 LTS, con el parche de seguridad vigente. | Soporte extendido de la serie hasta abril de 2028. |
| Django REST Framework | 3.18.x. | Soporte declarado para Django 5.2 y Python 3.13; fijar parche en el lockfile. |
| PostgreSQL | 17, con actualización menor mantenida. | Serie con soporte hasta noviembre de 2029. |
| pnpm y uv | Versiones estables exactas por fijar en la inicialización. | Misma versión para el equipo, contenedores y futuras comprobaciones automatizadas. |

Node.js y su condición LTS se contrastaron con el [calendario oficial](https://nodejs.org/en/about/previous-releases).
React se contrastó con sus [versiones oficiales](https://react.dev/versions).
TypeScript se contrastó con las [notas de la versión 6.0](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html).
La línea de Vite se contrastó con su [política de versiones](https://vite.dev/releases).
La integración del frontend se apoya en las guías de [Vite](https://vite.dev/guide/)
y [Tailwind con Vite](https://tailwindcss.com/docs/installation/using-vite).

Django 5.2 admite Python 3.13 según su [matriz de instalación](https://docs.djangoproject.com/en/5.2/faq/install/).
Su soporte se detalla en la [tabla de versiones Django](https://www.djangoproject.com/download/).
Los requisitos de DRF se contrastaron en su [documentación oficial](https://www.django-rest-framework.org/#requirements)
y la serie 3.18 en sus [notas de versión](https://www.django-rest-framework.org/community/release-notes/).
PostgreSQL se contrastó con su [política de versiones](https://www.postgresql.org/support/versioning/).

La compatibilidad consultada es documental. Al inicializar se debe comprobar
la resolución conjunta, instalación, ejecución y build de las dependencias
realmente seleccionadas. Una referencia a la última versión estable no permite
actualizaciones mayores automáticas después de fijar el entorno.

## 5. Dependencias y reproducibilidad

pnpm y uv están confirmados por el usuario. Al inicializar cada componente:

- Frontend: declarar dependencias y scripts en `package.json` y versionar
  `pnpm-lock.yaml`. Usar pnpm como gestor del proyecto, sin lockfiles paralelos
  de npm o Yarn. Registrar la versión concreta de pnpm y el runtime requerido.
- Backend: declarar el proyecto y sus dependencias en `pyproject.toml`, versionar
  `uv.lock` y fijar Python. Gestionar el entorno mediante uv; no mantener otro
  inventario manual de dependencias que contradiga el lockfile.
- Separar dependencias de ejecución de herramientas de desarrollo y prueba.
- Utilizar los lockfiles en instalaciones reproducibles del equipo y contenedores.
- Documentar en `README.md` los comandos reales cuando existan y estén verificados.

Estas convenciones se apoyan en la documentación de [pnpm](https://pnpm.io/package_json)
y en la [estructura de proyectos uv](https://docs.astral.sh/uv/concepts/projects/layout/).
No hay comandos operativos de MEDLINK verificados en esta etapa documental.

## 6. Contenedores de desarrollo

El usuario confirmó Docker y Docker Compose para coordinar:

- Frontend React/Vite.
- Backend Django/DRF.
- PostgreSQL.

La configuración debe permitir trabajar con código local, conservar los datos
de desarrollo y los archivos privados al recrear contenedores, y comprobar el
estado de los servicios. Las pruebas deben usar datos y archivos aislados.
Un volumen persistente no reemplaza una copia de respaldo.

Las imágenes y herramientas compartirán las versiones fijadas para el proyecto.
Puertos, volúmenes, red interna y comandos se definirán en su feature. Docker
Compose facilita compartir esa configuración entre integrantes, según la
[documentación de Docker](https://docs.docker.com/compose/intro/features-uses/).

El despliegue de producción sigue pendiente: confirmar Compose para desarrollo
no elige automáticamente alojamiento, servidor web ni configuración de producción.

## 7. Autenticación, permisos y archivos

Se adopta la siguiente base; su configuración se detallará en arquitectura
y en las features correspondientes:

- Autenticación con sesiones Django y `SessionAuthentication` de DRF.
- Frontend y API bajo el mismo origen en la demostración; definir la integración
  local de Vite en la feature correspondiente.
- Protección CSRF en las operaciones que modifican datos, incluido el inicio de
  sesión, y cookies de sesión protegidas según el entorno. Usar HTTPS en producción.
- Permisos de cuenta y roles mediante mecanismos Django, complementados con
  autorización por recurso y operación en la API.
- Almacenamiento privado local para archivos en desarrollo; entrega por endpoints
  autorizados y configuración persistente en Docker.

La autenticación por sesión y sus requisitos se apoyan en la
[documentación de DRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication).
Esta base no concede lectura de historiales por ser Soporte o Administrador.
La matriz de permisos y el almacenamiento de producción quedan por especificar.

## 8. Pruebas y calidad

| Área | Herramientas aprobadas | Uso previsto |
|---|---|---|
| Backend | pytest y pytest-django. | Reglas de negocio, persistencia y API con Django y PostgreSQL. |
| Frontend | Vitest y React Testing Library. | Comportamiento relevante de componentes y flujos de interfaz. |
| Calidad Python | Ruff. | Análisis estático y formato. |
| Calidad frontend | ESLint, Prettier y comprobación TypeScript. | Análisis estático, formato y tipos. |
| Recorridos completos | Playwright, para una etapa posterior. | Flujos críticos estables que justifiquen pruebas de navegador. |

Las primeras herramientas se configurarán durante la fundación técnica y se
usarán según el riesgo de cada cambio. Playwright no requiere instalación
anticipada durante la inicialización básica.

pytest-django proporciona integración con Django según su
[documentación](https://pytest-django.readthedocs.io/en/latest/). La configuración
de Vitest debe respetar sus [requisitos y guía](https://vitest.dev/guide/) y la
versión de Vite elegida. El alcance de las pruebas se define en `AGENTS.md`
y en los criterios de aceptación de cada feature.

## 9. Configuración y servicios pendientes

La configuración debe separar entornos y mantener credenciales fuera del código.
Al implementarla se documentarán las variables necesarias en `.env.example` con
valores ficticios, sin versionar secretos. Los datos de salud no deben aparecer
en logs de errores ni salidas de comprobaciones.

Quedan por elegir cuando exista una feature que los necesite:

- Bibliotecas de extracción de PDF, OCR o proveedor de IA, campos reconocidos
  y condiciones para enviar documentos a un tercero.
- Procesamiento inmediato o en segundo plano y eventual necesidad de una cola.
- Alojamiento, almacenamiento de producción, respaldos y restauración.
- Envío de correos y recuperación de cuentas.
- Integración continua, despliegue y monitoreo de producción.
- Herramientas adicionales de navegación, formularios o gestión de datos remotos.

El stack no incorpora automáticamente servicios externos, motores de búsqueda
independientes ni plataformas de analítica. Su necesidad se evaluará en SDD.

## 10. Aprobación y cambios

El usuario da por listo el stack tecnológico el 2026-10-22, después de revisar
la propuesta de versiones. Se registra como aprobación de la definición técnica
de este documento. No implica que la aplicación esté implementada ni que se
hayan ejecutado pruebas de compatibilidad.

Permanecen pendientes los parches exactos y versiones concretas de herramientas
a fijar y verificar durante la inicialización, la configuración detallada y las
selecciones de la sección 9. Los navegadores y versiones objetivo se resolverán
en la especificación de inicialización del frontend conforme a la sección 2.
Estos pendientes no se consideran motivos para dejar el stack general en estado
de borrador.

Cada inicialización debe registrar las versiones efectivamente elegidas y los
chequeos ejecutados. Los cambios mayores de stack y las dependencias importantes
deben seguir el flujo SDD y la autorización establecida en `AGENTS.md`.

Revisar las líneas de versión fijadas cuando pierdan soporte, exista una
vulnerabilidad relevante sin corrección disponible en esa línea o se compruebe
una incompatibilidad que impida cumplir el alcance aprobado. Documentar el
motivo, las versiones propuestas y las verificaciones necesarias. Los cambios
fuera de las líneas aprobadas requieren revisión y autorización antes de aplicarse.

El usuario aprobó el 2026-10-22 la definición del momento para acordar los
navegadores objetivo y los criterios de revisión de versiones. Estos ajustes
conservan las tecnologías y líneas de versión aprobadas; no seleccionan todavía
navegadores ni acreditan comprobaciones de compatibilidad ejecutadas.
