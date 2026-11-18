import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useDemo } from '../mock/store.jsx'
import { CATEGORIES, LOCATIONS } from '../mock/data.js'
import { similar, suggest } from '../mock/ai.js'
import { Button, PageTitle, PriorityBadge, fieldClass } from '../components/ui.jsx'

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
  const { issues, act } = useDemo()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', location: `Class ${user.classroom}` })
  const [override, setOverride] = useState({}) // category/priority the reporter chose instead of the AI
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState(null)

  const text = `${form.title} ${form.description}`
  const ai = suggest(text)
  const category = override.category || ai?.category || 'Other'
  const priority = override.priority || ai?.priority || 'NORMAL'
  const matches = similar(text, form.location, issues)
  const canSubmit = form.title.trim() && form.description.trim()

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const addPhotos = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const bad = files.find((f) => !['image/jpeg', 'image/png'].includes(f.type) || f.size > MAX_BYTES)
    if (bad) return setPhotoError('Photos must be JPG or PNG, up to 5 MB each.')
    if (photos.length + files.length > MAX_PHOTOS) return setPhotoError('You can attach up to 3 photos.')
    setPhotoError(null)
    setPhotos([...photos, ...(await Promise.all(files.map(readPhoto)))])
  }

  const submit = (e) => {
    e.preventDefault()
    act('CREATE', user, { ...form, title: form.title.trim(), description: form.description.trim(), category, priority, photos })
    navigate('/my-issues')
  }

  const support = (code) => {
    const issue = issues.find((i) => i.code === code)
    if (!issue.upvoters.includes(user.loginId)) act('UPVOTE', user, { code })
    navigate(`/issues/${code}`)
  }

  return (
    <>
      <PageTitle
        title="Report an issue"
        sub={user.role === 'TEACHER' ? 'You are a teacher, so your report skips L1 and goes straight to the Section Coordinator.' : 'Your Class Teacher will verify it first.'}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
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
              <select id="location" value={form.location} onChange={set('location')} className={`mt-1 ${fieldClass}`}>
                {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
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
          {photoError && <p className="text-sm text-red-600">{photoError}</p>}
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
              AI suggestion {ai ? `· ${Math.round(ai.confidence * 100)}% confident` : '· type a title and description'}
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium" htmlFor="category">Category</label>
                <select id="category" value={category} onChange={(e) => setOverride({ ...override, category: e.target.value })} className={`mt-1 ${fieldClass}`}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="priority">Priority</label>
                <select id="priority" value={priority} onChange={(e) => setOverride({ ...override, priority: e.target.value })} className={`mt-1 ${fieldClass}`}>
                  <option value="URGENT">Urgent: safety risk (2 h per level)</option>
                  <option value="NORMAL">Normal (24 h per level)</option>
                  <option value="LOW">Low (72 h per level)</option>
                </select>
              </div>
            </div>
          </div>

          <Button disabled={!canSubmit} className="w-full py-2.5">Submit report</Button>
        </form>

        <aside className="space-y-3">
          <div className={`rounded-2xl border p-4 ${matches.length ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
            <h2 className="font-semibold">Similar open issues here</h2>
            {matches.length === 0 && <p className="mt-1 text-sm text-slate-500">None found at {form.location} yet. The AI checks as you type.</p>}
            <ul className="mt-2 space-y-2">
              {matches.map(({ issue, score }) => (
                <li key={issue.code} className="rounded-lg bg-white p-3 text-sm ring-1 ring-amber-200">
                  <p className="font-medium">{issue.code} {issue.title}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    {Math.round(score * 100)}% match <PriorityBadge priority={issue.priority} /> {issue.upvoters.length} supporters
                  </p>
                  <Button type="button" onClick={() => support(issue.code)} className="mt-2 w-full">Support this instead</Button>
                </li>
              ))}
            </ul>
            {matches.length > 0 && <p className="mt-2 text-xs text-amber-800">Not the same problem? Submit anyway.</p>}
          </div>
        </aside>
      </div>
    </>
  )
}
