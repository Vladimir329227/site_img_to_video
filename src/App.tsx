import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { loadHfConfig } from './config'
import { formatInferenceError } from './formatInferenceError'
import { generateVideoFromImage } from './generateVideo'
import './App.css'

const MAX_BYTES = 12 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp'
const ACCEPT_SET = new Set(['image/jpeg', 'image/png', 'image/webp'])

function validateImageFile(file: File): string | null {
  if (!ACCEPT_SET.has(file.type)) {
    return 'Нужен JPEG, PNG или WebP.'
  }
  if (file.size > MAX_BYTES) {
    return `Файл больше ${Math.round(MAX_BYTES / (1024 * 1024))} МБ.`
  }
  return null
}

export default function App() {
  const cfg = loadHfConfig()
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'done'>(
    'idle',
  )
  const [errorText, setErrorText] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    if (!videoUrl) return
    return () => URL.revokeObjectURL(videoUrl)
  }, [videoUrl])

  const applyFile = useCallback((next: File | null) => {
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setVideoBlob(null)
    setStatus('idle')
    setErrorText('')

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })

    if (!next) {
      setFile(null)
      return
    }
    const err = validateImageFile(next)
    if (err) {
      setFile(null)
      setErrorText(err)
      setStatus('error')
      return
    }
    setFile(next)
    setPreviewUrl(URL.createObjectURL(next))
  }, [])

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    applyFile(f ?? null)
    e.target.value = ''
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) applyFile(f)
  }

  const onGenerate = async () => {
    if (!cfg.ok) {
      setErrorText(cfg.message)
      setStatus('error')
      return
    }
    if (!file) {
      setErrorText('Сначала выберите изображение.')
      setStatus('error')
      return
    }

    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac

    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setVideoBlob(null)
    setStatus('loading')
    setErrorText('')

    try {
      const blob = await generateVideoFromImage({
        token: cfg.token,
        model: cfg.model,
        provider: cfg.provider,
        image: file,
        prompt: prompt || undefined,
        numFrames: cfg.numFrames,
        numInferenceSteps: cfg.numInferenceSteps,
        guidanceScale: cfg.guidanceScale,
        signal: ac.signal,
      })
      if (ac.signal.aborted) return
      setVideoBlob(blob)
      setVideoUrl(URL.createObjectURL(blob))
      setStatus('done')
    } catch (e) {
      if (ac.signal.aborted) return
      setErrorText(formatInferenceError(e))
      setStatus('error')
    } finally {
      if (abortRef.current === ac) abortRef.current = null
    }
  }

  const onDownload = () => {
    if (!videoBlob) return
    const a = document.createElement('a')
    const ext = videoBlob.type.includes('webm') ? 'webm' : 'mp4'
    a.href = URL.createObjectURL(videoBlob)
    a.download = `out.${ext}`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Картинка → видео</h1>
        <p className="app__subtitle">
          Бета: Hugging Face Inference (image-to-video). Первый кадр задаётся
          загруженным изображением (кондиционирование модели).
        </p>
      </header>

      {!cfg.ok ? (
        <p className="app__banner app__banner--error" role="alert">
          {cfg.message}
        </p>
      ) : (
        <p className="app__meta" aria-live="polite">
          Модель: <code>{cfg.model}</code>
          {cfg.provider ? (
            <>
              {' '}
              · провайдер: <code>{cfg.provider}</code>
            </>
          ) : null}
          {' '}
          · кадров: <code>{cfg.numFrames}</code> (макс.{' '}
          <code>{cfg.maxFrames}</code> · ориентир ~{cfg.targetSeconds} с при FPS ≈{' '}
          {cfg.assumedFps})
        </p>
      )}

      <section
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <input
          id="file"
          className="drop__input"
          type="file"
          accept={ACCEPT}
          onChange={onPick}
        />
        <label htmlFor="file" className="drop__label">
          Перетащите файл сюда или нажмите, чтобы выбрать (JPEG / PNG / WebP,
          до {MAX_BYTES / (1024 * 1024)} МБ)
        </label>
      </section>

      {previewUrl && file ? (
        <figure className="preview">
          <figcaption>Превью</figcaption>
          <img src={previewUrl} alt="Выбранное изображение" />
        </figure>
      ) : null}

      <div className="field">
        <label htmlFor="prompt">Промпт (необязательно)</label>
        <textarea
          id="prompt"
          className="field__textarea"
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Пусто — подставится нейтральный промпт (нужен Fal.ai и др.)"
          maxLength={500}
        />
      </div>

      <div className="actions">
        <button
          type="button"
          className="btn btn--primary"
          disabled={!cfg.ok || !file || status === 'loading'}
          onClick={onGenerate}
        >
          {status === 'loading' ? 'Генерация…' : 'Сгенерировать видео'}
        </button>
        {status === 'loading' ? (
          <p className="app__hint">Запрос к API может занять несколько минут.</p>
        ) : null}
      </div>

      {status === 'error' && errorText ? (
        <p className="app__banner app__banner--error" role="alert">
          {errorText}
        </p>
      ) : null}

      {status === 'done' && videoUrl ? (
        <section className="result">
          <h2>Результат</h2>
          <video className="result__video" src={videoUrl} controls playsInline />
          <button type="button" className="btn" onClick={onDownload}>
            Скачать видео
          </button>
        </section>
      ) : null}
    </div>
  )
}
