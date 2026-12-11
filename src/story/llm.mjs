// Bring your own LLM. Two connectors cover most setups, both plain HTTPS with no SDKs to install:
//   anthropic  Claude via the Anthropic API (default model claude-opus-5-5)
//   openai     any OpenAI-compatible endpoint: OpenAI, Ollama, LM Studio, OpenRouter, vLLM, ...
// Keys come from the request (typed into the local app, held in memory only) or from the environment.
// Two more paths need no connector at all: your coding agent, or copy-paste into any chat (see AGENTS.md).
import { SCHEMA, buildPrompt, cleanReply } from './archetypes.mjs';

export const PROVIDERS = {
  anthropic: { label: 'Claude (Anthropic API)', baseUrl: 'https://api.anthropic.com', model: 'claude-opus-5-5', keyEnv: 'ANTHROPIC_API_KEY' },
  openai: { label: 'OpenAI-compatible', baseUrl: 'https://api.openai.com/v1', model: '', keyEnv: 'OPENAI_API_KEY' },
};

// Returns { analysis, options }. goal, tone and avoid shape the prompt; count and exclude are for rewriting one pitch.
export async function generateOptions(brief, { provider = 'anthropic', apiKey, baseUrl, model, ...promptOpts } = {}) {
  const p = PROVIDERS[provider];
  if (!p) throw new Error(`Unknown provider "${provider}"`);
  const key = apiKey || process.env[p.keyEnv];
  const { system, user } = buildPrompt(brief, promptOpts);
  const text = provider === 'anthropic'
    ? await anthropic({ key, model: model || p.model, system, user, baseUrl: baseUrl || p.baseUrl })
    : await openaiCompatible({ key, model, system, user, baseUrl: baseUrl || p.baseUrl });
  return cleanReply(text);
}

async function post(url, headers, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(300000) })
    .catch((e) => { throw new Error(`Could not reach ${new URL(url).origin}. Is it running, and is the address right? (${e.cause?.code ?? e.message})`); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error?.message ?? data.message ?? `${res.status} ${res.statusText}`), { status: res.status });
  return data;
}

async function anthropic({ key, model, system, user, baseUrl }) {
  if (!key) throw new Error('No Anthropic API key. Paste one in the app or set ANTHROPIC_API_KEY.');
  const data = await post(`${baseUrl.replace(/\/$/, '')}/v1/messages`, {
    'x-api-key': key,
    'anthropic-version': '2026-10-21',
    'anthropic-beta': 'server-side-fallback-2026-07-01',
  }, {
    model,
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    fallbacks: 'default',
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (data.stop_reason === 'refusal') throw new Error('The model declined this request. Try again, or edit the brief.');
  if (data.stop_reason === 'max_tokens') throw new Error('The reply was cut off. Try again.');
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function openaiCompatible({ key, model, system, user, baseUrl }) {
  if (!model) throw new Error('Set a model name for the OpenAI-compatible endpoint (for example llama3.1 in Ollama).');
  const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const headers = key ? { authorization: `Bearer ${key}` } : {};
  const body = { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
  try {
    const data = await post(url, headers, { ...body, response_format: { type: 'json_schema', json_schema: { name: 'story_options', strict: true, schema: SCHEMA } } });
    return data.choices[0].message.content;
  } catch (e) {
    // Older local servers do not know json_schema; plain JSON mode (or nothing) still works with the prompt.
    if (e.status !== 400 && e.status !== 422) throw e;
    const data = await post(url, headers, { ...body, response_format: { type: 'json_object' } }).catch(() => post(url, headers, body));
    return data.choices[0].message.content;
  }
}
