# Pack the movable market tiles using outlines in district-local pixels.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Join-Path $PSScriptRoot '../assets/native-town/street'
$dir=New-Item -ItemType Directory -Force -Path (Join-Path $root 'market')
$source=[Drawing.Bitmap]::new((Join-Path $root 'district.png'))
$ground=$source.Clone()
$manifest=@{}
function Export-MarketTile([string]$key,[int[]]$outline){
  $shape=[Drawing.Drawing2D.GraphicsPath]::new()
  $points=for($i=0;$i -lt $outline.Length;$i+=2){[Drawing.Point]::new($outline[$i],$outline[$i+1])}
  $shape.AddPolygon([Drawing.Point[]]$points)
  $r=[Drawing.Rectangle]::Ceiling($shape.GetBounds())
  $tile=[Drawing.Bitmap]::new($r.Width,$r.Height)
  for($y=$r.Top;$y -lt $r.Bottom;$y++){
    for($x=$r.Left;$x -lt $r.Right;$x++){
      if(!$shape.IsVisible($x,$y)){continue}
      $tile.SetPixel($x-$r.Left,$y-$r.Top,$source.GetPixel($x,$y))
      # Repeat the adjacent, empty paving course underneath movable props.
      $sx=527+(($x+512-527)%64)
      $sy=if($y -lt 179){$y+52}else{$y}
      $ground.SetPixel($x,$y,$source.GetPixel($sx,$sy))
    }
  }
  $tile.Save((Join-Path $dir.FullName "$key.png"),[Drawing.Imaging.ImageFormat]::Png)
  $manifest["catalog-$key"]=@{x=$r.X+1130;y=$r.Y+936;w=$r.Width;h=$r.Height;image="street/market/$key.png";map=$true}
  $tile.Dispose()
  $shape.Dispose()
}
Export-MarketTile northCart @(467,209,474,203,505,203,507,208,517,207,517,218,511,224,523,230,514,239,479,243,469,237)
Export-MarketTile southCrates @(480,269,487,263,509,262,517,272,520,288,510,295,483,295)
Export-MarketTile basket @(469,250,478,247,490,249,492,261,480,269,469,265)
Export-MarketTile parasol @(603,224,615,204,631,194,640,194,659,204,670,223,662,233,653,233,668,241,668,260,654,265,615,265,603,256,607,236,623,234,613,231)
Export-MarketTile flowerPot @(665,270,677,259,693,261,702,276,705,285,674,288)
Export-MarketTile sign @(709,231,731,228,747,233,747,261,741,269,744,278,720,280,715,266,709,264)
Export-MarketTile bench @(251,238,298,222,307,249,312,262,263,277,249,266)
Export-MarketTile westLamps @(271,164,281,155,295,166,292,185,287,189,294,214,274,216,277,189,271,181)
Export-MarketTile eastLamps @(732,166,745,154,756,169,754,185,748,189,755,216,735,218,739,189,732,182)
$ground.Save((Join-Path $dir.FullName 'district.png'),[Drawing.Imaging.ImageFormat]::Png)
$manifest['district']=@{image='street/market/district.png'}
$manifest | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $PSScriptRoot '../src/town/marketTiles.json') -Encoding utf8
$source.Dispose()
$ground.Dispose()
