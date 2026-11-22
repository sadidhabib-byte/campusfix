# Put the CampusFix mobile flow into Figma (5 minutes)

The file `CampusFix_Mobile_Flow.svg` is the whole board: 16 phone screens in 4 colour-coded flows, arrows with
what the user taps, and a "How the features connect" panel. Figma turns it into editable layers.

## 1. Import

1. Go to figma.com and log in.
2. Click **+ Create new** (top right) → **Design file**.
3. Open File Explorer at `D:\campusfix\docs\figma\` and **drag `CampusFix_Mobile_Flow.svg` onto the Figma canvas**.
4. Press **Shift + 1** to zoom so the whole board fits.
5. Double-click the file name at the top and rename it to **CampusFix – Mobile flow**.

Every text is editable: double-click any label to change it.

## 2. Optional: make it clickable (prototype)

Do this only if your faculty wants to tap through it like an app.

1. Select the imported board and press **Ctrl + Shift + G** (ungroup) once or twice, until each phone is its own group.
2. Click a phone screen, then press **Ctrl + Alt + G** to turn it into a frame. Repeat for each screen in row 1.
3. On the right panel, open the **Prototype** tab.
4. Hover over the first frame, drag its blue **+** circle onto the next frame. The defaults (On click → Navigate to) are fine.
5. Press **Present** (the ▶ button, top right) to click through.

## 3. Share with your faculty

1. Click **Share** (top right).
2. Under "Anyone with the link", choose **can view**.
3. Click **Copy link** and send it.

## Update it later

When the website changes, refresh the screens and rebuild the board:

```bash
cd frontend
npm run dev                                   # keep running
node e2e/mobile-shots.cjs ../tools/deck/assets/mobile
cd ..
python tools/figma/build_flow_svg.py           # writes docs/figma/CampusFix_Mobile_Flow.svg
```
