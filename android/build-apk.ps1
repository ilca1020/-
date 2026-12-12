param(
  [string]$SdkRoot = $(if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }),
  [string]$KeystorePath = "",
  [string]$KeystorePass = $(if ($env:KEYSTORE_PASS) { $env:KEYSTORE_PASS } else { "" }),
  [string]$KeyAlias = $(if ($env:KEY_ALIAS) { $env:KEY_ALIAS } else { "orbitkey" })
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$AndroidDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $AndroidDir
$DistDir = Join-Path $ProjectRoot "dist"
$BuildDir = Join-Path $SdkRoot "apk-build-work"

if (Test-Path $BuildDir) { Remove-Item $BuildDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $BuildDir, $DistDir | Out-Null

$JavaExe = if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) { "$env:JAVA_HOME\bin\java.exe" } else { (Get-Command java).Source }
$JavacExe = if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\javac.exe")) { "$env:JAVA_HOME\bin\javac.exe" } else { (Get-Command javac).Source }
$KeytoolExe = Join-Path (Split-Path -Parent $JavaExe) "keytool.exe"

$Aapt2 = (Get-ChildItem $SdkRoot -Recurse -Filter "aapt2.exe" | Select-Object -First 1).FullName
$ZipAlign = (Get-ChildItem $SdkRoot -Recurse -Filter "zipalign.exe" | Select-Object -First 1).FullName
$ModernR8 = Join-Path $SdkRoot "r8-8.7.18.jar"
$D8Jar = if (Test-Path $ModernR8) { $ModernR8 } else { (Get-ChildItem $SdkRoot -Recurse -Filter "d8.jar" | Select-Object -First 1).FullName }
$ApkSignerJar = (Get-ChildItem $SdkRoot -Recurse -Filter "apksigner.jar" | Select-Object -First 1).FullName
$AndroidJar = (Get-ChildItem $SdkRoot -Recurse -Filter "android.jar" | Select-Object -First 1).FullName

Write-Host "[1/6] Staging web game assets into assets/www..."
$AssetsRoot = Join-Path $BuildDir "assets"
$WwwDir = Join-Path $AssetsRoot "www"
New-Item -ItemType Directory -Force -Path "$WwwDir\js", "$WwwDir\vendor" | Out-Null

Copy-Item (Join-Path $ProjectRoot "index.html") "$WwwDir\index.html" -Force
Copy-Item (Join-Path $ProjectRoot "styles.css") "$WwwDir\styles.css" -Force
Copy-Item (Join-Path $ProjectRoot "js\*.js") "$WwwDir\js\" -Force
Copy-Item (Join-Path $ProjectRoot "vendor\*") "$WwwDir\vendor\" -Force

Write-Host "[2/6] Compiling and linking Android resources with aapt2..."
$ResZip = Join-Path $BuildDir "res.zip"
$UnalignedApk = Join-Path $BuildDir "unsigned.unaligned.apk"
$GenDir = Join-Path $BuildDir "gen"
New-Item -ItemType Directory -Force -Path $GenDir | Out-Null

& $Aapt2 compile --dir (Join-Path $AndroidDir "res") -o $ResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

& $Aapt2 link `
  -I $AndroidJar `
  --manifest (Join-Path $AndroidDir "AndroidManifest.xml") `
  --java $GenDir `
  --auto-add-overlay `
  -o $UnalignedApk `
  $ResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Host "[3/6] Compiling Java sources (MainActivity + R.java)..."
$ClassesDir = Join-Path $BuildDir "classes"
New-Item -ItemType Directory -Force -Path $ClassesDir | Out-Null

$JavaSources = @()
$JavaSources += (Get-ChildItem $GenDir -Recurse -Filter "*.java").FullName
$JavaSources += (Get-ChildItem (Join-Path $AndroidDir "src") -Recurse -Filter "*.java").FullName

& $JavacExe --release 11 -encoding UTF-8 -cp $AndroidJar -d $ClassesDir $JavaSources
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Host "[4/6] Converting JVM bytecode to Dalvik DEX (min-api 24)..."
$DexDir = Join-Path $BuildDir "dex"
New-Item -ItemType Directory -Force -Path $DexDir | Out-Null
$ClassFiles = (Get-ChildItem $ClassesDir -Recurse -Filter "*.class").FullName

& $JavaExe -cp $D8Jar com.android.tools.r8.D8 --lib $AndroidJar --min-api 24 --output $DexDir $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 dexing failed" }

$DexFile = Join-Path $DexDir "classes.dex"
if (-not (Test-Path $DexFile)) { throw "classes.dex not generated" }

# Inject classes.dex and POSIX-slashed assets/www/* into APK without altering uncompressed resources.arsc
$Zip = [System.IO.Compression.ZipFile]::Open($UnalignedApk, [System.IO.Compression.ZipArchiveMode]::Update)
try {
  $Existing = $Zip.GetEntry("classes.dex")
  if ($Existing) { $Existing.Delete() }
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
    $Zip,
    $DexFile,
    "classes.dex",
    [System.IO.Compression.CompressionLevel]::Optimal
  ) | Out-Null

  $AssetFiles = Get-ChildItem $AssetsRoot -Recurse -File
  foreach ($Af in $AssetFiles) {
    $Rel = $Af.FullName.Substring($AssetsRoot.Length).TrimStart('\', '/') -replace '\\', '/'
    $EntryName = "assets/$Rel"
    $OldEntry = $Zip.GetEntry($EntryName)
    if ($OldEntry) { $OldEntry.Delete() }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $Zip,
      $Af.FullName,
      $EntryName,
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $Zip.Dispose()
}

Write-Host "[5/6] Page-aligning APK with zipalign..."
$AlignedApk = Join-Path $BuildDir "unsigned.aligned.apk"
& $ZipAlign -p -f 4 $UnalignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Host "[6/6] Signing APK (v1 + v2 + v3 schemes) and verifying..."
$Keystore = if ($KeystorePath) { $KeystorePath } else { Join-Path $AndroidDir "release.p12" }
if (-not $KeystorePass) {
  throw "Please supply -KeystorePass or set `$env:KEYSTORE_PASS before signing."
}
if (-not (Test-Path $Keystore)) {
  & $KeytoolExe -genkeypair -keystore $Keystore -storetype PKCS12 -alias $KeyAlias -keyalg RSA -keysize 2048 -validity 10000 -storepass $KeystorePass -keypass $KeystorePass -dname "CN=SatelliteHideAndSeek, O=OrbitGame, C=CN"
}
Get-ChildItem $DistDir -Filter "*.apk" -ErrorAction SilentlyContinue | Remove-Item -Force
$CnTitle = -join ([char[]]@(0x536B,0x661F,0x8EB2,0x732B,0x732B))
$OutApkCn = Join-Path $DistDir "$CnTitle-v1.2.0.apk"
$OutApkEn = Join-Path $DistDir "world-hide-and-seek-v1.2.0.apk"

& $JavaExe -jar $ApkSignerJar sign `
  --ks $Keystore `
  --ks-pass "pass:$KeystorePass" `
  --key-pass "pass:$KeystorePass" `
  --v1-signing-enabled true `
  --v2-signing-enabled true `
  --v3-signing-enabled true `
  --out $OutApkCn `
  $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

Copy-Item $OutApkCn $OutApkEn -Force

& $JavaExe -jar $ApkSignerJar verify --verbose $OutApkCn
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

Get-ChildItem $DistDir -Filter "*.apk" | Select-Object Name, Length, FullName
