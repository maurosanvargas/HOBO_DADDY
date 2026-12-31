$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$distDir = Join-Path $root "dist"
if (-not (Test-Path $distDir)) {
  New-Item -ItemType Directory -Path $distDir | Out-Null
}

$html = Get-Content (Join-Path $root "index.html") -Raw -Encoding UTF8
$css = Get-Content (Join-Path $root "styles.css") -Raw -Encoding UTF8

# Inline CSS
$html = $html -replace '<link rel="stylesheet" href="styles\.css"\s*/?>', ("<style>`n" + $css + "`n</style>")

# Inline scripts in exact order
$scripts = @(
  "src/constants.js",
  "src/audio.js",
  "src/combos.js",
  "src/world.js",
  "src/hero_frames.js",
  "src/sprites.js",
  "src/entities.js",
  "src/engine.js"
)

foreach ($s in $scripts) {
  $js = Get-Content (Join-Path $root $s) -Raw -Encoding UTF8
  $pattern = '<script src="' + [regex]::Escape($s) + '"></script>'
  $replacement = "<script>`n" + $js + "`n</script>"
  $html = [regex]::Replace($html, $pattern, { param($m) $replacement })
}

$outFile = Join-Path $distDir "BIG-DADDY-LA-PELEA-POR-FELICIA.html"
[System.IO.File]::WriteAllText($outFile, $html, (New-Object System.Text.UTF8Encoding($false)))
$sizeKb = [math]::Round((Get-Item $outFile).Length / 1024, 1)
Write-Host "OK: Generado $outFile ($sizeKb KB)"
