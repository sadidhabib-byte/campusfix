# Show CampusFix on an iPhone (server on the laptop)

The laptop runs the database, the API and the website on port 4000. The iPhone opens the website over the
same Wi-Fi, so everything it does is saved on the laptop.

## One-time: allow port 4000 through Windows Firewall

1. Click Start, type **PowerShell**, right-click **Windows PowerShell** → **Run as administrator** → **Yes**.
2. Paste this and press Enter:

   ```powershell
   New-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)' -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow -Profile Private,Public
   ```

3. Close the window.

To remove it after the demo: `Remove-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)'` (also as administrator).

## Every demo

1. Connect the laptop and the iPhone to the **same Wi-Fi**.
2. On the laptop, in the `campusfix` folder: `powershell -ExecutionPolicy Bypass -File .\demo-phone.ps1`
3. It prints an address like `http://192.168.68.104:4000`. Type it into **Safari** on the iPhone.
4. Log in with a demo account (shown on the login page); every password is `campusfix123`.
5. Press **Reset demo** in the yellow bar for fresh sample issues.

Tip: open the same address on the laptop too. Report from the iPhone as a student, then log in on the laptop as
`teacher-7-b`, and the report is already in the teacher's queue: that shows the server is shared.

## If the iPhone can't open the page

- **Laptop address changed:** Wi-Fi gives new addresses sometimes. Use the one the script prints today.
- **Firewall rule missing:** do the one-time step above.
- **University Wi-Fi:** many campus networks block devices from reaching each other. Use a phone hotspot or the
  laptop's Mobile Hotspot (Settings → Network → Mobile hotspot) and connect both devices to it.
- **Check from the laptop:** `http://<the address>:4000/api/health` should show `"status":"ok"`.
