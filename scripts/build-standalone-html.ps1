$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Split-Path -Parent $ScriptDir
$DistDir = Join-Path $Root "dist"
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8($RelPath) {
  [System.IO.File]::ReadAllText((Join-Path $Root $RelPath), [System.Text.Encoding]::UTF8)
}

function Strip-ModuleSyntax($Code) {
  # Remove ES module import statements (single-line and multi-line)
  $out = [regex]::Replace($Code, '(?ms)^\s*import\s+[\s\S]*?from\s+[''"][^''"]+[''"];?\s*\r?\n?', '')
  # Remove leading export keywords on declarations
  $out = [regex]::Replace($out, '(?m)^(\s*)export\s+(async\s+function|function|const|let|var|class)\b', '$1$2')
  return $out
}

function Escape-ClosingScript($Code) {
  return $Code -replace '</script', '<\/script'
}

$Html = Read-Utf8 "index.html"
$LeafletCss = Read-Utf8 "vendor\leaflet.css"
$AppCss = Read-Utf8 "styles.css"
$LeafletJs = Escape-ClosingScript (Read-Utf8 "vendor\leaflet.js")

$TilesJs = Strip-ModuleSyntax (Read-Utf8 "js\tiles.js")
$WorldAtlasJs = Strip-ModuleSyntax (Read-Utf8 "js\world-atlas.js")
$WondersJs = Strip-ModuleSyntax (Read-Utf8 "js\wonders.js")
$CodecJs = Strip-ModuleSyntax (Read-Utf8 "js\codec.js")
$GeoHintsJs = Strip-ModuleSyntax (Read-Utf8 "js\geo-hints.js")
$AppJs = Strip-ModuleSyntax (Read-Utf8 "js\app.js")

$CombinedBundle = Escape-ClosingScript @"
(() => {
'use strict';

// === tiles.js ===
$TilesJs

// === world-atlas.js ===
$WorldAtlasJs

// === wonders.js ===
$WondersJs

// === codec.js ===
$CodecJs

// === geo-hints.js ===
$GeoHintsJs

// === app.js ===
$AppJs
})();
"@

$InlineStyleTag = "<style>`n$LeafletCss`n`n$AppCss`n</style>"
$InlineScriptsTag = "<script>`n$LeafletJs`n</script>`n<script>`n$CombinedBundle`n</script>"

$Standalone = $Html
$Standalone = $Standalone.Replace('<link rel="stylesheet" href="./vendor/leaflet.css" />', '')
$Standalone = $Standalone.Replace('<link rel="stylesheet" href="./styles.css" />', $InlineStyleTag)
$Standalone = $Standalone.Replace('<script src="./vendor/leaflet.js"></script>', '')
$Standalone = $Standalone.Replace('<script type="module" src="./js/app.js"></script>', $InlineScriptsTag)

$CnName = -join ([char[]]@(0x536B,0x661F,0x8EB2,0x732B,0x732B,0x002D,0x5355,0x6587,0x4EF6,0x7248))
$OutEn = Join-Path $DistDir "world-hide-and-seek.html"
$OutCn = Join-Path $DistDir "$CnName.html"
[System.IO.File]::WriteAllText($OutEn, $Standalone, $Utf8NoBom)
[System.IO.File]::WriteAllText($OutCn, $Standalone, $Utf8NoBom)

Get-Item $OutEn, $OutCn | Select-Object Name, Length
