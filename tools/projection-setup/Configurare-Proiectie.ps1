param(
    [ValidateSet('Wizard', 'Apply', 'Restore')][string]$Mode = 'Wizard',
    [string]$TargetSid = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$Origins = @('http://localhost:3000', 'http://127.0.0.1:3000', 'https://songappbcb.netlify.app')
$Policies = @('AutomaticFullscreenAllowedForUrls', 'PopupsAllowedForUrls')

function Get-Roots([string]$Sid) {
    if ($Sid -notmatch '^S-1-(5-21|12-1)-[0-9-]+$') { throw 'Contul Windows nu are un identificator acceptat.' }
    $Hive = "Registry::HKEY_USERS\$Sid"
    if (-not (Test-Path -LiteralPath $Hive)) { throw 'Profilul utilizatorului initial nu este incarcat. Porneste asistentul din contul care foloseste SongApp.' }
    return @{ Policy = "$Hive\Software\Policies\Google\Chrome"; Receipt = "$Hive\Software\SongApp\ProjectionSetup" }
}
function Save-Entries($Root, $Entries) {
    if (-not (Test-Path -LiteralPath $Root)) { New-Item -Path $Root -Force | Out-Null }
    $Json = ConvertTo-Json -InputObject @($Entries) -Depth 4
    New-ItemProperty -Path $Root -Name 'AddedPolicies' -Value $Json -PropertyType String -Force | Out-Null
}
function Invoke-Changes([string]$Action, [string]$Sid) {
    $Roots = Get-Roots $Sid
    $Entries = @()
    if (Test-Path -LiteralPath $Roots.Receipt) {
        $Json = (Get-Item -LiteralPath $Roots.Receipt).GetValue('AddedPolicies')
        if ($Json) { $Entries = @(ConvertFrom-Json -InputObject $Json) }
    }
    # Evidenta nu poate autoriza modificarea altor politici, site-uri sau valori.
    foreach ($Entry in $Entries) {
        if ($Policies -notcontains $Entry.Policy -or $Origins -notcontains $Entry.Value -or [string]$Entry.Name -notmatch '^[1-9][0-9]*$') {
            throw 'Evidenta configurarii este invalida. Nu s-a modificat registrul.'
        }
    }
    if ($Action -eq 'Restore') {
        foreach ($Entry in $Entries) {
            $Key = Join-Path $Roots.Policy $Entry.Policy
            if (Test-Path -LiteralPath $Key) {
                $Item = Get-Item -LiteralPath $Key
                if ($Item.GetValue([string]$Entry.Name) -eq $Entry.Value) {
                    Remove-ItemProperty -LiteralPath $Key -Name ([string]$Entry.Name)
                }
            }
        }
        # Pastram evidenta pana la terminarea tuturor stergerilor; reluarea este sigura.
        if (Test-Path -LiteralPath $Roots.Receipt) {
            Remove-ItemProperty -LiteralPath $Roots.Receipt -Name 'AddedPolicies' -ErrorAction SilentlyContinue
        }
        return
    }
    foreach ($Policy in $Policies) {
        $Key = Join-Path $Roots.Policy $Policy
        if (-not (Test-Path -LiteralPath $Key)) { New-Item -Path $Key -Force | Out-Null }
        foreach ($Origin in $Origins) {
            $Item = Get-Item -LiteralPath $Key
            $Names = @($Item.GetValueNames())
            if (@($Names | Where-Object { $Item.GetValue($_) -eq $Origin }).Count -gt 0) { continue }
            $Index = 1
            while ($Names -contains [string]$Index) { $Index++ }
            $Entries += [pscustomobject]@{ Policy = $Policy; Name = [string]$Index; Value = $Origin }
            Save-Entries $Roots.Receipt $Entries
            # Fara -Force: nu suprascriem o valoare creata intre timp de alt administrator.
            New-ItemProperty -Path $Key -Name ([string]$Index) -Value $Origin -PropertyType String | Out-Null
            if ((Get-Item -LiteralPath $Key).GetValue([string]$Index) -ne $Origin) { throw "Nu s-a confirmat politica $Policy." }
        }
    }
}
if ($Mode -ne 'Wizard') {
    try {
        $Identity = [Security.Principal.WindowsIdentity]::GetCurrent()
        $Principal = New-Object Security.Principal.WindowsPrincipal($Identity)
        if (-not $Principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Este necesara confirmarea de administrator Windows.' }
        Invoke-Changes $Mode $TargetSid
        exit 0
    } catch {
        [System.Windows.Forms.MessageBox]::Show("Configurarea nu a fost finalizată.`r`n`r`n$($_.Exception.Message)`r`n`r`nNu schimba manual drepturile din registru. Cere ajutor administratorului PC-ului.", 'SongApp - configurare proiecție', 'OK', 'Error') | Out-Null
        exit 1
    }
}

[System.Windows.Forms.Application]::EnableVisualStyles()
$OriginalIdentity = [Security.Principal.WindowsIdentity]::GetCurrent()
$OriginalSid = $OriginalIdentity.User.Value
$OriginalAccount = $OriginalIdentity.Name
$script:Step = 0
$Form = New-Object System.Windows.Forms.Form
$Form.Text = 'SongApp · Configurare proiecție'
$Form.Size = New-Object System.Drawing.Size(760, 630)
$Form.MinimumSize = New-Object System.Drawing.Size(720, 600)
$Form.StartPosition = 'CenterScreen'
$Form.AutoScaleMode = 'Font'
$Form.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$Layout = New-Object System.Windows.Forms.TableLayoutPanel
$Layout.Dock = 'Fill'
$Layout.Padding = New-Object System.Windows.Forms.Padding(22)
$Layout.ColumnCount = 1
$Layout.RowCount = 4
$Layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Absolute', 65))) | Out-Null
$Layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Percent', 100))) | Out-Null
$Layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Absolute', 72))) | Out-Null
$Layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Absolute', 55))) | Out-Null
$Form.Controls.Add($Layout)
$Heading = New-Object System.Windows.Forms.Label
$Heading.Dock = 'Fill'
$Heading.Font = New-Object System.Drawing.Font('Segoe UI', 17, [System.Drawing.FontStyle]::Bold)
$Body = New-Object System.Windows.Forms.Label
$Body.Dock = 'Fill'
$Status = New-Object System.Windows.Forms.Label
$Status.Dock = 'Fill'
$Status.ForeColor = [System.Drawing.Color]::DarkGreen
$Buttons = New-Object System.Windows.Forms.FlowLayoutPanel
$Buttons.Dock = 'Fill'
$Buttons.FlowDirection = 'RightToLeft'
$Buttons.WrapContents = $false
$Next = New-Object System.Windows.Forms.Button
$Next.Size = New-Object System.Drawing.Size(150, 42)
$Back = New-Object System.Windows.Forms.Button
$Back.Size = New-Object System.Drawing.Size(100, 42)
$Back.Text = 'Înapoi'
$Restore = New-Object System.Windows.Forms.Button
$Restore.Size = New-Object System.Drawing.Size(205, 42)
$Restore.Text = 'Anulează configurarea'
$Buttons.Controls.AddRange(@($Next, $Back, $Restore))
$Layout.Controls.Add($Heading, 0, 0)
$Layout.Controls.Add($Body, 0, 1)
$Layout.Controls.Add($Status, 0, 2)
$Layout.Controls.Add($Buttons, 0, 3)

function Show-Step {
    $Back.Enabled = $script:Step -gt 0 -and $script:Step -lt 3
    $Next.Text = if ($script:Step -eq 2) { 'Configurează' } elseif ($script:Step -eq 3) { 'Închide' } else { 'Înainte' }
    switch ($script:Step) {
        0 {
            $Heading.Text = '1. Proiecție fără bare de browser'
            $Body.Text = "Acest asistent configurează Chrome pentru proiecție automată în SongApp.`r`n`r`nSe rulează o singură dată pe fiecare PC folosit la proiecție, în contul Windows care va folosi aplicația.`r`n`r`nNu instalează servicii sau Node.js. Nu modifică aplicația, versurile ori baza de date.`r`n`r`nContul pentru care se aplică permisiunile:`r`n$OriginalAccount`r`n`r`nConfigurarea poate fi anulată din butonul de mai jos."
        }
        1 {
            $Heading.Text = '2. Pregătește calculatorul'
            $Paths = @("$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe")
            $Found = @($Paths | Where-Object { Test-Path -LiteralPath $_ }).Count -gt 0
            $ChromeInfo = if ($Found) { 'Chrome a fost găsit pe acest PC.' } else { 'Chrome nu a fost găsit în locațiile uzuale. Instalează-l de la https://www.google.com/chrome/ dacă lipsește.' }
            $Body.Text = "$ChromeInfo`r`n`r`n1. Conectează proiectorul sau al doilea ecran.`r`n2. Apasă Win+P și alege Extindere.`r`n3. După configurare, închide complet Chrome și redeschide SongApp.`r`n`r`nPoți continua configurarea chiar dacă proiectorul nu este conectat acum. Testul ecranelor se face ulterior în SongApp."
        }
        2 {
            $Heading.Text = '3. Permite proiecția SongApp'
            $Body.Text = "Butonul Configurează va cere confirmarea Windows de administrator.`r`n`r`nSe adaugă doar permisiuni de fullscreen automat și ferestre pop-up pentru:`r`n`r`nhttps://songappbcb.netlify.app`r`nhttp://localhost:3000`r`nhttp://127.0.0.1:3000`r`n`r`nPermisiunile sunt pentru contul $OriginalAccount, chiar dacă un alt administrator confirmă cererea Windows.`r`n`r`nValorile existente sunt păstrate. Politicile de blocare ale organizației nu sunt eliminate. Chrome poate afișa «Gestionat de organizația dvs.» din cauza acestor politici locale."
        }
        3 {
            $Heading.Text = '4. Configurarea a fost salvată'
            $Body.Text = "Repornește complet Chrome.`r`n`r`nÎn SongApp: Setări → Configurare proiecție → Ecrane → Test proiecție.`r`n`r`nPermite administrarea ecranelor dacă Chrome întreabă.`r`n`r`nTestul trebuie să afișeze Fullscreen confirmat. Verifică și că imaginea este pe ecranul dorit.`r`n`r`nShift+F5 = slide integral`r`nShift+F6 = versuri 2×2`r`n`r`nDacă testul este refuzat, verifică cele două politici în chrome://policy. O politică impusă de organizație poate avea prioritate."
        }
    }
}
function Run-Worker([string]$Action) {
    $Next.Enabled = $false
    $Back.Enabled = $false
    $Restore.Enabled = $false
    $Form.UseWaitCursor = $true
    $Status.ForeColor = [System.Drawing.Color]::DarkGreen
    $Status.Text = 'Aștept confirmarea Windows…'
    try {
        # SID-ul vine din procesul inițial, nu din contul administratorului care confirmă UAC.
        $Arguments = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -Mode {1} -TargetSid "{2}"' -f $PSCommandPath, $Action, $OriginalSid
        $Process = Start-Process -FilePath "$PSHOME\powershell.exe" -ArgumentList $Arguments -Verb RunAs -Wait -PassThru
        if ($Process.ExitCode -ne 0) { throw 'Configurarea nu a fost finalizată. Vezi mesajul Windows afișat.' }
        $Status.Text = if ($Action -eq 'Apply') { 'Permisiunile au fost salvate. Fullscreen se confirmă prin testul din SongApp.' } else { 'Au fost eliminate doar permisiunile adăugate de acest asistent și rămase nemodificate. Repornește Chrome.' }
        return $true
    } catch {
        $Status.ForeColor = [System.Drawing.Color]::DarkRed
        $Status.Text = 'Operațiunea a fost anulată sau refuzată. Nu s-a confirmat configurarea.'
        return $false
    } finally {
        $Form.UseWaitCursor = $false
        $Next.Enabled = $true
        $Restore.Enabled = $true
        Show-Step
    }
}
$Back.Add_Click({ if ($script:Step -gt 0) { $script:Step--; Show-Step } })
$Next.Add_Click({
    if ($script:Step -eq 3) { $Form.Close(); return }
    if ($script:Step -eq 2) {
        if (-not (Run-Worker 'Apply')) { return }
    }
    $script:Step++
    Show-Step
})
$Restore.Add_Click({
    $Answer = [System.Windows.Forms.MessageBox]::Show('Eliminăm doar permisiunile adăugate de acest asistent pentru acest cont Windows?', 'SongApp · Anulare configurare', 'YesNo', 'Question')
    if ($Answer -eq [System.Windows.Forms.DialogResult]::Yes) {
        if (Run-Worker 'Restore') { $script:Step = 0; Show-Step }
    }
})
Show-Step
[void]$Form.ShowDialog()
