/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HF_TOKEN?: string
  readonly VITE_HF_I2V_MODEL?: string
  readonly VITE_HF_PROVIDER?: string
  readonly VITE_HF_TARGET_SECONDS?: string
  readonly VITE_HF_ASSUMED_FPS?: string
  readonly VITE_HF_NUM_FRAMES?: string
  readonly VITE_HF_MAX_FRAMES?: string
  /** false = не подменять URL на прокси Vite; true = всегда прокси; без значения = прокси только в DEV */
  readonly VITE_HF_INFERENCE_PROXY?: string
  readonly VITE_HF_NUM_INFERENCE_STEPS?: string
  readonly VITE_HF_GUIDANCE_SCALE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
