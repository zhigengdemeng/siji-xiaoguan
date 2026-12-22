# Regenerate with Windows PowerShell or pwsh. Only the original town artwork is supported.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
if (-not ('TownMasks' -as [type])) {
Add-Type -TypeDefinition @"
using System;
public static class TownMasks {
    // A one-pixel border keeps flood fills inside each original PNG.
    public static byte[] Classify(int[] pixels, int w, int h, int ox, int oy) {
        int stride = w + 2, n = stride * (h + 2);
        byte[] mask = new byte[n], candidate = new byte[n];
        int[] queue = new int[n];
        int[] offsets = {1,-1,stride,-stride};
        for (int i=0; i<pixels.Length; ++i) {
            int x=i%w, y=i/w, p=pixels[i], j=(y+1)*stride+x+1;
            int r=(p>>16)&255, g=(p>>8)&255, b=p&255;
            // The southwest beach shares the path palette. Keep it on ground.
            bool beach = x+ox < 554 && y+oy > 1710 + x/4;
            if (!beach && r>185 && r-g>22 && g-b>55 && b>50)
                candidate[j]=1;
            if (b>88 && b-r>50 && g-r>23 && b>=g-4)
                candidate[j]=2;
        }
        // Ignore isolated colour matches in foliage, roofs and cliffs.
        for (int start=0; start<n; ++start) {
            byte kind=candidate[start];
            if (kind==0) continue;
            int end=1;
            queue[0]=start;
            candidate[start]=0;
            for (int k=0; k<end; ++k)
                foreach (int d in offsets) {
                    int j=queue[k]+d;
                    if (candidate[j]!=kind) continue;
                    queue[end++]=j;
                    candidate[j]=0;
                }
            if (end>=150)
                for (int k=0; k<end; ++k) mask[queue[k]]=kind;
        }
        // Grow into dark path edges and white foam, without crossing the banks.
        for (int pass=0; pass<14; ++pass) {
            for (int i=0; i<pixels.Length; ++i) {
                int j=(i/w+1)*stride+i%w+1;
                if (mask[j]!=0) continue;
                int p=pixels[i], r=(p>>16)&255, g=(p>>8)&255, b=p&255;
                foreach (int d in offsets) {
                    byte kind=mask[j+d];
                    if ((kind==1 && pass<6 && r>100 && r-g>10 && g-b>25) ||
                        (kind==2 && ((b>155 && g>140 && b>=r-9) ||
                                     (b>65 && g>r+10 && b>r+35)))) {
                        candidate[j]=kind;
                        break;
                    }
                }
            }
            for (int j=0; j<n; ++j) if(candidate[j]!=0) mask[j]=candidate[j];
        }
        byte[] result=new byte[pixels.Length];
        for(int i=0; i<result.Length; ++i) {
            byte kind=mask[(i/w+1)*stride+i%w+1];
            // Fixed landmarks in the 3170 x 1984 world. Keep wooden planks,
            // bridge rails, cliffs and the beach with the surrounding terrain.
            int x=ox+i%w, y=oy+i/w;
            if (kind==1 && ((x>=1360 && x<=1437 && y>=558 && y<=704) ||
                            (x>=1553 && x<=1600 && y>=798 && y<=870) ||
                            (x>=1900 && x<=2072 && y>=928 && y<=1048) ||
                            (x>2400 && y>1390) || (x<640 && y>1876))) kind=0;
            result[i]=kind;
        }
        return result;
    }
    public static int Extract(int[] src, byte[] mask, int kind, int[] dst) {
        int count=0;
        for(int i=0; i<src.Length; ++i) {
            dst[i]=mask[i]==kind ? src[i] : 0;
            if(dst[i]!=0) count++;
        }
        return count;
    }
    public static void Verify(int[] expected, int[] actual) {
        for(int i=0; i<expected.Length; ++i)
            if(expected[i]!=actual[i]) throw new Exception("ARGB mismatch at "+i);
    }
}
"@
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '../assets/native-town/terrain')).Path
$output = [IO.Directory]::CreateDirectory((Join-Path $root 'split'))
$rect = [Drawing.Rectangle]::new(0,0,1585,992)
$format = [Drawing.Imaging.PixelFormat]::Format32bppArgb
function Read-TerrainPixels($path, $pixels) {
    $image = [Drawing.Bitmap]::new($path)
    try {
        if ($image.Size -ne $rect.Size) { throw "Unexpected size in $path" }
        $data = $image.LockBits($rect, 'ReadOnly', $format)
        try { [Runtime.InteropServices.Marshal]::Copy($data.Scan0, $pixels, 0, $pixels.Length) }
        finally { $image.UnlockBits($data) }
    } finally { $image.Dispose() }
}
$src = [int[]]::new($rect.Width * $rect.Height)
$layer = [int[]]::new($src.Length)
$decoded = [int[]]::new($src.Length)
foreach ($tile in 'nw','ne','sw','se') {
    Read-TerrainPixels (Join-Path $root "$tile.png") $src
    $mask = [TownMasks]::Classify($src, $rect.Width, $rect.Height, [int]($tile[1] -eq 'e')*$rect.Width, [int]($tile[0] -eq 's')*$rect.Height)
    $counts = foreach ($kind in 0..2) {
        $name = @('ground','road','water')[$kind]
        $path = Join-Path $output.FullName "$tile-$name.png"
        $count = [TownMasks]::Extract($src, $mask, $kind, $layer)
        $image = [Drawing.Bitmap]::new($rect.Width, $rect.Height, $format)
        try {
            $data = $image.LockBits($rect, 'WriteOnly', $format)
            try { [Runtime.InteropServices.Marshal]::Copy($layer, 0, $data.Scan0, $layer.Length) }
            finally { $image.UnlockBits($data) }
            $image.Save($path, [Drawing.Imaging.ImageFormat]::Png)
        } finally { $image.Dispose() }
        Read-TerrainPixels $path $decoded
        [TownMasks]::Verify($layer, $decoded)
        "$name=$count"
    }
    "$tile $counts ARGB verified"
}
