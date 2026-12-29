$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$rawDir = Join-Path $projectRoot "assets\raw"
$framesDir = Join-Path $projectRoot "assets\frames"

New-Item -ItemType Directory -Force -Path $rawDir | Out-Null
New-Item -ItemType Directory -Force -Path $framesDir | Out-Null

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class SpriteProcessor {
    public static int[] ProcessCell(string srcPath, int col, int row, int cols, int rows, string outPath, int maxW, int maxH) {
        using (Bitmap src = new Bitmap(srcPath)) {
            int cellW = src.Width / cols;
            int cellH = src.Height / rows;
            int sx = col * cellW;
            int sy = row * cellH;

            using (Bitmap cell = new Bitmap(cellW, cellH, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(cell)) {
                    g.DrawImage(src, new Rectangle(0, 0, cellW, cellH), new Rectangle(sx, sy, cellW, cellH), GraphicsUnit.Pixel);
                }

                Rectangle rect = new Rectangle(0, 0, cellW, cellH);
                BitmapData data = cell.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                int byteCount = Math.Abs(data.Stride) * cellH;
                byte[] px = new byte[byteCount];
                Marshal.Copy(data.Scan0, px, 0, byteCount);
                int stride = data.Stride;

                bool[,] isBg = new bool[cellW, cellH];
                Queue<int> q = new Queue<int>();

                Func<int, int, bool> isMagenta = (x, y) => {
                    int idx = y * stride + x * 4;
                    int b = px[idx];
                    int g2 = px[idx + 1];
                    int r = px[idx + 2];
                    int m = Math.Min(r, b) - g2;
                    return (m > 38 && r > 110 && b > 110);
                };

                // Seed borders
                for (int x = 0; x < cellW; x++) {
                    if (isMagenta(x, 0)) { isBg[x, 0] = true; q.Enqueue(x); }
                    if (isMagenta(x, cellH - 1)) { isBg[x, cellH - 1] = true; q.Enqueue((cellH - 1) * cellW + x); }
                }
                for (int y = 0; y < cellH; y++) {
                    if (isMagenta(0, y) && !isBg[0, y]) { isBg[0, y] = true; q.Enqueue(y * cellW); }
                    if (isMagenta(cellW - 1, y) && !isBg[cellW - 1, y]) { isBg[cellW - 1, y] = true; q.Enqueue(y * cellW + (cellW - 1)); }
                }

                // Also seed strong interior magenta pockets (between legs / arms)
                for (int y = 2; y < cellH - 2; y++) {
                    for (int x = 2; x < cellW - 2; x++) {
                        if (isBg[x, y]) continue;
                        int idx = y * stride + x * 4;
                        int b = px[idx], g2 = px[idx + 1], r = px[idx + 2];
                        int m = Math.Min(r, b) - g2;
                        if (m > 80 && r > 175 && b > 175 && g2 < 105) {
                            isBg[x, y] = true;
                            q.Enqueue(y * cellW + x);
                        }
                    }
                }

                int[] dx = { 1, -1, 0, 0 };
                int[] dy = { 0, 0, 1, -1 };

                while (q.Count > 0) {
                    int cur = q.Dequeue();
                    int cx = cur % cellW;
                    int cy = cur / cellW;
                    for (int d = 0; d < 4; d++) {
                        int nx = cx + dx[d];
                        int ny = cy + dy[d];
                        if (nx >= 0 && nx < cellW && ny >= 0 && ny < cellH && !isBg[nx, ny]) {
                            if (isMagenta(nx, ny)) {
                                isBg[nx, ny] = true;
                                q.Enqueue(ny * cellW + nx);
                            }
                        }
                    }
                }

                // Clear bg pixels
                for (int y = 0; y < cellH; y++) {
                    for (int x = 0; x < cellW; x++) {
                        if (isBg[x, y]) {
                            int idx = y * stride + x * 4;
                            px[idx] = 0; px[idx + 1] = 0; px[idx + 2] = 0; px[idx + 3] = 0;
                        }
                    }
                }

                // 2-pass anti-fringe despill on pixels adjacent to transparent background
                for (int pass = 0; pass < 2; pass++) {
                    List<int> toClear = new List<int>();
                    for (int y = 1; y < cellH - 1; y++) {
                        for (int x = 1; x < cellW - 1; x++) {
                            int idx = y * stride + x * 4;
                            if (px[idx + 3] == 0) continue;
                            bool touchesTransparent =
                                px[(y - 1) * stride + x * 4 + 3] == 0 ||
                                px[(y + 1) * stride + x * 4 + 3] == 0 ||
                                px[y * stride + (x - 1) * 4 + 3] == 0 ||
                                px[y * stride + (x + 1) * 4 + 3] == 0;
                            if (!touchesTransparent) continue;

                            int b = px[idx];
                            int g2 = px[idx + 1];
                            int r = px[idx + 2];
                            int m = Math.Min(r, b) - g2;
                            if (m > 22) {
                                // Pure pink fringe pixel -> knock out or feather
                                if (pass == 0 && m > 30) {
                                    toClear.Add(idx);
                                } else {
                                    int avg = Math.Max(0, g2);
                                    px[idx] = (byte)Math.Min(b, avg + 8);
                                    px[idx + 2] = (byte)Math.Min(r, avg + 8);
                                    px[idx + 3] = (byte)Math.Max(0, 255 - m * 3);
                                }
                            } else if (m > 10) {
                                // Subtle magenta tint on outline -> neutralize toward dark neutral
                                px[idx] = (byte)Math.Min(b, g2 + 8);
                                px[idx + 2] = (byte)Math.Min(r, g2 + 8);
                            }
                        }
                    }
                    foreach (int idx in toClear) {
                        px[idx] = 0; px[idx + 1] = 0; px[idx + 2] = 0; px[idx + 3] = 0;
                    }
                }

                // Compute tight bounding box
                int minX = cellW, minY = cellH, maxX = -1, maxY = -1;
                for (int y = 0; y < cellH; y++) {
                    for (int x = 0; x < cellW; x++) {
                        if (px[y * stride + x * 4 + 3] > 20) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                Marshal.Copy(px, 0, data.Scan0, byteCount);
                cell.UnlockBits(data);

                if (maxX < minX || maxY < minY) {
                    throw new Exception("Empty cell after chroma key: " + outPath);
                }

                // Add tiny 2px pad inside crop
                minX = Math.Max(0, minX - 2);
                minY = Math.Max(0, minY - 2);
                maxX = Math.Min(cellW - 1, maxX + 2);
                maxY = Math.Min(cellH - 1, maxY + 2);
                int trimW = maxX - minX + 1;
                int trimH = maxY - minY + 1;

                double scale = Math.Min((double)maxW / trimW, (double)maxH / trimH);
                if (scale > 1.0) scale = 1.0;
                int outW = Math.Max(1, (int)Math.Round(trimW * scale));
                int outH = Math.Max(1, (int)Math.Round(trimH * scale));

                using (Bitmap finalBmp = new Bitmap(outW, outH, PixelFormat.Format32bppArgb)) {
                    using (Graphics g = Graphics.FromImage(finalBmp)) {
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        g.SmoothingMode = SmoothingMode.HighQuality;
                        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                        g.CompositingQuality = CompositingQuality.HighQuality;
                        g.DrawImage(cell, new Rectangle(0, 0, outW, outH), new Rectangle(minX, minY, trimW, trimH), GraphicsUnit.Pixel);
                    }
                    finalBmp.Save(outPath, ImageFormat.Png);
                }

                return new int[] { outW, outH };
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$jobs = @(
  @{ name = "idle";          sheet = "hero_action_sheet.jpg"; col = 0; row = 0; maxW = 190; maxH = 165 },
  @{ name = "walk";          sheet = "hero_action_sheet.jpg"; col = 1; row = 0; maxW = 190; maxH = 165 },
  @{ name = "punch";         sheet = "hero_action_sheet.jpg"; col = 0; row = 1; maxW = 225; maxH = 165 },
  @{ name = "kick";          sheet = "hero_action_sheet.jpg"; col = 1; row = 1; maxW = 225; maxH = 165 },
  @{ name = "hurt";          sheet = "hero_action_sheet.jpg"; col = 2; row = 1; maxW = 205; maxH = 165 },

  @{ name = "burp";          sheet = "hero_combos_sheet.jpg"; col = 0; row = 0; maxW = 195; maxH = 165 },
  @{ name = "booger";        sheet = "hero_combos_sheet.jpg"; col = 1; row = 0; maxW = 185; maxH = 165 },
  @{ name = "fart";          sheet = "hero_combos_sheet.jpg"; col = 2; row = 0; maxW = 190; maxH = 165 },
  @{ name = "belly";         sheet = "hero_combos_sheet.jpg"; col = 0; row = 1; maxW = 215; maxH = 130 },
  @{ name = "puke";          sheet = "hero_combos_sheet.jpg"; col = 1; row = 1; maxW = 195; maxH = 165 },
  @{ name = "sleep";         sheet = "hero_combos_sheet.jpg"; col = 2; row = 1; maxW = 210; maxH = 110 },

  @{ name = "face_normal";   sheet = "hero_faces_sheet.jpg";  col = 0; row = 0; maxW = 128; maxH = 128 },
  @{ name = "face_angry";    sheet = "hero_faces_sheet.jpg";  col = 1; row = 0; maxW = 128; maxH = 128 },
  @{ name = "face_hurt";     sheet = "hero_faces_sheet.jpg";  col = 2; row = 0; maxW = 128; maxH = 128 },
  @{ name = "face_burp";     sheet = "hero_faces_sheet.jpg";  col = 0; row = 1; maxW = 128; maxH = 128 },
  @{ name = "face_smug";     sheet = "hero_faces_sheet.jpg";  col = 1; row = 1; maxW = 128; maxH = 128 },
  @{ name = "face_ultimate"; sheet = "hero_faces_sheet.jpg";  col = 2; row = 1; maxW = 128; maxH = 128 }
)

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine("(function () {")
[void]$sb.AppendLine("  window.HoboGame = window.HoboGame || {};")
[void]$sb.AppendLine("  const RAW = {")

$totalBytes = 0
for ($i = 0; $i -lt $jobs.Count; $i++) {
  $j = $jobs[$i]
  $srcPath = Join-Path $rawDir $j.sheet
  $outPath = Join-Path $framesDir ($j.name + ".png")
  $dims = [SpriteProcessor]::ProcessCell($srcPath, $j.col, $j.row, 3, 2, $outPath, $j.maxW, $j.maxH)
  $bytes = [System.IO.File]::ReadAllBytes($outPath)
  $totalBytes += $bytes.Length
  $b64 = [Convert]::ToBase64String($bytes)
  $comma = if ($i -lt $jobs.Count - 1) { "," } else { "" }
  [void]$sb.AppendLine("    $($j.name): { w: $($dims[0]), h: $($dims[1]), src: 'data:image/png;base64,$b64' }$comma")
  Write-Host ("Sliced {0,-14} -> {1}x{2} ({3} KB)" -f $j.name, $dims[0], $dims[1], [math]::Round($bytes.Length / 1024, 1))
}

[void]$sb.AppendLine("  };")
[void]$sb.AppendLine("  const IMAGES = {};")
[void]$sb.AppendLine("  Object.keys(RAW).forEach((k) => {")
[void]$sb.AppendLine("    const img = new Image();")
[void]$sb.AppendLine("    img.src = RAW[k].src;")
[void]$sb.AppendLine("    IMAGES[k] = { img, w: RAW[k].w, h: RAW[k].h };")
[void]$sb.AppendLine("  });")
[void]$sb.AppendLine("  window.HoboGame.HeroSprites = IMAGES;")
[void]$sb.AppendLine("})();")

$jsOut = Join-Path $projectRoot "src\hero_frames.js"
[System.IO.File]::WriteAllText($jsOut, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Host ("TOTAL PNGs: {0} KB | JS Module: {1} KB" -f [math]::Round($totalBytes / 1024, 1), [math]::Round((Get-Item $jsOut).Length / 1024, 1))
