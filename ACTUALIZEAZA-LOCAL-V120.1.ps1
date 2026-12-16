$ErrorActionPreference = 'Stop'
$ProjectRoot = 'D:\Apps\song.app'
$SourceRoot = $PSScriptRoot

if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot 'package.json'))) {
    throw 'Folderul D:\Apps\song.app nu contine aplicatia.'
}
if ($SourceRoot -eq $ProjectRoot) {
    throw 'Ruleaza scriptul din arhiva extrasa temporar, nu din folderul aplicatiei.'
}

$BackupRoot = Join-Path 'D:\Apps\SongApp-Backups' ('inainte-v120.1-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
Write-Host 'Aceasta versiune necesita UPDATE-V120.sql aplicat in proiectul Supabase SongApp.'
Write-Host 'Scriptul actualizeaza doar fisierele locale; nu executa SQL si nu publica aplicatia.'
$Files = @(Get-ChildItem -LiteralPath $SourceRoot -Recurse -File -Force)
foreach ($File in $Files) {
    $Relative = $File.FullName.Substring($SourceRoot.Length).TrimStart('\')
    $Target = Join-Path $ProjectRoot $Relative
    if (Test-Path -LiteralPath $Target -PathType Leaf) {
        $BackupFile = Join-Path $BackupRoot $Relative
        New-Item -ItemType Directory -Path (Split-Path $BackupFile -Parent) -Force | Out-Null
        Copy-Item -LiteralPath $Target -Destination $BackupFile -Force
    }
}
Write-Host "Backup surse: $BackupRoot"

foreach ($File in $Files) {
    $Relative = $File.FullName.Substring($SourceRoot.Length).TrimStart('\')
    $Target = Join-Path $ProjectRoot $Relative
    New-Item -ItemType Directory -Path (Split-Path $Target -Parent) -Force | Out-Null
    Copy-Item -LiteralPath $File.FullName -Destination $Target -Force
}

Set-Location $ProjectRoot
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Instalarea dependintelor a esuat.' }
npm run validate
if ($LASTEXITCODE -ne 0) { throw 'Validarea a esuat. Trimite erorile afisate.' }
Write-Host 'Validare reusita. Pornire locala: http://localhost:3000'
npm run local
