const LS_API_KEY = "frenchAssistantApiKey";
const LS_USED_TOPICS = "frenchAssistantUsedTopics";
const LS_VOICE = "frenchAssistantVoice";

let config = null;
let apiKey = null;
let mensajes = [];
let mediaRecorder = null;
let audioChunks = [];

function el(id) {
  return document.getElementById(id);
}

function mostrarError(texto) {
  el("status").textContent = texto;
  el("status").classList.add("error");
}

function mostrarEstado(texto) {
  el("status").textContent = texto;
  el("status").classList.remove("error");
}

function cargarUsados() {
  const guardado = localStorage.getItem(LS_USED_TOPICS);
  return guardado ? JSON.parse(guardado) : [];
}

function guardarUsados(lista) {
  localStorage.setItem(LS_USED_TOPICS, JSON.stringify(lista));
}

function elegirTema(config) {
  const temas = config.temas;
  const recientes = cargarUsados();

  let disponibles = temas.filter((t) => !recientes.includes(t));
  if (disponibles.length === 0) {
    disponibles = temas;
  }

  const tema = disponibles[Math.floor(Math.random() * disponibles.length)];

  const nuevosRecientes = [...recientes, tema].slice(-(temas.length - 1));
  guardarUsados(nuevosRecientes);

  return tema;
}

function construirPromptSistema(nivel, tema) {
  return (
    `Eres un profesor de francés nativo, hablando por chat con una alumna de nivel ${nivel}. ` +
    `La conversación de hoy trata sobre: ${tema}. ` +
    "Habla en francés, adaptando el vocabulario y la complejidad al nivel indicado. " +
    "Si la alumna comete un error importante, corrígelo brevemente en español entre paréntesis " +
    "y sigue la conversación en francés. Haz preguntas para mantener la conversación viva, " +
    "no des discursos largos."
  );
}

function renderMensaje(quien, texto) {
  const div = document.createElement("div");
  div.className = "chat-message" + (quien === "Tú" ? " alumna" : "");
  div.innerHTML = `<span class="who">${quien}</span>${texto}`;
  el("chat-log").appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
}

function vocesFrancesas() {
  return speechSynthesis.getVoices().filter((v) => v.lang.startsWith("fr"));
}

function vozElegida() {
  const voces = vocesFrancesas();
  if (voces.length === 0) return null;

  const guardada = localStorage.getItem(LS_VOICE);
  return voces.find((v) => v.voiceURI === guardada) || voces[0];
}

function poblarSelectorVoces() {
  const voces = vocesFrancesas();
  const select = el("voice-select");
  if (voces.length === 0) {
    select.innerHTML = '<option value="">(sin voces francesas disponibles)</option>';
    select.disabled = true;
    return;
  }

  select.disabled = false;
  select.innerHTML = voces
    .map((v) => `<option value="${v.voiceURI}">${v.name} (${v.lang})</option>`)
    .join("");

  const elegida = vozElegida();
  if (elegida) select.value = elegida.voiceURI;
}

function hablar(texto) {
  const utterance = new SpeechSynthesisUtterance(texto);
  utterance.lang = "fr-FR";
  const voz = vozElegida();
  if (voz) utterance.voice = voz;
  speechSynthesis.speak(utterance);
}

async function transcribirAudio(blob) {
  const form = new FormData();
  form.append("file", blob, "audio.webm");
  form.append("model", "whisper-1");
  form.append("language", "fr");

  const respuesta = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!respuesta.ok) {
    const error = await respuesta.text();
    throw new Error(`Error transcribiendo audio: ${error}`);
  }

  const datos = await respuesta.json();
  return datos.text.trim();
}

async function pedirRespuesta() {
  const respuesta = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: config.modelo, messages: mensajes }),
  });

  if (!respuesta.ok) {
    const error = await respuesta.text();
    throw new Error(`Error pidiendo respuesta: ${error}`);
  }

  const datos = await respuesta.json();
  return datos.choices[0].message.content;
}

function esComandoSalir(texto) {
  const limpio = texto.toLowerCase().trim().replace(/[.!?¡¿]/g, "");
  return ["salir", "exit", "quit"].includes(limpio);
}

function terminarConversacion() {
  el("record-btn").classList.add("hidden");
  el("end-btn").classList.add("hidden");
  el("restart-btn").classList.remove("hidden");
  mostrarEstado("Conversación terminada.");
}

async function procesarAudio(blob) {
  try {
    mostrarEstado("Transcribiendo...");
    const entrada = await transcribirAudio(blob);
    if (!entrada) {
      mostrarEstado("No se ha entendido nada, pulsa hablar de nuevo.");
      return;
    }

    renderMensaje("Tú", entrada);

    if (esComandoSalir(entrada)) {
      terminarConversacion();
      return;
    }

    mensajes.push({ role: "user", content: entrada });

    mostrarEstado("Pensando...");
    const texto = await pedirRespuesta();
    mensajes.push({ role: "assistant", content: texto });

    renderMensaje("Profesor", texto);
    hablar(texto);
    mostrarEstado("Pulsa hablar para responder.");
  } catch (err) {
    mostrarError(err.message);
  }
}

async function alternarGrabacion() {
  const boton = el("record-btn");

  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.addEventListener("dataavailable", (e) => audioChunks.push(e.data));
    mediaRecorder.addEventListener("stop", () => {
      stream.getTracks().forEach((track) => track.stop());
      boton.textContent = "🎙️ Hablar";
      boton.classList.remove("recording");
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
      procesarAudio(blob);
    });

    mediaRecorder.start();
    boton.textContent = "⏹️ Detener";
    boton.classList.add("recording");
    mostrarEstado("Grabando...");
  } catch (err) {
    mostrarError("No se ha podido acceder al micrófono: " + err.message);
  }
}

async function empezarConversacion() {
  config = await fetch("config.json").then((r) => r.json());
  const tema = elegirTema(config);

  el("topic-banner").textContent = `Tema de hoy: ${tema}`;
  mensajes = [{ role: "system", content: construirPromptSistema(config.nivel, tema) }];

  el("api-key-section").classList.add("hidden");
  el("chat-section").classList.remove("hidden");
  mostrarEstado("Pulsa hablar para empezar.");
}

function guardarClave() {
  const valor = el("api-key-input").value.trim();
  if (!valor) return;
  localStorage.setItem(LS_API_KEY, valor);
  apiKey = valor;
  empezarConversacion();
}

function cambiarClave() {
  localStorage.removeItem(LS_API_KEY);
  location.reload();
}

function init() {
  el("save-key-btn").addEventListener("click", guardarClave);
  el("record-btn").addEventListener("click", alternarGrabacion);
  el("end-btn").addEventListener("click", terminarConversacion);
  el("restart-btn").addEventListener("click", () => location.reload());
  el("change-key-btn").addEventListener("click", cambiarClave);

  el("voice-select").addEventListener("change", (e) => {
    localStorage.setItem(LS_VOICE, e.target.value);
  });
  el("test-voice-btn").addEventListener("click", () => {
    hablar("Bonjour, comment ça va ?");
  });

  poblarSelectorVoces();
  speechSynthesis.onvoiceschanged = poblarSelectorVoces;

  apiKey = localStorage.getItem(LS_API_KEY);
  if (apiKey) {
    empezarConversacion();
  }
}

document.addEventListener("DOMContentLoaded", init);
