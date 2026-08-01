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
└── scripts/
    ├── chat.py           # el script principal
    └── requirements.txt
```
