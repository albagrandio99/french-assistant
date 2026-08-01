# french-assistant

Mi profesor de francés con IA 🇫🇷

Cada vez que ejecuto el script, la IA elige **sola** un tema de conversación
distinto (ir de compras, una entrevista de trabajo, quedar con un amigo...)
y conversa conmigo en francés, adaptado a mi nivel, corrigiéndome cuando
hace falta.

## Cómo funciona

1. `scripts/chat.py` elige un tema de `config.json` que no se haya usado
   recientemente (el historial se guarda en `used_topics.json`, para no
   repetir siempre lo mismo).
2. Con ese tema arma un mensaje de sistema para la API de OpenAI (el mismo
   modelo de ChatGPT) y abre una conversación en la terminal.
3. El profesor lee su respuesta en voz alta (con la voz francesa de macOS
   configurada en `config.json`), además de mostrarla en texto.
4. Para responder, pulso Enter, hablo en francés por el micrófono, y pulso
   Enter otra vez para terminar de grabar. El audio se manda a la API de
   Whisper de OpenAI forzando francés como idioma (así no depende del
   Dictado del sistema, que a veces confundía español y francés). El
   profesor corrige mis errores importantes en español entre paréntesis.
5. Escribo `salir` para terminar.

No hay servidor ni base de datos: todo vive en este repositorio y se
ejecuta en local, en mi ordenador.

## Cómo usarlo

```bash
pip install -r scripts/requirements.txt
```

Crear un archivo `.env` en la raíz del proyecto (nunca se sube a Git, está
en `.gitignore`) con:

```
OPENAI_API_KEY="tu-clave-aqui"
```

Y ejecutar:

```bash
python3 scripts/chat.py
```

## Personalizar

En `config.json`:

- `nivel`: mi nivel de francés (ej. "B1"), para que adapte el vocabulario.
- `modelo`: el modelo de OpenAI a usar.
- `voz`: la voz de macOS que lee las respuestas del profesor (ver voces
  francesas disponibles con `say -v '?' | grep fr_FR`).
- `temas`: la lista de posibles temas de conversación — añadir o quitar
  libremente.

## Estructura

```
french-assistant/
├── README.md
├── CLAUDE.md
├── .gitignore
├── config.json          # nivel, modelo y lista de temas
├── used_topics.json     # temas usados recientemente (para no repetir)
├── scripts/
│   ├── chat.py           # el script principal
│   └── requirements.txt
└── docs/                 # versión web (ver más abajo)
```

## Versión web (rama `web-version`)

La misma idea, pero como página web en vez de script de terminal — para
no depender de tener el ordenador con Python configurado. Vive en
`docs/` para poder publicarse con GitHub Pages, igual que el proyecto
`knowledge`.

La diferencia clave es que aquí cada mensaje dispara una llamada a la
API de OpenAI **en el momento** (no se puede generar de antemano como en
`knowledge`), así que la propia página necesita tu clave de OpenAI para
funcionar. Como GitHub Pages es público, la clave nunca se guarda en el
código: la primera vez que abres la página te pide que la pegues, y
queda guardada solo en el `localStorage` de tu navegador (nunca se sube
a Git, nunca sale de tu navegador salvo hacia la API de OpenAI). Si
cambias de navegador u ordenador, tendrás que volver a pegarla una vez.

Diferencias con el script de terminal:

- El profesor habla usando la síntesis de voz del navegador (elige
  automáticamente una voz francesa disponible), en vez de la voz de
  macOS configurada en `config.json`.
- Los temas ya usados recientemente se recuerdan en el navegador
  (`localStorage`), no en `used_topics.json`.

Para probarla en local antes de publicarla, hace falta servir la
carpeta con un servidor (abrir el `index.html` directamente con
`file://` no funciona por las restricciones de seguridad del
navegador), por ejemplo:

```bash
cd docs
python3 -m http.server
```

y abrir `http://localhost:8000` en el navegador.
