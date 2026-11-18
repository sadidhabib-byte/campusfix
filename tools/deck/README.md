# Slide deck builder

Builds `docs/CampusFix_Project_Update_1_v2.pptx` from `data.py` on the proposal deck's theme (`template.pptx`).

```bash
pip install python-pptx lxml
python tools/deck/build_deck.py docs/CampusFix_Project_Update_1_v2.pptx
python tools/deck/gen_docs.py          # docs/Product_Backlog.md and docs/UX.md from the same data
powershell -ExecutionPolicy Bypass -File tools/deck/render.ps1 docs/CampusFix_Project_Update_1_v2.pptx out   # PNG per slide
```

`assets/` holds the draft-website screenshots; refresh them with `npm run e2e:demo -- <folder>` in `frontend/`.
