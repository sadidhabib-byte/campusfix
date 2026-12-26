import { useState } from 'react'
import { hasCamera, preparePhoto } from '../lib/photos.js'
import { useT } from '../i18n/index.jsx'

const buttonClass =
  'flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50'

// "Take photo" opens the camera on phones (and in the Android app); "Choose photo" opens the gallery or files.
// Calls onAdd with JPEG data URLs, already shrunk for upload, or onError with a message.
// proof: the department's photo of the fix, instead of a photo of the problem
export default function PhotoPicker({ count = 0, max = 3, onAdd, onError, proof = false }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const full = count >= max

  const pick = async (e) => {
    const files = [...e.target.files]
    e.target.value = '' // lets the same photo be chosen again after removing it
    if (!files.length) return
    if (count + files.length > max) return onError(new Error(t(max > 1 ? 'You can attach up to {n} photos.' : 'You can attach one photo.', { n: max })))
    setBusy(true)
    try {
      onAdd(await Promise.all(files.map(preparePhoto)))
      onError(null)
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const takeLabel = proof ? t('Take proof photo') : t('Take photo')
  const chooseLabel = hasCamera()
    ? (proof ? t('Choose proof photo') : t('Choose photo'))
    : (proof ? t('Add proof photo') : t('Add photo'))

  if (busy) return <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-center text-sm text-slate-500">{t('Preparing photo…')}</p>
  if (full) return null
  return (
    <div className="flex gap-2">
      {hasCamera() && (
        <label className={buttonClass}>
          <span aria-hidden>📷</span> {takeLabel}
          <input type="file" accept="image/*" capture="environment" onChange={pick} className="sr-only" />
        </label>
      )}
      <label className={buttonClass}>
        <span aria-hidden>🖼️</span> {chooseLabel}
        <input type="file" accept="image/*" multiple={max - count > 1} onChange={pick} className="sr-only" />
      </label>
    </div>
  )
}
