import { PageTitle } from '../components/ui.jsx'

// Admin tools are PB-12 (Should, Sprint 4). Until then the school structure comes from the seed data.
export default function Admin() {
  return (
    <>
      <PageTitle title="Administration" sub="Users, school structure and deadlines arrive in Sprint 4 (Should)." />
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
        The pilot currently runs on the seeded school structure: 3 sections, 6 classrooms, 3 departments and deadlines of
        2 h (Urgent), 24 h (Normal) and 72 h (Low) per level.
      </div>
    </>
  )
}
