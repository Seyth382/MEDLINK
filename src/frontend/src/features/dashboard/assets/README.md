# Recursos del dashboard

Obtenidos el 2026-11-03 del Figma entregado por el usuario para implementar
FEAT-006: archivo `ZtrY86i5XJSVOcBGZxWzWC`, página `0:1`, frame `1:3`.
Los SVG conservan sus bytes originales descargados mediante `curl -L` desde
la extracción de contexto; no fueron redibujados, recortados ni sustituidos.
Se usan en MEDLINK conforme a la referencia y al encargo del usuario. El conector
no aporta una licencia separada de estos gráficos ni acredita licencias de sus
fuentes anteriores; no se les atribuye una licencia abierta por inferencia.

## SVG y posiciones

| Archivo                            | Nodo original                                  | Uso y dimensiones originales                                                           |
| ---------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `../../../shared/assets/5328d.svg` | `38:322`                                       | Marca compartida con login, 126.88 × 61; ver inventario compartido.                    |
| `d7156.svg`                        | `32:181`                                       | Inicio del menú, 26 × 23.                                                              |
| `bd89b.svg`                        | `33:185`                                       | Resumen/perfil, 20 × 27.                                                               |
| `9c018.svg`                        | `33:198`                                       | Historial, 22 × 31.                                                                    |
| `17de3.svg`                        | `33:214`                                       | Exámenes del menú, 24 × 31.                                                            |
| `aacdc.svg`                        | `33:220` / `41:1140`                           | Documentos del menú, 25 × 32; el duplicado coincidente del diseño se presenta una vez. |
| `20662.svg`                        | `33:231`                                       | Medicamentos del menú, 28 × 33.                                                        |
| `62ccc.svg`                        | `33:235`                                       | Consultas del menú, 38 × 36.                                                           |
| `3d259.svg`                        | `31:177`                                       | Calendario del menú, 27 × 28.                                                          |
| `1aded.svg`                        | `36:266`                                       | Alergias y condiciones del menú, 33 × 35.                                              |
| `5378d.svg`                        | `36:275`                                       | Configuración del menú, 32 × 32.                                                       |
| `09a89.svg`                        | `36:280`                                       | Ayuda al pie del menú, 32 × 32.                                                        |
| `73bdc.svg`                        | `41:1151`                                      | Indicador Documentos, 36 × 53.                                                         |
| `6584a.svg`                        | `41:1198`                                      | Indicador Exámenes, 41 × 53.                                                           |
| `383ae.svg`                        | `41:1201`                                      | Indicador Medicamentos, 42 × 49.                                                       |
| `1cee5.svg`                        | `41:1205`                                      | Indicador Próxima consulta, 52 × 49.                                                   |
| `a9f51.svg`                        | `19:42` / `19:43`                              | Fondos de Exámenes/Documentos, 195 × 152, adaptables al ancho disponible.              |
| `38274.svg`                        | `19:41`                                        | Fondo de Medicamentos, 203 × 152, adaptable.                                           |
| `563b5.svg`                        | `19:39`                                        | Fondo de Próxima consulta, 223 × 152, adaptable.                                       |
| `13ec0.svg`                        | `I2:64;54626:27716`                            | Vector original de notificaciones, 18.667 × 23.333.                                    |
| `0dbb6.svg`                        | `I4:222;57995:3444`                            | Vector original de flecha de cuenta, 12 × 7.4.                                         |
| `f1022.svg`                        | `I39:1103;52977:33954;58665:37349;54616:25440` | Vector original de búsqueda, 18 × 18.                                                  |

Los componentes Material 3 del archivo no incluyen imports de componentes
existentes en MEDLINK. El proyecto no tiene esa biblioteca instalada. Se obtuvo
contexto de sus vectores internos y se reutilizaron los originales, manteniendo
las dependencias aprobadas. La búsqueda es una presentación no editable;
notificaciones no incluye el contador ficticio del mockup.

No se incorporan reloj, ubicación, separadores de tabla ni iconos de los eventos
de ejemplo: pertenecen a filas de consultas/exámenes/actividad que la spec excluye.
No se utiliza una captura como pantalla ni se conservan URLs de descarga temporales.

## Fuentes locales

- K2D: `K2D-Regular.ttf`, `K2D-Medium.ttf`, `K2D-SemiBold.ttf` y `K2D-Bold.ttf`,
  trasladadas sin modificar a [shared/assets](../../../shared/assets/):
  [Google Fonts, K2D](https://github.com/google/fonts/tree/main/ofl/k2d).
  Copyright 2018 The K2D Project Authors. Licencia SIL OFL 1.1 en [OFL.txt](../../../shared/assets/OFL.txt).
- `Inter.ttf`: archivo variable original `Inter[opsz,wght].ttf` de
  [Google Fonts, Inter](https://github.com/google/fonts/tree/main/ofl/inter).
  Copyright 2020 The Inter Project Authors. Licencia SIL OFL 1.1 en
  [Inter-OFL.txt](Inter-OFL.txt). Se usa en la cabecera.

Las fuentes se distribuyen sin modificar junto a sus avisos y licencias.
K2D y los valores comunes se declaran en `shared/visual.css`, bajo contenedores
explícitos de login y dashboard. Inter e iconos siguen en esta feature. No se
cambia la tipografía global ni la presentación de las otras pantallas.

En las copias de las licencias solo se normalizaron espacios al final de línea;
el contenido y los avisos de autoría se conservan completos.

## Ilustración de bienestar — 2026-11-17

Archivo local: [wellness-person.png](wellness-person.png). Creada para la tarjeta
«Tu bienestar, paso a paso» mediante la herramienta integrada `image_gen`;
sin API/CLI de respaldo ni imágenes de entrada. Las capturas del usuario solo
orientaron el diseño de la tarjeta y no se enviaron al generador. Persona
ficticia, ilustración decorativa, sin identidad real, texto ni marca.

PNG RGBA de 1254 × 1254 px, 976375 bytes, transparencia comprobada. Copia
íntegra del resultado generado, sin modificar; se sirve desde Vite con
dimensiones reservadas, carga diferida y decodificación asíncrona. El original
generado se conserva fuera del proyecto. No se incorpora al frontend una
dependencia de generación ni se llama al generador al usar la aplicación.

Prompt final utilizado:

```text
Use case: illustration-story. Asset type: decorative illustration for a small personal health dashboard card. Create an original friendly flat editorial illustration of one smiling young adult woman, waist-up, dark navy hair, wearing a soft blue casual sweater and holding a light blue clipboard with a small heart symbol. She is an ordinary person organizing her own health information, no white coat, no stethoscope. Soft rounded shapes, clean simple silhouettes readable at 120px tall, minimal gentle shading, muted blues with tiny teal accents matching a calm health app. A small pale blue abstract leaf sprig beside her is fine. Centered compact square composition, entire head and hands visible, no cropping, no lettering, no words, no logos, no border, no card background. Truly transparent background. This is an illustration asset only, not a screenshot or interface. Avoid photographic, 3D, clinical equipment, complicated details.
```
