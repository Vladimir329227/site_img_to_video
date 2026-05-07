import { InferenceClient, type InferenceProviderOrPolicy } from '@huggingface/inference'
import type { ImageToVideoParameters } from '@huggingface/tasks'
import { createInferenceFetch } from './inferenceFetch'

const inferenceFetch = createInferenceFetch()

/** Fal.ai и часть провайдеров требуют непустой prompt. */
export const DEFAULT_I2V_PROMPT =
  'Natural subtle motion, cinematic lighting, high quality'

export interface GenerateVideoParams {
  token: string
  model: string
  provider: InferenceProviderOrPolicy | undefined
  image: Blob
  prompt?: string
  numFrames: number
  numInferenceSteps?: number
  guidanceScale?: number
  signal?: AbortSignal
}

export function generateVideoFromImage({
  token,
  model,
  provider,
  image,
  prompt,
  numFrames,
  numInferenceSteps,
  guidanceScale,
  signal,
}: GenerateVideoParams): Promise<Blob> {
  const client = new InferenceClient(token)

  const parameters: ImageToVideoParameters = {
    num_frames: numFrames,
    prompt: prompt?.trim() || DEFAULT_I2V_PROMPT,
  }
  if (numInferenceSteps !== undefined) {
    parameters.num_inference_steps = numInferenceSteps
  }
  if (guidanceScale !== undefined) {
    parameters.guidance_scale = guidanceScale
  }

  return client.imageToVideo(
    {
      model,
      ...(provider ? { provider } : {}),
      inputs: image,
      parameters,
    },
    { signal, fetch: inferenceFetch },
  )
}
