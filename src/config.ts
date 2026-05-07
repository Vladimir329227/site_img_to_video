import {
  PROVIDERS_OR_POLICIES,
  type InferenceProviderOrPolicy,
} from '@huggingface/inference'

const DEFAULT_I2V_MODEL = 'Wan-AI/Wan2.1-I2V-14B-720P'

function parseOptionalNumber(raw: string | undefined): number | undefined {
  if (raw === undefined || raw === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function parseProvider(
  raw: string | undefined,
): InferenceProviderOrPolicy | undefined {
  const s = raw?.trim()
  if (!s) return undefined
  const list = PROVIDERS_OR_POLICIES as readonly string[]
  if (list.includes(s)) return s as InferenceProviderOrPolicy
  return undefined
}

/**
 * num_frames vs длительность: у каждой модели свой FPS выхода.
 * VITE_HF_ASSUMED_FPS — ориентир для расчёта кадров под ~VITE_HF_TARGET_SECONDS секунд;
 * после первых запросов сверьте с карточкой модели и при необходимости задайте VITE_HF_NUM_FRAMES явно.
 */
export function loadHfConfig():
  | {
      ok: true
      token: string
      model: string
      provider: InferenceProviderOrPolicy | undefined
      numFrames: number
      maxFrames: number
      targetSeconds: number
      assumedFps: number
      numInferenceSteps: number | undefined
      guidanceScale: number | undefined
    }
  | { ok: false; message: string } {
  const token = import.meta.env.VITE_HF_TOKEN?.trim()
  if (!token) {
    return {
      ok: false,
      message:
        'В .env.local задайте VITE_HF_TOKEN (токен с huggingface.co/settings/tokens).',
    }
  }

  const modelRaw = import.meta.env.VITE_HF_I2V_MODEL?.trim()
  const model = modelRaw && modelRaw.length > 0 ? modelRaw : DEFAULT_I2V_MODEL

  const provider = parseProvider(import.meta.env.VITE_HF_PROVIDER)

  const targetSeconds =
    parseOptionalNumber(import.meta.env.VITE_HF_TARGET_SECONDS) ?? 5
  const assumedFps =
    parseOptionalNumber(import.meta.env.VITE_HF_ASSUMED_FPS) ?? 24

  const explicitFrames = parseOptionalNumber(import.meta.env.VITE_HF_NUM_FRAMES)
  /** Fal.ai image-to-video ожидает num_frames ≤ 100; другие провайдеры — см. доку. */
  const maxFrames =
    parseOptionalNumber(import.meta.env.VITE_HF_MAX_FRAMES) ?? 100

  const rawFrames =
    explicitFrames !== undefined && explicitFrames >= 1
      ? Math.round(explicitFrames)
      : Math.max(16, Math.round(targetSeconds * assumedFps))

  const numFrames = Math.max(1, Math.min(rawFrames, maxFrames))

  const numInferenceSteps = parseOptionalNumber(
    import.meta.env.VITE_HF_NUM_INFERENCE_STEPS,
  )
  const guidanceScale = parseOptionalNumber(
    import.meta.env.VITE_HF_GUIDANCE_SCALE,
  )

  return {
    ok: true,
    token,
    model,
    provider,
    numFrames,
    maxFrames,
    targetSeconds,
    assumedFps,
    numInferenceSteps,
    guidanceScale,
  }
}
