# Run from a clean checkout with Node.js and Windows PowerShell.
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if(Test-Path dist){ throw 'Use a clean checkout without dist. Existing files are never overwritten.' }
node build-edgeone.mjs
if($LASTEXITCODE){throw 'Web build failed'}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=(Get-Location).Path
$release=[regex]::Match([IO.File]::ReadAllText("$root/dist/index.html"),"const release = '([^']+)'").Groups[1].Value
if($release -notmatch '^[a-zA-Z0-9-]+$'){throw 'Invalid release'}
$out=New-Item -ItemType Directory -Path "package-$release"
$payload=Join-Path $out 'campus.zip'
$bin=New-Item -ItemType Directory -Path "$out/bin"
$exe=Join-Path $bin 'Kaiyuan.exe'
[IO.Compression.ZipFile]::CreateFromDirectory("$root/dist",$payload)
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll "/resource:$payload,campus.zip" "/out:$exe" "$PSScriptRoot\Launcher.cs"
if($LASTEXITCODE){throw 'Launcher build failed'}
$assembly=[Reflection.Assembly]::Load([IO.File]::ReadAllBytes($exe))
$stream=$assembly.GetManifestResourceStream('campus.zip')
$sha=[Security.Cryptography.SHA256]::Create()
try {
  if([BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') -ne (Get-FileHash $payload).Hash){throw 'Embedded archive mismatch'}
} finally { $stream.Dispose() }
$bundle=[IO.Compression.ZipFile]::OpenRead($payload)
try {
  $expected=@{}
  foreach($file in (Get-ChildItem dist -Recurse -File)){
    $expected[$file.FullName.Substring($root.Length+6).Replace('\','/')]=(Get-FileHash -LiteralPath $file.FullName).Hash
  }
  $count=$expected.Count
  foreach($entry in $bundle.Entries){
    $key=$entry.FullName.Replace('\','/')
    if($key.EndsWith('/')){continue}
    $source=$entry.Open()
    try{
      if([BitConverter]::ToString($sha.ComputeHash($source)).Replace('-','') -ne $expected[$key]){throw "File mismatch: $key"}
      $expected.Remove($key)
    }finally{$source.Dispose()}
  }
  if($expected.Count){throw 'Missing files'}
  Write-Output "Verified $count files for $release"
  if($env:GITHUB_OUTPUT){ "bundle=$($out.Name)/bin/" | Out-File -Append -Encoding utf8 $env:GITHUB_OUTPUT }
}finally{$bundle.Dispose();$sha.Dispose()}
Copy-Item windows/README.txt $bin
Set-Content "$bin/version.txt" $release -Encoding ASCII
[IO.Compression.ZipFile]::CreateFromDirectory($bin.FullName,"$out/Kaiyuan-Windows-x64-$release.zip")
