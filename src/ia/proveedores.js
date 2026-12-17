// Adaptadores de los tres proveedores. Son funciones puras: arman la petición y leen la respuesta.
// No se fijan nombres de modelo: se cargan desde la API del proveedor al comprobar la conexión.
import { ErrorIA } from './errores.js';

export const PROVEEDORES = {
  anthropic: {
    id: 'anthropic',
    nombre: 'Claude (Anthropic)',
    dominio: 'api.anthropic.com',
    dondeClave: 'https://console.anthropic.com/settings/keys',
    nota: 'Se paga por uso, aparte de una suscripción a Claude. Conviene poner un límite de gasto mensual a la clave.',
    prefijoClave: 'sk-ant-',
    peticionModelos: (clave) => ({ url: 'https://api.anthropic.com/v1/models?limit=100', init: { method: 'GET', headers: cabecerasAnthropic(clave) } }),
    leerModelos: (j) => (j.data || []).map((m) => ({ id: m.id, nombre: m.display_name || m.id })),
    elegirPorDefecto: (ms) => ms.find((m) => /haiku/i.test(m.id)) || ms[0],
    peticion: ({ clave, modelo, sistema, usuario, maxTokens }) => ({
      url: 'https://api.anthropic.com/v1/messages',
      init: { method: 'POST', headers: { ...cabecerasAnthropic(clave), 'content-type': 'application/json' }, body: JSON.stringify({ model: modelo, max_tokens: maxTokens, system: sistema, messages: [{ role: 'user', content: usuario }] }) },
    }),
    leerTexto(j) {
      if (j.stop_reason === 'refusal') throw new ErrorIA('bloqueada');
      const t = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      if (!t) throw new ErrorIA('respuesta', 'sin texto');
      return t;
    },
  },
  openai: {
    id: 'openai',
    nombre: 'ChatGPT (OpenAI)',
    dominio: 'api.openai.com',
    dondeClave: 'https://platform.openai.com/api-keys',
    nota: 'La API se paga por uso y es distinta de la suscripción a ChatGPT. Conviene poner un límite de gasto.',
    prefijoClave: 'sk-',
    peticionModelos: (clave) => ({ url: 'https://api.openai.com/v1/models', init: { method: 'GET', headers: { authorization: `Bearer ${clave}` } } }),
    leerModelos: (j) =>
      (j.data || [])
        .map((m) => m.id)
        .filter((id) => /^(gpt|o\d|chatgpt)/i.test(id) && !/(embed|audio|realtime|image|tts|whisper|transcribe|moderation|search|instruct|codex|dall)/i.test(id))
        .sort()
        .map((id) => ({ id, nombre: id })),
    elegirPorDefecto: (ms) => ms.find((m) => /mini/i.test(m.id) && !/\d{4}-\d{2}-\d{2}/.test(m.id)) || ms.find((m) => /mini/i.test(m.id)) || ms[0],
    peticion: ({ clave, modelo, sistema, usuario, maxTokens }) => ({
      url: 'https://api.openai.com/v1/chat/completions',
      init: { method: 'POST', headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: modelo, max_completion_tokens: maxTokens, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }) },
    }),
    leerTexto(j) {
      const c = j.choices && j.choices[0];
      if (!c) throw new ErrorIA('respuesta', 'sin opciones');
      if (c.finish_reason === 'content_filter' || c.message?.refusal) throw new ErrorIA('bloqueada');
      const t = c.message && c.message.content;
      if (!t) throw new ErrorIA('respuesta', 'sin texto');
      return t;
    },
  },
  gemini: {
    id: 'gemini',
    nombre: 'Gemini (Google)',
    dominio: 'generativelanguage.googleapis.com',
    dondeClave: 'https://aistudio.google.com/apikey',
    nota: 'Google AI Studio ofrece un nivel gratuito con límites de uso. Es la opción más simple para partir. En el nivel gratuito Google puede usar lo que envíes para mejorar sus productos: revisa sus condiciones.',
    prefijoClave: 'AIza',
    peticionModelos: (clave) => ({ url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', init: { method: 'GET', headers: { 'x-goog-api-key': clave } } }),
    leerModelos: (j) =>
      (j.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name))
        .map((m) => ({ id: String(m.name).replace(/^models\//, ''), nombre: m.displayName || m.name })),
    elegirPorDefecto: (ms) => ms.find((m) => /flash/i.test(m.id) && !/(lite|preview|exp|thinking|image|tts|live|latest)/i.test(m.id)) || ms.find((m) => /flash/i.test(m.id)) || ms[0],
    peticion: ({ clave, modelo, sistema, usuario, maxTokens }) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
      init: { method: 'POST', headers: { 'x-goog-api-key': clave, 'content-type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: usuario }] }], generationConfig: { maxOutputTokens: maxTokens, responseMimeType: 'application/json' } }) },
    }),
    leerTexto(j) {
      if (j.promptFeedback && j.promptFeedback.blockReason) throw new ErrorIA('bloqueada');
      const c = j.candidates && j.candidates[0];
      if (!c) throw new ErrorIA('respuesta', 'sin candidatos');
      if (c.finishReason === 'SAFETY' || c.finishReason === 'RECITATION') throw new ErrorIA('bloqueada');
      const t = ((c.content && c.content.parts) || []).map((p) => p.text || '').join('');
      if (!t) throw new ErrorIA('respuesta', 'sin texto');
      return t;
    },
  },
};

function cabecerasAnthropic(clave) {
  return { 'x-api-key': clave, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
}

export const LISTA = Object.values(PROVEEDORES);
