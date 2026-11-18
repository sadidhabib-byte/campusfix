# Exports every slide of a deck to PNG with PowerPoint, for visual checks.
# Usage: powershell -ExecutionPolicy Bypass -File tools\deck\render.ps1 <deck.pptx> <out-folder>
param($in, $outdir)
$pp = New-Object -ComObject PowerPoint.Application
$pres = $pp.Presentations.Open((Resolve-Path $in).Path, $true, $false, $false)
New-Item -ItemType Directory -Force $outdir | Out-Null
$outdir = (Resolve-Path $outdir).Path
foreach ($i in 1..$pres.Slides.Count) { $pres.Slides.Item($i).Export("$outdir\slide$i.png", "PNG", 1600, 900) }
$pres.Close(); $pp.Quit()
