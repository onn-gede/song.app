$ErrorActionPreference = 'Stop'
$Receipt = Join-Path $env:LOCALAPPDATA 'SongApp\BrowserSettings\chrome-fullscreen-added.json'
if (-not (Test-Path -LiteralPath $Receipt)) {
    Write-Host 'Nu exista permisiuni adaugate de configurarea SongApp.'
    exit 0
}
$Entries = @(Get-Content -LiteralPath $Receipt -Raw | ConvertFrom-Json)
foreach ($Entry in $Entries) {
    if (Test-Path -LiteralPath $Entry.Key) {
        $Item = Get-Item -LiteralPath $Entry.Key
        if ($Item.GetValue([string]$Entry.Name) -eq $Entry.Value) {
            Remove-ItemProperty -LiteralPath $Entry.Key -Name ([string]$Entry.Name)
        }
    }
}
Remove-Item -LiteralPath $Receipt
Write-Host 'Au fost eliminate doar intrarile adaugate de SongApp si ramase nemodificate. Repornește Chrome.'
