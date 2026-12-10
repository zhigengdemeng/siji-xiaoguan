$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$folder = Join-Path $PSScriptRoot '../assets/protagonists'
$frames = Get-Content -Raw (Join-Path $folder 'motion-frames.json') | ConvertFrom-Json
$cell = 64
$sample = 4

foreach ($id in @('male', 'female')) {
    $source = [System.Drawing.Bitmap]::new((Resolve-Path (Join-Path $folder "$id-motion.png")).Path)
    $packed = [System.Drawing.Bitmap]::new($cell * 6, $cell * 4)
    try {
        $crops = $frames.$id
        if ($crops.Count -ne 24) { throw "$id needs 24 crops" }
        for ($i = 0; $i -lt $crops.Count; $i++) {
            $left, $top, $width, $height, $anchor = $crops[$i]
            $column = $i % 6 * $cell
            $row = [Math]::Floor($i / 6) * $cell
            $visible = 0
            for ($y = 1; $y -le 62; $y++) {
                $sy = $height - 2 + ($y - 62) * $sample
                if ($sy -lt 0 -or $sy -ge $height) { continue }
                for ($x = 1; $x -lt 63; $x++) {
                    $sx = $anchor + ($x - 32) * $sample
                    if ($sx -lt 0 -or $sx -ge $width) { continue }
                    $pixel = $source.GetPixel($left + $sx, $top + $sy)
                    if ($pixel.A -lt 40) { continue }
                    $packed.SetPixel($column + $x, $row + $y, $pixel)
                    if ($pixel.A -ge 128) { $visible++ }
                }
            }
            if ($visible -lt 600) { throw "$id frame $i has only $visible visible pixels" }
        }
        $packed.Save([IO.Path]::GetFullPath((Join-Path $folder "$id-runtime.png")), [System.Drawing.Imaging.ImageFormat]::Png)
        Write-Output "PASS ${id}: 24 frames packed into a 384x256 transparent atlas"
    } finally {
        $packed.Dispose()
        $source.Dispose()
    }
}
