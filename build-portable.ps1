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

# Inline all scripts in exact order; for src/assets.js, embed PNGs as base64 data URIs so portable HTML works 100% offline!
$scripts = @(
  "src/constants.js",
  "src/settings.js",
  "src/achievements.js",
  "assets/music/tracks.js",
  "src/audio.js",
  "src/combos.js",
  "src/levels.js",
  "src/textures.js",
  "src/particles.js",
  "src/vfx.js",
  "src/lighting.js",
  "src/assets.js",
  "src/world.js",
  "src/sprites.js",
  "src/entities.js",
  "src/cutscenes.js",
  "src/tutorial.js",
  "src/engine.js"
)

foreach ($s in $scripts) {
  $js = Get-Content (Join-Path $root $s) -Raw -Encoding UTF8
  if ($s -eq "src/assets.js") {
    $js = [regex]::Replace($js, "url: '([^']+\.png)'", {
      param($m)
      $rel = $m.Groups[1].Value -replace '/', '\'
      $full = Join-Path $root $rel
      $b64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($full))
      "url: 'data:image/png;base64,$b64'"
    })
  }
  $pattern = '<script src="' + [regex]::Escape($s) + '"></script>'
  $replacement = "<script>`n" + $js + "`n</script>"
  $html = [regex]::Replace($html, $pattern, { param($m) $replacement })
}

$outFile = Join-Path $distDir "BIG-DADDY-LA-PELEA-POR-FELICIA.html"
[System.IO.File]::WriteAllText($outFile, $html, (New-Object System.Text.UTF8Encoding($false)))
$sizeKb = [math]::Round((Get-Item $outFile).Length / 1024, 1)
Write-Host "OK: Generado $outFile ($sizeKb KB)"
