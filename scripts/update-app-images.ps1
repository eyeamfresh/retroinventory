# Generates all Android launcher icons and splash screens.
#
#   Icon source:    C:\Users\eyeamfresh\Downloads\Code_Generated_Image.png
#   Splash design:  teal radial gradient + centered emblem + RADSTASH title +
#                   progress track (matches the in-app HTML splash exactly).
#
# Run: powershell -ExecutionPolicy Bypass -File scripts\update-app-images.ps1

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$iconSrc = "C:\Users\eyeamfresh\Downloads\Code_Generated_Image.png"
$res = "C:\Users\eyeamfresh\Desktop\collectiblesapp\android\app\src\main\res"

# Splash palette (matches src/components/tv-loader.tsx).
$colorCenter = [System.Drawing.Color]::FromArgb(255, 0x15, 0x45, 0x55)
$colorEdge   = [System.Drawing.Color]::FromArgb(255, 0x0A, 0x24, 0x2E)
$colorTrack  = [System.Drawing.Color]::FromArgb(255, 0x07, 0x1A, 0x22)
$colorTitle  = [System.Drawing.Color]::FromArgb(255, 0xBA, 0xE6, 0xFD)
$colorBarA   = [System.Drawing.Color]::FromArgb(255, 0x38, 0xBD, 0xF8)
$colorBarB   = [System.Drawing.Color]::FromArgb(255, 0x00, 0xF0, 0xFF)

function New-LauncherIcon($sourcePath, $size, $destPath) {
    $size = [int]$size
    $src = [System.Drawing.Image]::FromFile($sourcePath)

    $bmp = New-Object System.Drawing.Bitmap([int]$size, [int]$size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $g.Clear([System.Drawing.Color]::White)
    $g.DrawImage($src, 0, 0, $size, $size)
    $g.Dispose()
    $src.Dispose()

    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "  icon  $destPath ($size x $size)"
}

function New-SplashImage($sourcePath, $w, $h, $destPath) {
    $w = [int]$w
    $h = [int]$h
    $src = [System.Drawing.Image]::FromFile($sourcePath)

    $bmp = New-Object System.Drawing.Bitmap([int]$w, [int]$h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    # 1) Teal radial gradient backdrop.
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse([int](-$w * 0.5), [int](-$h * 0.5), [int]($w * 2), [int]($h * 2))
    $brush = New-Object System.Drawing.Drawing2D.PathGradientBrush($path)
    $brush.CenterColor = $colorCenter
    $brush.SurroundColors = @($colorEdge)
    $g.FillRectangle($brush, 0, 0, $w, $h)
    $brush.Dispose()
    $path.Dispose()

    # 2) Centered emblem (25% of the short side) above the title.
    $emblem = [int]([Math]::Min($w, $h) * 0.28)
    $emblemX = [int](($w - $emblem) / 2)
    $emblemY = [int]($h * 0.30)

    # Soft glow behind the emblem.
    $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glowPath.AddEllipse(
        [int]($emblemX - $emblem * 0.12),
        [int]($emblemY - $emblem * 0.12),
        [int]($emblem * 1.24),
        [int]($emblem * 1.24)
    )
    $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
    $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(140, 0x00, 0xF0, 0xFF)
    $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 0x00, 0xF0, 0xFF))
    $g.FillPath($glowBrush, $glowPath)
    $glowBrush.Dispose()
    $glowPath.Dispose()

    # Rounded-rect white card behind the emblem (matches launcher icon look).
    $cardPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 0x7D, 0xD3, 0xFC), [Math]::Max(2, [int]($emblem * 0.015)))
    $cardRect = New-Object System.Drawing.Rectangle($emblemX, $emblemY, $emblem, $emblem)
    $cardRadius = [int]($emblem * 0.14)
    $cardPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $cardRadius * 2
    $cardPath.AddArc($cardRect.X, $cardRect.Y, $d, $d, 180, 90)
    $cardPath.AddArc($cardRect.Right - $d, $cardRect.Y, $d, $d, 270, 90)
    $cardPath.AddArc($cardRect.Right - $d, $cardRect.Bottom - $d, $d, $d, 0, 90)
    $cardPath.AddArc($cardRect.X, $cardRect.Bottom - $d, $d, $d, 90, 90)
    $cardPath.CloseFigure()
    $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.FillPath($cardBrush, $cardPath)
    $g.DrawPath($cardPen, $cardPath)
    $cardBrush.Dispose()
    $cardPen.Dispose()

    # Emblem artwork inside the card with a small inner padding.
    $pad = [int]($emblem * 0.07)
    $g.DrawImage(
        $src,
        ($emblemX + $pad), ($emblemY + $pad),
        ($emblem - 2 * $pad), ($emblem - 2 * $pad)
    )
    $cardPath.Dispose()

    # 3) RADSTASH title under the emblem.
    $titleSize = [Math]::Max(14, [int]([Math]::Min($w, $h) * 0.045))
    $titleFont = New-Object System.Drawing.Font("Segoe UI", $titleSize, [System.Drawing.FontStyle]::Bold)
    $titleBrush = New-Object System.Drawing.SolidBrush($colorTitle)
    $titleText = "RADSTASH"
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $titleY = $emblemY + $emblem + [int]($titleSize * 0.9)
    $g.DrawString($titleText, $titleFont, $titleBrush, (New-Object System.Drawing.RectangleF(0, $titleY, $w, ($titleSize * 2))), $fmt)
    $titleBrush.Dispose()
    $titleFont.Dispose()
    $fmt.Dispose()

    # 4) Progress track + ~40% filled glowing bar near the bottom.
    $trackW = [int]([Math]::Min($w * 0.85, 640))
    $trackH = [Math]::Max(6, [int]([Math]::Min($w, $h) * 0.008))
    $trackX = [int](($w - $trackW) / 2)
    $trackY = [int]($h - [Math]::Min($h * 0.18, 220))
    $trackRect = New-Object System.Drawing.Rectangle($trackX, $trackY, $trackW, $trackH)
    $trackPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $td = $trackH
    $trackPath.AddArc($trackRect.X, $trackRect.Y, $td, $td, 180, 90)
    $trackPath.AddArc($trackRect.Right - $td, $trackRect.Y, $td, $td, 270, 90)
    $trackPath.AddArc($trackRect.Right - $td, $trackRect.Bottom - $td, $td, $td, 0, 90)
    $trackPath.AddArc($trackRect.X, $trackRect.Bottom - $td, $td, $td, 90, 90)
    $trackPath.CloseFigure()
    $trackBrush = New-Object System.Drawing.SolidBrush($colorTrack)
    $g.FillPath($trackBrush, $trackPath)
    $trackBrush.Dispose()

    $fillW = [int]($trackW * 0.4)
    if ($fillW -gt $td) {
        $barRect = New-Object System.Drawing.Rectangle($trackX, $trackY, $fillW, $trackH)
        $barPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $barPath.AddArc($barRect.X, $barRect.Y, $td, $td, 180, 90)
        $barPath.AddArc($barRect.Right - $td, $barRect.Y, $td, $td, 270, 90)
        $barPath.AddArc($barRect.Right - $td, $barRect.Bottom - $td, $td, $td, 0, 90)
        $barPath.AddArc($barRect.X, $barRect.Bottom - $td, $td, $td, 90, 90)
        $barPath.CloseFigure()
        $barBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
            $barRect, $colorBarA, $colorBarB, 0.0)
        $g.FillPath($barBrush, $barPath)
        $barBrush.Dispose()
        $barPath.Dispose()
    }
    $trackPath.Dispose()

    $g.Dispose()
    $src.Dispose()

    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "  splash $destPath ($w x $h)"
}

Write-Host "Generating launcher icons from $iconSrc"

$iconSizes = @{
    "mipmap-mdpi"    = 48
    "mipmap-hdpi"    = 72
    "mipmap-xhdpi"   = 96
    "mipmap-xxhdpi"  = 144
    "mipmap-xxxhdpi" = 192
}

foreach ($dir in $iconSizes.Keys) {
    $size = $iconSizes[$dir]
    $out = Join-Path $res "$dir"

    New-LauncherIcon $iconSrc $size (Join-Path $out "ic_launcher.png")
    New-LauncherIcon $iconSrc $size (Join-Path $out "ic_launcher_round.png")

    # Adaptive-icon foreground: 108dp canvas so the OS mask never clips art.
    $fg = [int][Math]::Round([double]$size * 108.0 / 48.0)
    New-LauncherIcon $iconSrc ([int]$fg) ([int]$fg) (Join-Path $out "ic_launcher_foreground.png")
}

Write-Host "Generating splash screens (teal emblem design)"

$splashSizes = @(
    @{ dir = "drawable-port-mdpi";    w = 480;  h = 800 },
    @{ dir = "drawable-port-hdpi";    w = 720;  h = 1280 },
    @{ dir = "drawable-port-xhdpi";   w = 960;  h = 1600 },
    @{ dir = "drawable-port-xxhdpi";  w = 1600; h = 2560 },
    @{ dir = "drawable-port-xxxhdpi"; w = 1920; h = 3200 },
    @{ dir = "drawable-land-mdpi";    w = 800;  h = 480 },
    @{ dir = "drawable-land-hdpi";    w = 1280; h = 720 },
    @{ dir = "drawable-land-xhdpi";   w = 1600; h = 960 },
    @{ dir = "drawable-land-xxhdpi";  w = 2560; h = 1600 },
    @{ dir = "drawable-land-xxxhdpi"; w = 3200; h = 1920 }
)

foreach ($s in $splashSizes) {
    $out = Join-Path $res $s.dir
    New-SplashImage $iconSrc $s.w $s.h (Join-Path $out "splash.png")
}

New-SplashImage $iconSrc 480 320 (Join-Path $res "drawable\splash.png")

Write-Host "Done."
