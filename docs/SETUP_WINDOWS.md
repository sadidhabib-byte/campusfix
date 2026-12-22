# Set up CampusFix on a Windows PC

For a school or presentation PC. No database install and no administrator rights are needed: CampusFix brings its
own PostgreSQL 17, which runs from the project folder and starts and stops with the app.

| Part | Needed? | Download size |
| --- | --- | --- |
| Node.js LTS (20 or newer) | Yes | ~30 MB, plus ~250 MB of packages on the first start |
| Python 3.12 | Only for the AI model | ~1 GB on setup |
| Internet | Only for the first setup | |

## 1. Install Node.js

Download the **LTS** installer from <https://nodejs.org> and run it with the default options.

No admin rights? Download the **Windows Binary (.zip)** instead, unzip it to `C:\Users\<you>\nodejs`, and add that
folder to *Edit environment variables for your account → Path*.

## 2. Get CampusFix

Either:

- **Download:** open <https://github.com/sadidhabib-byte/campusfix/tree/feature/fill-blank-fields>, click
  **Code → Download ZIP**, and unzip it, for example to `C:\CampusFix`. (After the branch is merged, use `main`.)
- **Git:** `git clone -b feature/fill-blank-fields https://github.com/sadidhabib-byte/campusfix C:\CampusFix`

Avoid OneDrive-synced folders such as Desktop or Documents: the database files should not be synced while running.

## 3. Start it

Double-click **`Start CampusFix.bat`** in the CampusFix folder.

The first start installs packages, creates the database and adds the demo school (a few minutes, needs internet).
Every later start takes a few seconds and works offline. The browser opens at <http://localhost:4000>.

- Keep the black window open while CampusFix is in use.
- To stop: press **Ctrl+C** in that window, or close it and double-click **`Stop CampusFix.bat`**.
- If Windows Firewall asks about Node.js, allow **Private networks** (needed only for phones; see below).

## 4. Optional: the AI model

Without it, CampusFix works fully, and category and priority suggestions use keyword rules. With it, suggestions
and duplicate detection use the real model.

1. Install **Python 3.12** from <https://www.python.org/downloads/>. Tick **Add python.exe to PATH**.
2. In the CampusFix folder, right-click **`setup-ai.ps1` → Run with PowerShell**, or run
   `powershell -ExecutionPolicy Bypass -File .\setup-ai.ps1`.
   It downloads about 1 GB, including the model, so do it the day before, with good internet.
3. Start CampusFix as usual; it starts the AI service by itself. The model takes about 20 s to load.

Short on time or bandwidth? `setup-ai.ps1 -Light` installs only the spam and abuse check (small, no model).

## 5. Phones

Phones on the same Wi-Fi open the **"on this Wi-Fi"** address that the window prints, for example
`http://192.168.0.117:4000`, or use the Android app. If the phone cannot connect, see [PHONE_DEMO.md](PHONE_DEMO.md)
for the firewall rule.

## Accounts

Every demo account uses the password `campusfix123`. The login page lists them. The main ones:

| Login | Role |
| --- | --- |
| `s-7-b-1` | Student, Class 7-B |
| `teacher-7-b` | Class Teacher of 7-B (L1) |
| `coord-middle` | Middle Section Coordinator (L2) |
| `staff-maint` | Maintenance department (L3) |
| `principal` | Principal |
| `admin` | Admin: users, deadlines, moderation |

## Before real use (not just a demo)

- **Turn off demo mode:** in `backend\.env` set `DEMO_MODE=0`. This removes the yellow bar (+1 h / +24 h / Reset demo).
- **Change passwords:** log in as `admin`, then use **Admin → Users → Reset password**, starting with `admin` itself.
- **Real people:** add real staff and students in **Admin → Add user**, then deactivate the demo accounts.
- **Backups:** everything is stored in `tools\local-db\data`. Stop CampusFix and copy that folder to back it up.
- `backend\.env` holds the login secret, created at random on the first start. Keep it private.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Node.js is not installed" | Install Node.js (step 1), then close and reopen the window. |
| "The database did not start … port 5432" | Another PostgreSQL is installed on this PC. Stop its service, or set `PGPORT=5433` in the environment and change `5432` to `5433` in `backend\.env`. |
| "CampusFix is already running" | It is open in another window. Use that one, or run `Stop CampusFix.bat` first. |
| Changed demo data you want back | Click **Reset demo** in the yellow bar. |
| Start the database from scratch | Stop CampusFix, delete `tools\local-db\data`, start again. **This deletes all issues.** |
