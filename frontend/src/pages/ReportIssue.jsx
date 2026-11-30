import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { api, useLoad } from '../api.js'
import { suggest } from '../lib/aiStandin.js'
import { Button, ErrorNote, Loading, PageTitle, fieldClass } from '../components/ui.jsx'

const MAX_PHOTOS = 3
const MAX_BYTES = 5 * 1024 * 1024

const readPhoto = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })

export default function ReportIssue() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const meta = useLoad('/meta')
  const [form, setForm] = useState({ title: '', description: '', locationId: '' })
  const [override, setOverride] = useState({}) // category/priority the reporter chose instead of the suggestion
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (meta.loading) return <Loading />
  if (meta.error) return <ErrorNote error={meta.error} />
  const { locations, categories, deadlines } = meta.data

  const ownRoom = locations.find((l) => l.classroom === user.classroom)?.id ?? locations[0].id
  const locationId = form.locationId || ownRoom
  const hint = suggest(`${form.title} ${form.description}`)
  const categoryName = override.category || hint?.category || 'Other'
  const priority = override.priority || hint?.priority || 'NORMAL'
  const canSubmit = form.title.trim() && form.description.trim() && !busy

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const addPhotos = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const bad = files.find((f) => !['image/jpeg', 'image/png'].includes(f.type) || f.size > MAX_BYTES)
    if (bad) return setError(new Error('Photos must be JPG or PNG, up to 5 MB each.'))
    if (photos.length + files.length > MAX_PHOTOS) return setError(new Error('You can attach up to 3 photos.'))
    setError(null)
    setPhotos([...photos, ...(await Promise.all(files.map(readPhoto)))])
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const issue = await api('/issues', {
        method: 'POST',
        body: {
          title: form.title, description: form.description, locationId, priority, photos,
          categoryId: categories.find((c) => c.name === categoryName)?.id,
        },
      })
      navigate(`/issues/${issue.code}`)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle
        title="Report an issue"
        sub={user.role === 'TEACHER' ? 'You are a teacher, so your report skips L1 and goes straight to the Section Coordinator.' : 'Your Class Teacher will verify it first.'}
      />
      <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <label className="text-sm font-medium" htmlFor="title">Title *</label>
          <input id="title" value={form.title} onChange={set('title')} maxLength={120} className={`mt-1 ${fieldClass}`} placeholder="e.g. Ceiling fan in Class 7-B is sparking" />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="description">Description *</label>
          <textarea id="description" value={form.description} onChange={set('description')} rows={4} maxLength={2000} className={`mt-1 ${fieldClass}`} placeholder="What is wrong, and since when?" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium" htmlFor="location">Room or place</label>
            <select id="location" value={locationId} onChange={set('locationId')} className={`mt-1 ${fieldClass}`}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <span className="text-sm font-medium">Photos (up to 3)</span>
            <label className="mt-1 flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
              + Add photo
              <input type="file" accept="image/jpeg,image/png" multiple onChange={addPhotos} className="sr-only" disabled={photos.length >= MAX_PHOTOS} />
            </label>
          </div>
        </div>
        {photos.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photos.map((src, i) => (
              <div key={i} className="relative">
                <img src={src} alt={`Photo ${i + 1}`} className="h-20 w-20 rounded-lg object-cover" />
                <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label="Remove photo" className="absolute -right-1 -top-1 rounded-full bg-slate-800 px-1.5 text-xs text-white">×</button>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl bg-brand-tint/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">
            Suggestion · keyword stand-in until the AI service connects (Sprint 3)
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium" htmlFor="category">Category</label>
              <select id="category" value={categoryName} onChange={(e) => setOverride({ ...override, category: e.target.value })} className={`mt-1 ${fieldClass}`}>
                {categories.map((c) => <option key={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium" htmlFor="priority">Priority</label>
              <select id="priority" value={priority} onChange={(e) => setOverride({ ...override, priority: e.target.value })} className={`mt-1 ${fieldClass}`}>
                <option value="URGENT">Urgent: safety risk ({deadlines.URGENT} h per level)</option>
                <option value="NORMAL">Normal ({deadlines.NORMAL} h per level)</option>
                <option value="LOW">Low ({deadlines.LOW} h per level)</option>
              </select>
            </div>
          </div>
        </div>

        {error && <ErrorNote error={error} />}
        <Button disabled={!canSubmit} className="w-full py-2.5">{busy ? 'Submitting…' : 'Submit report'}</Button>
      </form>
    </>
  )
}
