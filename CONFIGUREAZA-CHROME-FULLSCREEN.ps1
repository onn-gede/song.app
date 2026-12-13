$ErrorActionPreference = 'Stop'
# Permite fullscreen automat si pop-up NUMAI pentru cele trei origini SongApp.
# Pastreaza politicile existente. Nu inchide Chrome si nu schimba alte setari.
$Root = 'HKCU:\Software\Policies\Google\Chrome'
$Origins = @('http://localhost:3000', 'http://127.0.0.1:3000', 'https://songappbcb.netlify.app')
$Folder = Join-Path $env:LOCALAPPDATA 'SongApp\BrowserSettings'
$Receipt = Join-Path $Folder 'chrome-fullscreen-added.json'
New-Item -ItemType Directory -Path $Folder -Force | Out-Null
$Entries = @()
if (Test-Path -LiteralPath $Receipt) {
    $Entries = @(Get-Content -LiteralPath $Receipt -Raw | ConvertFrom-Json)
}
foreach ($Policy in @('AutomaticFullscreenAllowedForUrls', 'PopupsAllowedForUrls')) {
    $Key = Join-Path $Root $Policy
    if (-not (Test-Path -LiteralPath $Key)) { New-Item -Path $Key -Force | Out-Null }
    foreach ($Origin in $Origins) {
        $Item = Get-Item -LiteralPath $Key
        $Exists = @($Item.GetValueNames() | Where-Object { $Item.GetValue($_) -eq $Origin }).Count -gt 0
        if ($Exists) { continue }
        $Index = 1
        while ($Item.GetValueNames() -contains [string]$Index) { $Index++ }
        $Entries += [pscustomobject]@{ Key = $Key; Name = [string]$Index; Value = $Origin }
        # Salveaza evidenta inainte de scriere, pentru a putea reveni si dupa o intrerupere.
        [System.IO.File]::WriteAllText($Receipt, (ConvertTo-Json -InputObject @($Entries) -Depth 4), [System.Text.UTF8Encoding]::new($true))
        New-ItemProperty -Path $Key -Name ([string]$Index) -Value $Origin -PropertyType String -Force | Out-Null
        if ((Get-Item -LiteralPath $Key).GetValue([string]$Index) -ne $Origin) {
            throw "Nu s-a confirmat politica Chrome: $Policy"
        }
    }
}
Write-Host 'Permisiuni configurate numai pentru SongApp, in contul Windows curent.'
Write-Host 'Inchide complet Chrome si reporneste-l. Nu apasa doar Refresh.'
Write-Host 'Daca este necesar: chrome://policy -> Reload policies; verifica politicile AutomaticFullscreenAllowedForUrls si PopupsAllowedForUrls.'
Write-Host 'La primul Prezinta, permite si administrarea ecranelor. Windows: Win+P -> Extindere.'
Write-Host 'Chrome poate afisa Managed by your organization deoarece folosim politici locale explicite.'
Write-Host "Evidenta pentru revenire: $Receipt"
