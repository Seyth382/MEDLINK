# FEAT-026 — Landing pública de MEDLINK

**Estado** — Especificación aprobada por el usuario.

**Fecha de preparación** — 2026-12-01.

**Aprobación** — Usuario, 2026-12-01. Véase la sección 6.

**Aclaración sobre la entrada principal** — Usuario, 2026-12-01. Véase la sección 6.

**Ajuste en revisión final** — Alcance de carrusel y mascota aprobado. Véase la sección 7.

## 1. Propósito y alcance

La portada es la primera pantalla al abrir la dirección principal de MEDLINK.
Presenta el producto, muestra ejemplos y da acceso al registro y al ingreso.
La portada se dirige a personas que quieren reunir y consultar sus propios
antecedentes de salud. El PDF «landing_medlink_nuevo.pdf», entregado por el
usuario el 2026-12-01, es la referencia visual para escritorio. Para la portada
se usa la foto de consulta entregada por separado junto con ese PDF.

El alcance comprende la portada adaptable, su contenido público, la navegación
entre secciones y los enlaces a los formularios existentes. La demostración
describe las capacidades disponibles al entregar la portada. El registro,
la autenticación, los permisos y el tratamiento de datos de la aplicación
conservan sus reglas vigentes.

## 2. Recorrido y contenido

| Sección | Contenido y comportamiento propuestos |
| --- | --- |
| Portada | Foto de consulta, tratamiento oscuro para dar contraste, marca MEDLINK en blanco, mensaje sobre reunir antecedentes y controlar qué se comparte. «Registrarse» lleva a `/registro`, «Ya tengo cuenta» lleva a `/ingresar` y «Conocer MEDLINK» lleva a la sección de funcionalidades. |
| El problema | «Encontrar tus antecedentes debería ser más fácil». Dos tarjetas con iconos muestran documentos dispersos y los beneficios de reunirlos en MEDLINK. |
| Funcionalidades | Cuatro pestañas con iconos cambian el texto y la vista ilustrativa dentro de la página. «Organiza tus documentos» es la inicial y muestra ejemplos de exámenes, recetas e informes. «Consulta tu historia» muestra la cronología y la relación con documentos de origen. «Resumen de salud» muestra ejemplos de los datos del resumen. «Comparte con autorización» ilustra permisos sobre documentos y aportes que requieren aceptación. |
| Cómo empezar | «Empieza con tu primer documento», con los pasos «Crea tu cuenta», «Guarda un documento» y «Organiza y consulta». Las etiquetas con iconos acompañan los pasos. «Crear mi cuenta y comenzar» lleva a `/registro`. |
| Control de la información | «Tú decides qué compartes». La ilustración distingue la visibilidad del resumen, la consulta de documentos autorizados y la aceptación de un aporte ficticio por su titular. Los interruptores y las acciones ilustran estados del ejemplo. |
| Invitación final | Bloque azul con círculos de fondo, «Tu historia de salud merece estar organizada», «Registrarse» hacia `/registro» e «Iniciar sesión» hacia `/ingresar`. |
| Pie | Marca, aviso de que los datos de las vistas son ficticios y enlace «¿Cómo funciona?» hacia los tres pasos. Los enlaces «Privacidad» y «Términos» se incorporan cuando haya destinos oficiales aprobados. |

## 3. Reglas

- `/` muestra la portada a todas las personas, incluidas las que ya tienen
  sesión. La comprobación de sesión se aplica al entrar a los formularios y
  rutas privadas. Una cuenta con sesión válida abre `/inicio` al elegir
  «Ya tengo cuenta» o pulsar un enlace de registro. Esta regla sustituye las
  redirecciones de la ruta raíz definidas en FEAT-004.
- Los ejemplos se identifican en la propia vista como demostraciones y usan
  datos ficticios incorporados a la portada. Los interruptores y las acciones
  visuales del ejemplo de aportes son ilustraciones estáticas. La interacción
  pública se limita a pestañas y enlaces. La portada presenta el producto con
  contenido local, sin cargar datos de salud ni ejecutar acciones de una cuenta.
- Mantener la composición, el orden de secciones, la paleta y la jerarquía de
  la referencia. En pantallas estrechas, apilar tarjetas y mantener los textos
  y acciones legibles. Adaptar el recorte de la fotografía entregada manteniendo
  reconocible la escena. La tipografía local K2D es una alternativa a Brother 1816.
- Ajustar el texto a las funciones vigentes. El paso de registro explica la
  creación de una cuenta sin anunciar verificación por correo. La sección de
  documentos describe las categorías y formatos admitidos sin prometer búsqueda
  por nombre o fecha, estados de vigencia ni extracción para todos los archivos.
  La sección de control atribuye el aporte a una cuenta autorizada y su
  incorporación a la aceptación del titular.

## 4. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | Abrir o recargar `/` muestra la portada con o sin sesión, incluso cuando la comprobación de sesión está pendiente o falla. La portada se mantiene visible al confirmarse una sesión activa. Las rutas privadas siguen comprobando el acceso directo. |
| CA-02 | Desde la primera pantalla se puede elegir «Registrarse» o «Ya tengo cuenta». Sin sesión, los tres enlaces de registro abren `/registro` y los dos de ingreso abren `/ingresar`. Tras iniciar sesión con éxito se abre `/inicio`. Con una sesión válida, los enlaces de acceso llevan a `/inicio` mediante las rutas existentes. Los enlaces internos llevan a sus secciones. |
| CA-03 | Las cuatro pestañas se pueden seleccionar con puntero y teclado. Cada una tiene contenido propio, un estado seleccionado distinguible y una vista identificada como demostración. |
| CA-04 | La portada usa la foto entregada y conserva las secciones, los iconos y la jerarquía visual del PDF actualizado. En escritorio y móvil se puede leer el contenido y alcanzar las acciones sin solapamientos ni desplazamiento horizontal de la página. El texto y el foco son distinguibles, incluso sobre la foto. |
| CA-05 | Cada demostración usa datos ficticios visibles como tales. Sus interruptores y acciones se presentan como parte de la ilustración. Abrir la portada y recorrerla no solicita datos de salud ni cambia registros, visibilidad o permisos. |
| CA-06 | Un recorrido completo confirma que el texto corresponde a funciones disponibles y que los enlaces del pie tienen destinos válidos. |

## 5. Referencias

- [Misión y alcance](../../constitution/mission.md) y
  [arquitectura](../../constitution/architecture.md).
- [FEAT-004 — Navegación por rutas](../FEAT-004-navegacion-rutas/spec.md),
  [FEAT-008 — Creación de cuenta](../FEAT-008-diseno-registro/spec.md) y
  [FEAT-003 — Identidad y acceso](../FEAT-003-identidad-acceso/spec.md).
- [FEAT-009 — Documentos personales](../FEAT-009-documentos-personales/spec.md),
  [FEAT-017 — Compartición](../FEAT-017-comparticion-documentos/spec.md) y
  [FEAT-018 — Aportes de informes](../FEAT-018-aportes-informes/spec.md).

## 6. Aprobación de la especificación

El 2026-12-01 el usuario respondió «si» a «¿Apruebas este alcance para que
prepare el plan técnico?». Quedó aprobada esta especificación y autorizada la
preparación del [plan técnico](plan.md).

El mismo día el usuario precisó que la landing debe ser la primera pantalla al
abrir MEDLINK y que los botones de crear cuenta y de cuenta existente deben
llevar a la aplicación. La ruta raíz muestra siempre la portada y la primera
sección ofrece ambos accesos. El plan técnico incorpora la aclaración para
revisión.

Después, el usuario entregó una segunda versión del PDF y el JPEG de portada
de 1600 × 897 píxeles. Se incorporaron como referencias de la misma landing y
se actualizaron las tareas de diseño visual, accesibilidad y demostración.

## 7. Ajuste de carrusel y mascota en revisión final

El 2026-12-01 el usuario solicitó convertir «¿Qué puedes hacer con MEDLINK?»
en un carrusel e incorporar a la mascota presentando la aplicación. El
alcance se concentra en esa sección de la portada pública.

Para la implementación del ajuste, este recorrido sustituye las pestañas
descritas en las secciones 2 y 3. La revisión final aplica CA-A01 a CA-A03
en lugar de CA-03. Los criterios restantes de la sección 4 se aplican a
la portada con el carrusel.

### Recorrido

- La mascota saludando presenta MEDLINK junto al título de la sección. El
  mensaje propuesto es «¡Hola! En MEDLINK puedes guardar tus exámenes,
  recetas e informes, consultarlos cuando los necesites y decidir con quién
  compartirlos».
- El carrusel muestra una tarjeta por vez, con el título, la descripción y
  la demostración de cada función. Empieza en «Organiza tus documentos»,
  sigue con «Consulta tu historia», «Resumen de salud» y «Comparte con
  autorización». En la primera tarjeta aparece la segunda pose, con la
  carpeta, junto a la explicación de documentos.
- Las flechas «Anterior» y «Siguiente» quedan en los laterales de la
  tarjeta. Cuatro barras inferiores indican la posición y destacan la tarjeta
  activa. También se puede navegar con teclado o deslizar horizontalmente
  sobre la tarjeta en móvil. El avance responde a la interacción del usuario.
  Al llegar a un extremo, el siguiente avance en esa dirección vuelve al
  otro extremo.
- La explicación de la mascota se presenta como texto visible. Las tarjetas
  muestran las capacidades existentes con ejemplos ficticios. «Conocer
  MEDLINK» sigue llevando a esta sección, que usa los dos PNG entregados por
  el usuario como referencia de las poses.

### Criterios del ajuste

| ID | Resultado verificable |
| --- | --- |
| CA-A01 | La primera tarjeta muestra «Organiza tus documentos». Los botones y el teclado permiten recorrer las cuatro funciones en orden, incluido volver de la cuarta a la primera. Al cambiar se actualizan el indicador y el contenido anunciado, y el foco permanece en el control utilizado. |
| CA-A02 | En móvil se puede avanzar o retroceder con un deslizamiento horizontal sin dificultar el desplazamiento vertical de la página. Los controles y el contenido son legibles en móvil y escritorio. |
| CA-A03 | Se ve la mascota saludando con el mensaje de presentación y la segunda pose en la tarjeta de documentos. El mensaje y las explicaciones se pueden leer como texto, y los ejemplos siguen identificados como demostraciones. |

### Aprobación del alcance

El 2026-12-01 el usuario respondió «si» a «¿Te parece bien este enfoque para
preparar el plan técnico?». El alcance quedó aprobado y se autorizó preparar
el [plan del ajuste](plan.md#7-plan-del-ajuste-de-carrusel-y-mascota).

El 2026-12-02 el usuario pidió adoptar la disposición de la primera captura
de su revisión, con flechas laterales e indicadores bajo el contenido. La
referencia concreta el aspecto visual del carrusel ya aprobado.

El usuario solicitó unir el cambio de tarjeta con un deslizamiento horizontal.
Al avanzar, la tarjeta siguiente entra por la derecha. Al retroceder, la
anterior entra por la izquierda. Con movimiento reducido se cambia de tarjeta
de inmediato. El deslizamiento se inicia con las acciones del carrusel.
