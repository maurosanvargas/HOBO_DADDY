$ErrorActionPreference = "Stop"
$framesDir = "C:\Users\mauro\.gemini\antigravity\scratch\hobo-clon\assets\frames"

$csharp = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public class WalkCompositorV2 {
    // Builds walk_pass.png (upright passing) AND walk2.png (opposite-leg depth stride, BOTH shoes pointing forward RIGHT -> never 180-flipped!)
    public static void BuildForwardWalkFrames(string walkPath, string standPath, string outPassPath, string outWalk2Path) {
        using (Bitmap walk = new Bitmap(walkPath))
        using (Bitmap stand = new Bitmap(standPath)) {
            int w = walk.Width;   // 88
            int h = walk.Height;  // 175
            int waistY = 92;

            Func<Bitmap, int, int, int, Bitmap> extractLegsOnly = (src, wy, handMaxY, minLegX) => {
                Bitmap b = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
                for (int y = wy; y < src.Height; y++) {
                    for (int x = 0; x < src.Width; x++) {
                        Color c = src.GetPixel(x, y);
                        if (c.A == 0) continue;
                        bool isOuterFlank = (x < minLegX || x > src.Width - minLegX);
                        if (y < handMaxY && isOuterFlank) continue;
                        b.SetPixel(x, y, c);
                    }
                }
                return b;
            };

            Func<Bitmap, int, Bitmap> extractUpperWithHands = (src, wy) => {
                Bitmap b = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
                for (int y = 0; y < src.Height; y++) {
                    for (int x = 0; x < src.Width; x++) {
                        bool isCenter = (x >= 20 && x <= src.Width - 20);
                        if (isCenter && y > wy) continue;
                        if (!isCenter && y > 116) continue;
                        Color c = src.GetPixel(x, y);
                        if (c.A > 0) b.SetPixel(x, y, c);
                    }
                }
                return b;
            };

            // 1. walk_pass.png: clean mid-stride passing pose (both feet pointing forward!)
            using (Bitmap upper = extractUpperWithHands(walk, waistY))
            using (Bitmap standLegs = extractLegsOnly(stand, 88, 120, 18))
            using (Bitmap pass = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(pass)) {
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    int dstX = (w - stand.Width) / 2 + 1;
                    g.DrawImage(standLegs, dstX, -2);
                    g.DrawImage(upper, 0, -2);
                }
                pass.Save(outPassPath, ImageFormat.Png);
            }

            // 2. walk2.png: TRUE forward-facing alternate stride!
            // Keep BOTH feet pointing RIGHT (zero horizontal flip!), swap left/right leg depth shading
            // (trailing left leg slightly brighter = near leg; leading right leg slightly cooler/darker = far leg!)
            // and subtly pull the stride slightly narrower + tilt forward so the two strides visibly alternate left vs right leg!
            using (Bitmap opp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(opp)) {
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    // Draw walk slightly compressed horizontally in legs (different stride extension)
                    g.DrawImage(walk, new Rectangle(2, 0, w - 4, h), new Rectangle(0, 0, w, h), GraphicsUnit.Pixel);
                }
                // Swap leg shading depth: left half of legs brightened (+14% near leg), right half darkened (-18% far leg)
                for (int y = waistY + 2; y < h; y++) {
                    for (int x = 0; x < w; x++) {
                        Color c = opp.GetPixel(x, y);
                        if (c.A == 0) continue;
                        // Skip pure dark outlines
                        if (c.R < 24 && c.G < 24 && c.B < 28) continue;
                        if (x < w / 2 - 2) {
                            // Trailing leg -> near leg highlight
                            int r = Math.Min(255, (int)(c.R * 1.18 + 8));
                            int g2 = Math.Min(255, (int)(c.G * 1.18 + 8));
                            int b = Math.Min(255, (int)(c.B * 1.18 + 10));
                            opp.SetPixel(x, y, Color.FromArgb(c.A, r, g2, b));
                        } else if (x > w / 2 + 2) {
                            // Leading leg -> far leg deeper shadow
                            int r = (int)(c.R * 0.78);
                            int g2 = (int)(c.G * 0.78);
                            int b = (int)(c.B * 0.82);
                            opp.SetPixel(x, y, Color.FromArgb(c.A, r, g2, b));
                        }
                    }
                }
                opp.Save(outWalk2Path, ImageFormat.Png);
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[WalkCompositorV2]::BuildForwardWalkFrames(
  (Join-Path $framesDir "walk.png"),
  (Join-Path $framesDir "booger.png"),
  (Join-Path $framesDir "walk_pass.png"),
  (Join-Path $framesDir "walk2.png")
)
Write-Host "OK: Forward-toes walk_pass.png and depth-swapped walk2.png generated (zero 180 flip!)"
