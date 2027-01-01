$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$rawDir = Join-Path $projectRoot "assets\raw"
$framesDir = Join-Path $projectRoot "assets\frames"
$bossesDir = Join-Path $projectRoot "assets\bosses"
$vsDir = Join-Path $projectRoot "assets\vs"

New-Item -ItemType Directory -Force -Path $rawDir | Out-Null
New-Item -ItemType Directory -Force -Path $framesDir | Out-Null
New-Item -ItemType Directory -Force -Path $bossesDir | Out-Null
New-Item -ItemType Directory -Force -Path $vsDir | Out-Null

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
                    return (m > 48 && r > 130 && b > 130 && g2 < 125);
                };

                // Seed cell borders
                for (int x = 0; x < cellW; x++) {
                    if (isMagenta(x, 0)) { isBg[x, 0] = true; q.Enqueue(x); }
                    if (isMagenta(x, cellH - 1)) { isBg[x, cellH - 1] = true; q.Enqueue((cellH - 1) * cellW + x); }
                }
                for (int y = 0; y < cellH; y++) {
                    if (isMagenta(0, y) && !isBg[0, y]) { isBg[0, y] = true; q.Enqueue(y * cellW); }
                    if (isMagenta(cellW - 1, y) && !isBg[cellW - 1, y]) { isBg[cellW - 1, y] = true; q.Enqueue(y * cellW + (cellW - 1)); }
                }

                // Seed pure-magenta enclosed pockets (between legs / arms / chair spokes) without touching pastel pinks
                for (int y = 2; y < cellH - 2; y++) {
                    for (int x = 2; x < cellW - 2; x++) {
                        if (isBg[x, y]) continue;
                        int idx = y * stride + x * 4;
                        int b = px[idx], g2 = px[idx + 1], r = px[idx + 2];
                        int m = Math.Min(r, b) - g2;
                        if (m > 95 && r > 185 && b > 185 && g2 < 92) {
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

                // 2-pass anti-fringe despill on edge pixels touching transparent background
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
                            if (m > 26) {
                                if (pass == 0 && m > 36) {
                                    toClear.Add(idx);
                                } else {
                                    int avg = Math.Max(0, g2);
                                    px[idx] = (byte)Math.Min(b, avg + 8);
                                    px[idx + 2] = (byte)Math.Min(r, avg + 8);
                                    px[idx + 3] = (byte)Math.Max(0, 255 - m * 3);
                                }
                            } else if (m > 12) {
                                px[idx] = (byte)Math.Min(b, g2 + 8);
                                px[idx + 2] = (byte)Math.Min(r, g2 + 8);
                            }
                        }
                    }
                    foreach (int idx in toClear) {
                        px[idx] = 0; px[idx + 1] = 0; px[idx + 2] = 0; px[idx + 3] = 0;
                    }
                }

                // Tight bounding box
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
  # Big Daddy v2 Core Combat (6 — 100% unified athletic proportions)
  @{ key = "idle";          dir = $framesDir; rel = "assets/frames/idle.png";          sheet = "hero_action_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "walk";          dir = $framesDir; rel = "assets/frames/walk.png";          sheet = "hero_action_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "punch";         dir = $framesDir; rel = "assets/frames/punch.png";         sheet = "hero_action_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 240; maxH = 175 },
  @{ key = "punch2";        dir = $framesDir; rel = "assets/frames/punch2.png";        sheet = "hero_action_sheet.jpg"; col = 0; row = 1; cols = 3; rows = 2; maxW = 245; maxH = 175 },
  @{ key = "kick";          dir = $framesDir; rel = "assets/frames/kick.png";          sheet = "hero_action_sheet.jpg"; col = 1; row = 1; cols = 3; rows = 2; maxW = 240; maxH = 175 },
  @{ key = "hurt";          dir = $framesDir; rel = "assets/frames/hurt.png";          sheet = "hero_action_sheet.jpg"; col = 2; row = 1; cols = 3; rows = 2; maxW = 220; maxH = 175 },

  # Big Daddy v2 Specials & Sleep (6 — exact same v2 proportions)
  @{ key = "burp";          dir = $framesDir; rel = "assets/frames/burp.png";          sheet = "hero_combos_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 215; maxH = 175 },
  @{ key = "booger";        dir = $framesDir; rel = "assets/frames/booger.png";        sheet = "hero_combos_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 175 },
  @{ key = "fart";          dir = $framesDir; rel = "assets/frames/fart.png";          sheet = "hero_combos_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "belly";         dir = $framesDir; rel = "assets/frames/belly.png";         sheet = "hero_combos_sheet.jpg"; col = 0; row = 1; cols = 3; rows = 2; maxW = 225; maxH = 130 },
  @{ key = "puke";          dir = $framesDir; rel = "assets/frames/puke.png";          sheet = "hero_combos_sheet.jpg"; col = 1; row = 1; cols = 3; rows = 2; maxW = 215; maxH = 175 },
  @{ key = "sleep";         dir = $framesDir; rel = "assets/frames/sleep.png";         sheet = "hero_combos_sheet.jpg"; col = 2; row = 1; cols = 3; rows = 2; maxW = 220; maxH = 100 },

  # Big Daddy Reactive HUD Faces (6)
  @{ key = "face_normal";   dir = $framesDir; rel = "assets/frames/face_normal.png";   sheet = "hero_faces_sheet.jpg";  col = 0; row = 0; cols = 3; rows = 2; maxW = 128; maxH = 128 },
  @{ key = "face_angry";    dir = $framesDir; rel = "assets/frames/face_angry.png";    sheet = "hero_faces_sheet.jpg";  col = 1; row = 0; cols = 3; rows = 2; maxW = 128; maxH = 128 },
  @{ key = "face_hurt";     dir = $framesDir; rel = "assets/frames/face_hurt.png";     sheet = "hero_faces_sheet.jpg";  col = 2; row = 0; cols = 3; rows = 2; maxW = 128; maxH = 128 },
  @{ key = "face_burp";     dir = $framesDir; rel = "assets/frames/face_burp.png";     sheet = "hero_faces_sheet.jpg";  col = 0; row = 1; cols = 3; rows = 2; maxW = 128; maxH = 128 },
  @{ key = "face_smug";     dir = $framesDir; rel = "assets/frames/face_smug.png";     sheet = "hero_faces_sheet.jpg";  col = 1; row = 1; cols = 3; rows = 2; maxW = 128; maxH = 128 },
  @{ key = "face_ultimate"; dir = $framesDir; rel = "assets/frames/face_ultimate.png"; sheet = "hero_faces_sheet.jpg";  col = 2; row = 1; cols = 3; rows = 2; maxW = 128; maxH = 128 },

  # Big Daddy v2 Dedicated 4-Pose Walk Cycle (full-body legs, arms & torso rotation!)
  @{ key = "walk1";         dir = $framesDir; rel = "assets/frames/walk1.png";         sheet = "hero_walk_sheet.jpg";   col = 0; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "walk2";         dir = $framesDir; rel = "assets/frames/walk2.png";         sheet = "hero_walk_sheet.jpg";   col = 1; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "walk3";         dir = $framesDir; rel = "assets/frames/walk3.png";         sheet = "hero_walk_sheet.jpg";   col = 2; row = 0; cols = 3; rows = 2; maxW = 210; maxH = 175 },
  @{ key = "walk4";         dir = $framesDir; rel = "assets/frames/walk4.png";         sheet = "hero_walk_sheet.jpg";   col = 0; row = 1; cols = 3; rows = 2; maxW = 210; maxH = 175 },

  # Big Daddy v2 Dedicated Athletic Sprint Cycle (forward lean, zero walk mixing!)
  @{ key = "run1";          dir = $framesDir; rel = "assets/frames/run1.png";          sheet = "hero_sprint_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 225; maxH = 170 },
  @{ key = "run2";          dir = $framesDir; rel = "assets/frames/run2.png";          sheet = "hero_sprint_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 235; maxH = 165 },
  @{ key = "run3";          dir = $framesDir; rel = "assets/frames/run3.png";          sheet = "hero_sprint_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 225; maxH = 168 },

  # Big Daddy v2 Extra Actions (5 — original v2 anchor sheet)
  @{ key = "jump";          dir = $framesDir; rel = "assets/frames/jump.png";          sheet = "hero_extra_sheet.jpg";  col = 1; row = 0; cols = 3; rows = 2; maxW = 215; maxH = 175 },
  @{ key = "dash";          dir = $framesDir; rel = "assets/frames/dash.png";          sheet = "hero_extra_sheet.jpg";  col = 2; row = 0; cols = 3; rows = 2; maxW = 225; maxH = 158 },
  @{ key = "carry";         dir = $framesDir; rel = "assets/frames/carry.png";         sheet = "hero_extra_sheet.jpg";  col = 0; row = 1; cols = 3; rows = 2; maxW = 210; maxH = 192 },
  @{ key = "uppercut";      dir = $framesDir; rel = "assets/frames/uppercut.png";      sheet = "hero_extra_sheet.jpg";  col = 1; row = 1; cols = 3; rows = 2; maxW = 220; maxH = 196 },
  @{ key = "victory";       dir = $framesDir; rel = "assets/frames/victory.png";       sheet = "hero_extra_sheet.jpg";  col = 2; row = 1; cols = 3; rows = 2; maxW = 215; maxH = 196 },

  # Boss 1: PALIPA (12 smooth frames — uniform maxH=210 standing height so zero size pop!)
  @{ key = "palipa_idle";   dir = $bossesDir; rel = "assets/bosses/palipa_idle.png";   sheet = "boss_palipa_sheet.jpg";      col = 0; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_idle2";  dir = $bossesDir; rel = "assets/bosses/palipa_idle2.png";  sheet = "boss_palipa_anim_sheet.jpg"; col = 0; row = 1; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_walk";   dir = $bossesDir; rel = "assets/bosses/palipa_walk.png";   sheet = "boss_palipa_sheet.jpg";      col = 1; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_walk2";  dir = $bossesDir; rel = "assets/bosses/palipa_walk2.png";  sheet = "boss_palipa_anim_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_walk3";  dir = $bossesDir; rel = "assets/bosses/palipa_walk3.png";  sheet = "boss_palipa_anim_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_walk4";  dir = $bossesDir; rel = "assets/bosses/palipa_walk4.png";  sheet = "boss_palipa_anim_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "palipa_shoot";  dir = $bossesDir; rel = "assets/bosses/palipa_shoot.png";  sheet = "boss_palipa_sheet.jpg";      col = 2; row = 0; cols = 3; rows = 2; maxW = 305; maxH = 210 },
  @{ key = "palipa_shoot2"; dir = $bossesDir; rel = "assets/bosses/palipa_shoot2.png"; sheet = "boss_palipa_anim_sheet.jpg"; col = 1; row = 1; cols = 3; rows = 2; maxW = 305; maxH = 210 },
  @{ key = "palipa_dash";   dir = $bossesDir; rel = "assets/bosses/palipa_dash.png";   sheet = "boss_palipa_sheet.jpg";      col = 0; row = 1; cols = 3; rows = 2; maxW = 300; maxH = 205 },
  @{ key = "palipa_dash2";  dir = $bossesDir; rel = "assets/bosses/palipa_dash2.png";  sheet = "boss_palipa_anim_sheet.jpg"; col = 2; row = 1; cols = 3; rows = 2; maxW = 300; maxH = 205 },
  @{ key = "palipa_hurt";   dir = $bossesDir; rel = "assets/bosses/palipa_hurt.png";   sheet = "boss_palipa_sheet.jpg";      col = 1; row = 1; cols = 3; rows = 2; maxW = 280; maxH = 205 },
  @{ key = "palipa_down";   dir = $bossesDir; rel = "assets/bosses/palipa_down.png";   sheet = "boss_palipa_sheet.jpg";      col = 2; row = 1; cols = 3; rows = 2; maxW = 265; maxH = 135 },

  # Boss 2: FELICIA SMOKE (12 smooth frames — uniform maxH=210 standing height so zero size pop!)
  @{ key = "felicia_idle";   dir = $bossesDir; rel = "assets/bosses/felicia_idle.png";   sheet = "boss_felicia_sheet.jpg";      col = 0; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_idle2";  dir = $bossesDir; rel = "assets/bosses/felicia_idle2.png";  sheet = "boss_felicia_anim_sheet.jpg"; col = 0; row = 1; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_walk";   dir = $bossesDir; rel = "assets/bosses/felicia_walk.png";   sheet = "boss_felicia_sheet.jpg";      col = 1; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_walk2";  dir = $bossesDir; rel = "assets/bosses/felicia_walk2.png";  sheet = "boss_felicia_anim_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_walk3";  dir = $bossesDir; rel = "assets/bosses/felicia_walk3.png";  sheet = "boss_felicia_anim_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_walk4";  dir = $bossesDir; rel = "assets/bosses/felicia_walk4.png";  sheet = "boss_felicia_anim_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 295; maxH = 210 },
  @{ key = "felicia_shoot";  dir = $bossesDir; rel = "assets/bosses/felicia_shoot.png";  sheet = "boss_felicia_sheet.jpg";      col = 2; row = 0; cols = 3; rows = 2; maxW = 305; maxH = 210 },
  @{ key = "felicia_shoot2"; dir = $bossesDir; rel = "assets/bosses/felicia_shoot2.png"; sheet = "boss_felicia_anim_sheet.jpg"; col = 1; row = 1; cols = 3; rows = 2; maxW = 305; maxH = 210 },
  @{ key = "felicia_jump";   dir = $bossesDir; rel = "assets/bosses/felicia_jump.png";   sheet = "boss_felicia_sheet.jpg";      col = 0; row = 1; cols = 3; rows = 2; maxW = 295; maxH = 215 },
  @{ key = "felicia_jump2";  dir = $bossesDir; rel = "assets/bosses/felicia_jump2.png";  sheet = "boss_felicia_anim_sheet.jpg"; col = 2; row = 1; cols = 3; rows = 2; maxW = 295; maxH = 215 },
  @{ key = "felicia_hurt";   dir = $bossesDir; rel = "assets/bosses/felicia_hurt.png";   sheet = "boss_felicia_sheet.jpg";      col = 1; row = 1; cols = 3; rows = 2; maxW = 280; maxH = 205 },
  @{ key = "felicia_down";   dir = $bossesDir; rel = "assets/bosses/felicia_down.png";   sheet = "boss_felicia_sheet.jpg";      col = 2; row = 1; cols = 3; rows = 2; maxW = 265; maxH = 135 },

  # Boss 3: PROFESOR GHIBLI (12 smooth frames!)
  @{ key = "ghibli_idle";   dir = $bossesDir; rel = "assets/bosses/ghibli_idle.png";   sheet = "boss_ghibli_sheet.jpg";      col = 0; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 195 },
  @{ key = "ghibli_idle2";  dir = $bossesDir; rel = "assets/bosses/ghibli_idle2.png";  sheet = "boss_ghibli_anim_sheet.jpg"; col = 0; row = 1; cols = 3; rows = 2; maxW = 205; maxH = 195 },
  @{ key = "ghibli_walk";   dir = $bossesDir; rel = "assets/bosses/ghibli_walk.png";   sheet = "boss_ghibli_sheet.jpg";      col = 1; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 195 },
  @{ key = "ghibli_walk2";  dir = $bossesDir; rel = "assets/bosses/ghibli_walk2.png";  sheet = "boss_ghibli_anim_sheet.jpg"; col = 0; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 195 },
  @{ key = "ghibli_walk3";  dir = $bossesDir; rel = "assets/bosses/ghibli_walk3.png";  sheet = "boss_ghibli_anim_sheet.jpg"; col = 1; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 195 },
  @{ key = "ghibli_walk4";  dir = $bossesDir; rel = "assets/bosses/ghibli_walk4.png";  sheet = "boss_ghibli_anim_sheet.jpg"; col = 2; row = 0; cols = 3; rows = 2; maxW = 200; maxH = 195 },
  @{ key = "ghibli_mic";    dir = $bossesDir; rel = "assets/bosses/ghibli_mic.png";    sheet = "boss_ghibli_sheet.jpg";      col = 2; row = 0; cols = 3; rows = 2; maxW = 230; maxH = 195 },
  @{ key = "ghibli_mic2";   dir = $bossesDir; rel = "assets/bosses/ghibli_mic2.png";   sheet = "boss_ghibli_anim_sheet.jpg"; col = 1; row = 1; cols = 3; rows = 2; maxW = 240; maxH = 195 },
  @{ key = "ghibli_chair";  dir = $bossesDir; rel = "assets/bosses/ghibli_chair.png";  sheet = "boss_ghibli_sheet.jpg";      col = 0; row = 1; cols = 3; rows = 2; maxW = 265; maxH = 215 },
  @{ key = "ghibli_chair2"; dir = $bossesDir; rel = "assets/bosses/ghibli_chair2.png"; sheet = "boss_ghibli_anim_sheet.jpg"; col = 2; row = 1; cols = 3; rows = 2; maxW = 240; maxH = 195 },
  @{ key = "ghibli_hurt";   dir = $bossesDir; rel = "assets/bosses/ghibli_hurt.png";   sheet = "boss_ghibli_sheet.jpg";      col = 1; row = 1; cols = 3; rows = 2; maxW = 215; maxH = 195 },
  @{ key = "ghibli_down";   dir = $bossesDir; rel = "assets/bosses/ghibli_down.png";   sheet = "boss_ghibli_sheet.jpg";      col = 2; row = 1; cols = 3; rows = 2; maxW = 240; maxH = 120 },

  # Anime VS Portraits (4 — 2x2 grid)
  @{ key = "vs_big_daddy";  dir = $vsDir;     rel = "assets/vs/vs_big_daddy.png";      sheet = "vs_portraits_sheet.jpg"; col = 0; row = 0; cols = 2; rows = 2; maxW = 360; maxH = 340 },
  @{ key = "vs_palipa";     dir = $vsDir;     rel = "assets/vs/vs_palipa.png";         sheet = "vs_portraits_sheet.jpg"; col = 1; row = 0; cols = 2; rows = 2; maxW = 360; maxH = 340 },
  @{ key = "vs_felicia";    dir = $vsDir;     rel = "assets/vs/vs_felicia.png";        sheet = "vs_portraits_sheet.jpg"; col = 0; row = 1; cols = 2; rows = 2; maxW = 360; maxH = 340 },
  @{ key = "vs_ghibli";     dir = $vsDir;     rel = "assets/vs/vs_ghibli.png";         sheet = "vs_portraits_sheet.jpg"; col = 1; row = 1; cols = 2; rows = 2; maxW = 360; maxH = 340 }
)

$sbManifest = New-Object System.Text.StringBuilder
[void]$sbManifest.AppendLine("(function () {")
[void]$sbManifest.AppendLine("  window.HoboGame = window.HoboGame || {};")
[void]$sbManifest.AppendLine("  const MANIFEST = {")

# 2x HiDPI Retina Sprite Export!
# PNGs are exported up to 2x logical size (preserving 100% of raw 448x378 cell detail!)
# while manifest w/h stay in clean 960x540 logical units so proportions remain rock-solid!
$totalBytes = 0
for ($i = 0; $i -lt $jobs.Count; $i++) {
  $j = $jobs[$i]
  $srcPath = Join-Path $rawDir $j.sheet
  if (-not (Test-Path $srcPath)) {
    throw "Missing raw sheet: $srcPath"
  }
  $outPath = Join-Path $projectRoot ($j.rel -replace '/', '\')
  $hdW = [int]($j.maxW * 2)
  $hdH = [int]($j.maxH * 2)
  $dims = [SpriteProcessor]::ProcessCell($srcPath, $j.col, $j.row, $j.cols, $j.rows, $outPath, $hdW, $hdH)
  $pngW = $dims[0]
  $pngH = $dims[1]
  # Compute consistent logical size normalized to (j.maxW, j.maxH)
  $lScale = [Math]::Min([double]$j.maxW / $pngW, [double]$j.maxH / $pngH)
  if ($lScale -gt 1.0) { $lScale = 1.0 }
  $logW = [Math]::Max(1, [int][Math]::Round($pngW * $lScale))
  $logH = [Math]::Max(1, [int][Math]::Round($pngH * $lScale))
  $len = (Get-Item $outPath).Length
  $totalBytes += $len
  $comma = if ($i -lt $jobs.Count - 1) { "," } else { "" }
  [void]$sbManifest.AppendLine("    $($j.key): { w: $logW, h: $logH, pw: $pngW, ph: $pngH, url: '$($j.rel)' }$comma")
  Write-Host ("Sliced {0,-15} -> HD {1}x{2} (logical {3}x{4}, {5} KB)" -f $j.key, $pngW, $pngH, $logW, $logH, [math]::Round($len / 1024, 1))
}

[void]$sbManifest.AppendLine("  };")
[void]$sbManifest.AppendLine("  const CACHE = {};")
[void]$sbManifest.AppendLine("  Object.keys(MANIFEST).forEach((k) => {")
[void]$sbManifest.AppendLine("    const img = new Image();")
[void]$sbManifest.AppendLine("    img.src = MANIFEST[k].url;")
[void]$sbManifest.AppendLine("    CACHE[k] = { img, w: MANIFEST[k].w, h: MANIFEST[k].h, pw: MANIFEST[k].pw, ph: MANIFEST[k].ph };")
[void]$sbManifest.AppendLine("  });")
[void]$sbManifest.AppendLine("  window.HoboGame.Assets = {")
[void]$sbManifest.AppendLine("    map: CACHE,")
[void]$sbManifest.AppendLine("    get(key) { return CACHE[key] ? CACHE[key].img : null; },")
[void]$sbManifest.AppendLine("    meta(key) { return CACHE[key] || null; }")
[void]$sbManifest.AppendLine("  };")
[void]$sbManifest.AppendLine("  window.HoboGame.HeroSprites = CACHE;")
[void]$sbManifest.AppendLine("})();")

$assetsJs = Join-Path $projectRoot "src\assets.js"
[System.IO.File]::WriteAllText($assetsJs, $sbManifest.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Host ("ALL $($jobs.Count) HD SPRITES READY! Total PNGs: {0} KB | Manifest: src/assets.js" -f [math]::Round($totalBytes / 1024, 1))
