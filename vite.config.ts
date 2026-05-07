import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const hfInferenceProxy = {
  '/__hf_proxy/hub': {
    target: 'https://huggingface.co',
    changeOrigin: true,
    secure: true,
    rewrite: (path: string) => path.replace(/^\/__hf_proxy\/hub/, ''),
  },
  '/__hf_proxy/router': {
    target: 'https://router.huggingface.co',
    changeOrigin: true,
    secure: true,
    rewrite: (path: string) => path.replace(/^\/__hf_proxy\/router/, ''),
  },
  '/__hf_proxy/fal': {
    target: 'https://fal.run',
    changeOrigin: true,
    secure: true,
    rewrite: (path: string) => path.replace(/^\/__hf_proxy\/fal/, ''),
  },
  '/__hf_proxy/fal-queue': {
    target: 'https://queue.fal.run',
    changeOrigin: true,
    secure: true,
    rewrite: (path: string) => path.replace(/^\/__hf_proxy\/fal-queue/, ''),
  },
} as const

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: hfInferenceProxy,
  },
  preview: {
    proxy: hfInferenceProxy,
  },
})
