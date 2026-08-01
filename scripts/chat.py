import json
import os
import random
import subprocess
import sys
import tempfile
import wave

import numpy as np
import sounddevice as sd
from dotenv import load_dotenv
from openai import OpenAI

FRECUENCIA_MUESTREO = 16000

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(ROOT, "config.json")
USED_TOPICS_PATH = os.path.join(ROOT, "used_topics.json")


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def elegir_tema(config, used):
    temas = config["temas"]
    recientes = used.get("recientes", [])

    disponibles = [t for t in temas if t not in recientes]
    if not disponibles:
        recientes = []
        disponibles = temas

    tema = random.choice(disponibles)

    recientes.append(tema)
    # nunca recordar más temas de los que hay, si no nos quedaríamos sin opciones
    used["recientes"] = recientes[-(len(temas) - 1):]
    save_json(USED_TOPICS_PATH, used)

    return tema


def decir(texto, voz):
    subprocess.run(["say", "-v", voz, texto])


def grabar_audio():
    fragmentos = []

    def callback(indata, frames, tiempo, status):
        fragmentos.append(indata.copy())

    stream = sd.InputStream(
        samplerate=FRECUENCIA_MUESTREO, channels=1, dtype="int16", callback=callback
    )
    stream.start()
    input("Grabando... pulsa Enter para terminar de hablar.")
    stream.stop()
    stream.close()

    audio = np.concatenate(fragmentos, axis=0)
    ruta = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    with wave.open(ruta, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(FRECUENCIA_MUESTREO)
        f.writeframes(audio.tobytes())

    return ruta


def transcribir(client, ruta):
    with open(ruta, "rb") as f:
        resultado = client.audio.transcriptions.create(
            model="whisper-1",
            file=f,
            language="fr",
        )
    os.remove(ruta)
    return resultado.text.strip()


def construir_prompt_sistema(nivel, tema):
    return (
        f"Eres un profesor de francés nativo, hablando por chat con una alumna de nivel {nivel}. "
        f"La conversación de hoy trata sobre: {tema}. "
        "Habla en francés, adaptando el vocabulario y la complejidad al nivel indicado. "
        "Si la alumna comete un error importante, corrígelo brevemente en español entre paréntesis "
        "y sigue la conversación en francés. Haz preguntas para mantener la conversación viva, "
        "no des discursos largos."
    )


def main():
    load_dotenv(os.path.join(ROOT, ".env"))
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        print("Falta OPENAI_API_KEY. Crea un archivo .env en la raíz del proyecto con:")
        print('OPENAI_API_KEY="tu-clave-aqui"')
        sys.exit(1)

    config = load_json(CONFIG_PATH)
    used = load_json(USED_TOPICS_PATH)
    tema = elegir_tema(config, used)

    client = OpenAI(api_key=api_key)
    mensajes = [
        {"role": "system", "content": construir_prompt_sistema(config["nivel"], tema)}
    ]

    print(f"Tema de hoy: {tema}")
    print("(di 'salir' en cualquier momento para terminar la conversación)\n")

    while True:
        comando = input("Pulsa Enter para hablar (o escribe 'salir'): ").strip()
        if comando.lower() in {"salir", "exit", "quit"}:
            break

        ruta_audio = grabar_audio()
        entrada = transcribir(client, ruta_audio)
        print(f"Tú (transcrito): {entrada}\n")

        if not entrada:
            continue
        if entrada.lower().strip(".!? ") in {"salir", "exit", "quit"}:
            break

        mensajes.append({"role": "user", "content": entrada})

        respuesta = client.chat.completions.create(
            model=config["modelo"],
            messages=mensajes,
        )
        texto = respuesta.choices[0].message.content
        mensajes.append({"role": "assistant", "content": texto})

        print(f"\nProfesor: {texto}\n")
        decir(texto, config["voz"])


if __name__ == "__main__":
    main()
