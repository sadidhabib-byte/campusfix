// Page frame used until each screen is built in its sprint
export default function Placeholder({ title, sprint, children }) {
  return (
    <section>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">Built in Sprint {sprint}</p>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">{children}</div>
    </section>
  )
}
