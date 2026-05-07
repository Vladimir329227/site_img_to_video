/**
 * Прямые fetch() из браузера к huggingface.co / fal.run дают TypeError: Failed to fetch (CORS).
 * Одинаковые пути /__hf_proxy/* обрабатывает Vite (dev/preview), Netlify (public/_redirects), Vercel (vercel.json).
 *
 * Важно: InferenceClient при provider "auto" дергает huggingface.co ДО вызова с кастомным fetch,
 * поэтому подменяем globalThis.fetch (см. installInferenceFetchProxy в main.tsx).
 */
const nativeFetch = globalThis.fetch.bind(globalThis)

const PREFIX_HUB = '/__hf_proxy/hub'
const PREFIX_ROUTER = '/__hf_proxy/router'
const PREFIX_FAL = '/__hf_proxy/fal'
const PREFIX_FAL_QUEUE = '/__hf_proxy/fal-queue'

function rewriteInferenceUrl(url: string): string {
  try {
    const u = new URL(url)
    if (u.origin === 'https://huggingface.co') {
      return `${PREFIX_HUB}${u.pathname}${u.search}`
    }
    if (u.origin === 'https://router.huggingface.co') {
      return `${PREFIX_ROUTER}${u.pathname}${u.search}`
    }
    if (u.origin === 'https://fal.run') {
      return `${PREFIX_FAL}${u.pathname}${u.search}`
    }
    if (u.origin === 'https://queue.fal.run') {
      return `${PREFIX_FAL_QUEUE}${u.pathname}${u.search}`
    }
  } catch {
    /* ignore */
  }
  return url
}

export function shouldUseInferenceProxy(): boolean {
  if (import.meta.env.VITE_HF_INFERENCE_PROXY === 'false') return false
  return true
}

export function createInferenceFetch(): typeof fetch {
  if (!shouldUseInferenceProxy()) return nativeFetch

  return function inferenceFetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    if (typeof input === 'string') {
      const next = rewriteInferenceUrl(input)
      return nativeFetch(next, init)
    }
    if (input instanceof URL) {
      return nativeFetch(rewriteInferenceUrl(input.href), init)
    }
    if (input instanceof Request) {
      const next = rewriteInferenceUrl(input.url)
      if (next === input.url) return nativeFetch(input, init)
      return nativeFetch(new Request(next, input))
    }
    return nativeFetch(input, init)
  }
}

/** Вызывать один раз при старте приложения (до первого Inference запроса). */
export function installInferenceFetchProxy(): void {
  if (!shouldUseInferenceProxy()) return
  globalThis.fetch = createInferenceFetch()
}
