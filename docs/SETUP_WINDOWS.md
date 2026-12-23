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

## Set up the school PC (real use)

CampusFix needs no server and no paid hosting: one ordinary Windows PC in the school runs it, and phones and other
PCs on the school Wi-Fi use it through that PC. Any Windows 10 or 11 PC with 4 GB of RAM works (8 GB with the AI
model); the office PC that is on all day is ideal. It costs nothing beyond that PC's electricity.

Do steps 1–5 above first, then:

1. **Turn off demo mode.** Open `backend\.env` in Notepad and change `DEMO_MODE=1` to `DEMO_MODE=0`. This removes the
   yellow bar, whose **Reset demo** button would otherwise erase real reports. If the file has `SHOW_LOGINS=1`, change it
   to `SHOW_LOGINS=0` too: it lists every account on the login page, for testing only.
2. **Replace the demo accounts.** Start CampusFix, log in as `admin` (password `campusfix123`) and:
   - **Admin → Users → Reset password** for `admin` first. Everyone can read the demo password on the login page and
     in this file.
   - **Admin → Add user** for the real teachers, coordinators, department staff, Principal and students.
   - **Deactivate** every demo account you do not reuse.
3. **Start it automatically.** Double-click **`Install auto-start.bat`**. From the next log-in, CampusFix starts by
   itself with no window, and nobody has to remember to open it. It warns you if demo mode is still on or the PC
   goes to sleep.
   - Open it on that PC: double-click `Start CampusFix.bat` (it sees CampusFix is running and opens the browser).
   - Stop it: `Stop CampusFix.bat`. Remove auto-start: run `install-autostart.ps1 -Remove`.
   - What it did: the `logs` folder (one file per day, the last 14 kept).
   - It starts when the Windows user **logs in**, so the PC must be switched on and logged in during school hours.
4. **Never sleep.** *Settings → System → Power → Screen and sleep*: set "When plugged in, put my device to sleep
   after" to **Never**. The screen may still turn off. A sleeping PC cannot answer phones.
5. **Allow phones through the firewall**, as in [PHONE_DEMO.md](PHONE_DEMO.md) (needs an admin once).
6. **Keep the PC's address fixed.** Phones and the Android app use the PC's address (for example
   `http://192.168.1.20:4000`). If the router gives the PC a new one, those links break. Ask whoever set up the
   router to **reserve an IP address** (a "DHCP reservation") for this PC; on most routers it takes a minute.
   Then make a QR code of the address and stick it up in the classrooms.
7. **Test from one phone** on the school Wi-Fi. If it cannot open the page although the PC can, the Wi-Fi blocks
   devices from reaching each other ("client" or "AP isolation"); it must be turned off for the network the phones use.

## Backups

CampusFix saves a backup of all its data **once a day by itself** while it runs, into the `backups` folder, and keeps
the last 30. Each backup is one small file (tens of KB to a few MB with photos).

- **Copy them off the PC.** A backup on the same disk does not survive a broken PC or a theft. The easiest free way:
  install Google Drive for desktop or OneDrive with the school's account, and point CampusFix at a folder in it by
  adding a line to `backend\.env`, for example `BACKUP_DIR=C:\Users\Office\Google Drive\CampusFix backups`.
  Use the full path. Otherwise, copy the `backups` folder to a USB stick once a week.
- **Backup now:** double-click `Backup CampusFix now.bat` (for example before changing anything big).
- **Restore:** run `powershell -ExecutionPolicy Bypass -File .\restore-campusfix.ps1`, pick a backup from the list
  and type `YES`. It stops CampusFix, saves today's data as one more backup (so the restore can be undone), puts the
  backup back, and tells you to start CampusFix again.
- **Moving to a new PC:** set up CampusFix there (steps 1–3), close it, copy a backup file over and restore it.
  Copy `backend\.env` too, or everyone has to log in again.
- Backups contain the school's real data, including students' names and reports. Keep them in the school's own
  accounts only. They are never added to git.
- `backend\.env` holds the login secret, created at random on the first start. Keep it private.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Node.js is not installed" | Install Node.js (step 1), then close and reopen the window. |
| "The database did not start … port 5432" | Another PostgreSQL is installed on this PC. Stop its service, or set `PGPORT=5433` in the environment and change `5432` to `5433` in `backend\.env`. |
| "CampusFix is already running" | It is open in another window. Use that one, or run `Stop CampusFix.bat` first. |
| Changed demo data you want back | Click **Reset demo** in the yellow bar. |
| Start the database from scratch | Stop CampusFix, delete `tools\local-db\data`, start again. **This deletes all issues** (restore a backup to get them back). |
| Auto-start did not start it | Read the newest file in `logs`. Check that the PC is logged in; start it by hand with `Start CampusFix.bat`. |
| Phones worked yesterday, not today | The PC's address changed: see step 6 of "Set up the school PC". |
| No new backups | Read `logs\server-errors.log`. Check that the `BACKUP_DIR` folder exists and the drive is connected. |
