# Show CampusFix on a phone (server on the laptop)

The laptop runs the database, the API, the AI service and the website on port 4000. A phone on the same Wi-Fi
uses it through the **Android app** (`CampusFix.apk`) or any **browser** (iPhone Safari, Chrome), so everything
it does is saved on the laptop.

## Android app

1. Build it (once, or after changes): `powershell -ExecutionPolicy Bypass -File .\tools\android\build-apk.ps1`.
   It writes `CampusFix.apk` in the repo folder.
2. Send `CampusFix.apk` to the phone (WhatsApp, Google Drive or a USB cable) and tap it. Android asks once to
   allow installing from that app: allow it, then **Install**. If Play Protect warns about an unknown app, choose
   **Install anyway** (it is our own debug build, not from the Play Store).
3. Open **CampusFix**. The first time it asks for the **server address**: type the address the laptop printed,
   e.g. `192.168.68.111:4000`. It is remembered; tap **Change** under the Sign in button when the network changes.

## Photos from the phone

On a phone, the report form has **📷 Take photo** (opens the camera) and **🖼️ Choose photo** (gallery). The
department's **Mark resolved** form has the same buttons for a proof photo. The first time, the Android app asks
for camera permission: allow it. Photos are shrunk on the phone to about 300 KB before upload, and appear at once
on the laptop (tap or click a photo to see it full size). A page refreshes by itself when a new notification arrives.

## One-time: allow port 4000 through Windows Firewall

1. Click Start, type **PowerShell**, right-click **Windows PowerShell** → **Run as administrator** → **Yes**.
2. Paste this and press Enter:

   ```powershell
   New-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)' -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow -Profile Private,Public
   ```

3. Close the window.

To remove it after the demo: `Remove-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)'` (also as administrator).

## Every demo

1. Connect the laptop and the phone to the **same Wi-Fi**.
2. On the laptop, in the `campusfix` folder: `powershell -ExecutionPolicy Bypass -File .\demo-phone.ps1`
3. It prints an address like `http://192.168.68.104:4000`. Type it into the browser, or (without `http://`) into the Android app.
4. Log in with a demo account (shown on the login page); every password is `campusfix123`.
5. Press **Reset demo** in the yellow bar for fresh sample issues.

Tip: open the same address on the laptop too. Report from the phone as a student, then log in on the laptop as
`teacher-7-b`, and the report is already in the teacher's queue: that shows the server is shared.

## If the phone can't connect

- **Laptop address changed:** Wi-Fi gives new addresses sometimes. Use the one the script prints today.
- **Firewall rule missing:** do the one-time step above.
- **University Wi-Fi:** many campus networks block devices from reaching each other. Use a phone hotspot or the
  laptop's Mobile Hotspot (Settings → Network → Mobile hotspot) and connect both devices to it.
- **Check from the laptop:** `http://<the address>:4000/api/health` should show `"status":"ok"`.

## English and Bangla

Tap **বাংলা** in the header (or on the login page) to switch the whole app to Bangla; tap **English** to switch back.
Each phone and browser remembers its own choice, and a phone set to Bangla starts in Bangla. Reports can be typed in
either language. The AI model reads English only, so for a Bangla report the category comes from Bangla keywords
and duplicates are found by shared words; the form says so.

