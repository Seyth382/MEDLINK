# Recursos visuales compartidos

Extraídos del dashboard existente el 2026-11-04 para FEAT-007, sin modificar
sus bytes. Login y dashboard importan la misma marca y las mismas fuentes.
El resto de iconos e Inter permanece en `features/dashboard/assets/`.

- `5328d.svg`: marca original, nodo `38:322`, 126.88 × 61. Obtenida el
  2026-11-03 del Figma entregado por el usuario, archivo
  `ZtrY86i5XJSVOcBGZxWzWC`, página `0:1`, frame `1:3`, para FEAT-006.
  Su uso sigue el encargo y la referencia del usuario. El conector no aportó
  una licencia separada del gráfico; no se le atribuye una licencia abierta.
- `K2D-Regular.ttf`, `K2D-Medium.ttf`, `K2D-SemiBold.ttf`, `K2D-Bold.ttf`:
  [Google Fonts, K2D](https://github.com/google/fonts/tree/main/ofl/k2d).
  Copyright 2018 The K2D Project Authors, SIL OFL 1.1 en [OFL.txt](OFL.txt).
  Se distribuyen sin modificar con sus avisos; en la copia de la licencia solo
  se habían normalizado espacios al final de línea.

`shared/visual.css` declara K2D y los valores comunes bajo `.medlink-visual`.
Cada feature aplica la tipografía en su contenedor; no hay sustitución global.
Los imports de Vite sirven archivos locales tanto en desarrollo como en build,
sin consultas a Figma o Google Fonts durante el uso de la aplicación.

El [inventario original](../../features/dashboard/assets/README.md) conserva
los nodos y la procedencia de los recursos específicos del dashboard.
