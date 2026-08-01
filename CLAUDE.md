# french-assistant

Repositorio personal de Alba. Es nueva en Git y programación (ver su
proyecto anterior, `knowledge`) — explica los conceptos técnicos y las
acciones de Git en términos simples antes de asumir que los conoce.

## Qué es este proyecto

Un profesor de francés conversacional: un script de terminal
(`scripts/chat.py`) que cada vez elige un tema distinto de `config.json`
(evitando repetir los usados recientemente, guardados en
`used_topics.json`) y abre una conversación en francés vía la API de
OpenAI, adaptada al nivel indicado.

A diferencia de `knowledge` (contenido generado periódicamente y servido
como web estática), esto es una conversación en vivo: cada mensaje del
usuario dispara una llamada a la API en el momento, así que no puede ser
una web estática con GitHub Actions — se ejecuta en local.

## Arquitectura

- **Sin backend ni base de datos**: todo el estado (temas, historial de
  temas usados) vive en archivos JSON del propio repo. La API de OpenAI
  es la única dependencia externa.
- **Variedad de temas**: no usa ninguna fuente externa tipo "Instituto
  Francés" — simplemente rota entre los temas definidos a mano en
  `config.json`, guardando en `used_topics.json` los usados más
  recientemente para no repetir.
- **Secretos**: `OPENAI_API_KEY` vive en un archivo `.env` local,
  nunca en el código ni en Git (está en `.gitignore`).

## Versión web (rama `web-version`)

Además del script de terminal, existe una versión web en `docs/`
(pensada para GitHub Pages, como `knowledge`). Ojo con una diferencia
importante respecto a `knowledge`: ahí el contenido se genera una vez
al día vía GitHub Actions y el HTML solo lee JSON ya generado, sin
secretos en el navegador. Aquí no se puede hacer eso, porque cada
mensaje de la conversación dispara una llamada a la API en el momento
en que la alumna habla — no hay nada que "pre-generar". Por eso la
página pide la `OPENAI_API_KEY` la primera vez y la guarda en
`localStorage` del navegador (nunca en el código ni en Git, ya que
GitHub Pages es público). Ver la sección "Versión web" del README para
el resto de detalles (voz vía Web Speech API en vez de `say` de macOS,
temas usados guardados en `localStorage` en vez de `used_topics.json`).

## Convenciones

- Nada de sobre-ingeniería: es un proyecto de aprendizaje personal, no un
  producto — preferir la solución más simple que funcione.
- Si en el futuro se quisiera una versión con historial persistente entre
  sesiones, interfaz web, o publicación online, seguir el patrón de
  `knowledge` (repasar su CLAUDE.md) mejor que reinventar uno nuevo.
