# CampusFix

AI-assisted issue reporting and resolution, piloted at **Al Sharif International School, Mirpur 10**.
A student or teacher reports an issue. It goes through the **Class Teacher (L1)** and the **Section
Coordinator (L2)** to the **department that solves it (L3)**. If any level misses its deadline (Urgent 2 h,
Normal 24 h, Low 72 h), the issue moves up automatically, and finally to the **Principal**.

CSE327 Software Engineering · Syed Ashfaq Shafin (frontend) · Sadid Mehal Habib (backend/DB) · Tawsif Ahmed (AI/integration) · Kanon Hossain (QA)

## Pilot demo

Since Sprint 2 the website runs on the real API and database (see [Run it locally](#run-it-locally)). With
`DEMO_MODE=1` in `backend/.env`, the yellow bar on every page has **+1 h / +24 h**, which move every open
deadline back so an escalation can be shown live, and **Reset demo**, which restores the 5 sample issues.

Demo script: log in as `s-7-b-1` and report "Ceiling fan in Class 7-B is sparking" → `teacher-7-b` forwards it →
`coord-middle` assigns Maintenance → `staff-maint` presses +1 h twice → `principal` reassigns it →
`staff-maint` starts work and resolves it → `s-7-b-1` sees the full timeline.

`npm run e2e:demo` in `frontend/` clicks through that story in Edge (add `--mobile` for phone size).

| Folder | What | Stack | Port |
| --- | --- | --- | --- |
| [frontend/](frontend/) | Web app for every role | React 19, Vite, Tailwind 4, React Router 7 | 5173 |
| [backend/](backend/) | REST API, routing and escalation | Node 22+, Express 5, Prisma 6, PostgreSQL 17 | 4000 |
| [ai-service/](ai-service/) | Category, priority, duplicates, moderation | Python 3.12, FastAPI, sentence-transformers | 8000 |
| [docs/](docs/) | [SRS](docs/SRS.md), [ERD](docs/ERD.md), [API contract](docs/openapi.yaml), slides | | |

## Quick start on Windows

Install [Node.js](https://nodejs.org) LTS, then double-click **`Start CampusFix.bat`**. It sets everything up on the
first run, including its own PostgreSQL (no install or admin rights), and opens <http://localhost:4000>.
`setup-ai.ps1` adds the AI model. For a school PC, `Install auto-start.bat` starts it at every log-in, and it backs
itself up daily (`backups/`, restore with `restore-campusfix.ps1`). Full guide: [docs/SETUP_WINDOWS.md](docs/SETUP_WINDOWS.md).

## Run it locally

Prerequisites: Node 20+, Python 3.12, and PostgreSQL 17 running on port 5432.

```bash
# 1. Database + API
createdb -U postgres campusfix
cd backend
cp .env.example .env            # change the password in DATABASE_URL if yours differs
npm install
npx prisma migrate dev          # creates the tables and runs the seed
npm run dev                     # http://localhost:4000/api/health and /api/health/db

# 2. AI service (new terminal)
cd ai-service
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-ml.txt    # first run also downloads the model (about 90 MB)
uvicorn app.main:app --reload --port 8000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

The seed creates demo accounts for the school structure. Every one uses the password `campusfix123`:

| Login ID | Role |
| --- | --- |
| `s-7-b-1`, `s-7-b-2` … | Students (two per class: 5-A, 6-A, 7-B, 8-A, 9-A, 10-A) |
| `teacher-7-b` … | Class Teacher (L1) of that class |
| `coord-primary`, `coord-middle`, `coord-senior` | Section Coordinators (L2) |
| `head-maint`, `staff-maint`, `head-it`, `staff-it`, `head-admin`, `staff-admin` | Departments (L3) |
| `principal`, `admin` | Oversight and administration |

## Tests

```bash
cd backend && npm test                             # needs the seeded database
cd frontend && npm run lint && npm run build
cd frontend && npm run e2e:demo                    # needs the API and npm run dev running
cd ai-service && python -m pytest -q
cd ai-service && python scripts/baseline_eval.py   # dataset baseline, needs requirements-ml.txt
```

GitHub Actions runs all three on every push and pull request ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Working agreement

- Branch from `main` as `feature/<short-name>`, open a PR, and get one review before merging.
- Done = merged, CI green, demoable, docs updated.
- Backlog and sprint plan: [docs/Product_Backlog_v2.md](docs/Product_Backlog_v2.md) and `docs/CampusFix_Project_Update_2.pptx`.
