import {
  InferenceClientHubApiError,
  InferenceClientProviderApiError,
} from '@huggingface/inference'

function stringifyBody(body: unknown): string {
  if (typeof body === 'string') return body
  try {
    return JSON.stringify(body)
  } catch {
    return String(body)
  }
}

const FETCH_HINT =
  ' Убедитесь, что открываете сайт через сервер (`npm run dev` / `npm run preview` / Netlify / Vercel), не файл с диска. Отключить прокси: `VITE_HF_INFERENCE_PROXY=false`.'

const HF_CREDITS_HINT_RU = `

(Квота Hugging Face) Бесплатные кредиты Inference Providers закончились (HTTP 402). Варианты: пополнить кредиты или оформить PRO на https://huggingface.co/pricing — либо в .env задать другой провайдер и ключ (например Replicate/Fal: в настройках HF → Inference Providers подключить внешний ключ к провайдеру).`

function isOutOfCredits(
  err: InferenceClientProviderApiError | InferenceClientHubApiError,
): boolean {
  if (err.httpResponse.status === 402) return true
  const b = err.httpResponse.body
  const s = typeof b === 'string' ? b : JSON.stringify(b)
  return /deplet|credit|402|included usage/i.test(s)
}

function formatHttpInferenceError(
  err: InferenceClientProviderApiError | InferenceClientHubApiError,
): string {
  const base = `${err.message} (${err.httpResponse.status}) ${stringifyBody(err.httpResponse.body)}`
  if (isOutOfCredits(err)) {
    return base + HF_CREDITS_HINT_RU
  }
  return base
}

export function formatInferenceError(err: unknown): string {
  if (err instanceof InferenceClientProviderApiError) {
    return formatHttpInferenceError(err)
  }
  if (err instanceof InferenceClientHubApiError) {
    return formatHttpInferenceError(err)
  }
  if (err instanceof Error) {
    const m = err.message
    if (m === 'Failed to fetch' || m.includes('NetworkError')) {
      return `${m}.${FETCH_HINT}`
    }
    if (/deplet.*credit|402.*credit/i.test(m)) {
      return m + HF_CREDITS_HINT_RU
    }
    return m
  }
  return String(err)
}
