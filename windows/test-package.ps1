# Essaie le paquet comme chez l'utilisateur (exécuté par GitHub Actions) :
# décompresser, démarrer, ouvrir la page, créer un profil, mettre à jour, vérifier que le profil est toujours là.
$ErrorActionPreference = 'Stop'
$zip  = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist\mon-cartable-windows.zip'
$test = Join-Path $env:RUNNER_TEMP 'essai'
if (Test-Path $test) { Remove-Item -Recurse -Force $test }
Expand-Archive -Path $zip -DestinationPath $test
$root = Join-Path $test 'mon-cartable'
$php  = Join-Path $root 'php\php.exe'
$port = 8123

function Demarrer {
    $script:server = Start-Process powershell.exe -PassThru -WindowStyle Hidden -ArgumentList @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $root 'scripts\demarrer.ps1'), '-NoBrowser', '-Port', $port)
    for ($i = 0; $i -lt 60; $i++) {
        try {
            $r = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port/" -TimeoutSec 2
            if ($r.StatusCode -eq 200 -and $r.Content -match 'Profiles') { return }
        } catch { }
        Start-Sleep -Seconds 1
    }
    throw 'L''application ne répond pas.'
}
function Arreter {
    Stop-Process -Id $script:server.Id -Force -ErrorAction SilentlyContinue
    Get-Process php -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 2
}
function CompterProfils {
    Push-Location (Join-Path $root 'app')
    $n = (& $php artisan tinker --execute 'echo App\Models\Profile::count();' | Select-Object -Last 1).Trim()
    Pop-Location
    return $n
}

Write-Host '1. Premier démarrage'
Demarrer
if (-not (Test-Path (Join-Path $root 'donnees\database.sqlite'))) { throw 'Base de données non créée.' }
Push-Location (Join-Path $root 'app')
& $php artisan tinker --execute 'App\Models\Profile::create(["name" => "Essai", "avatar" => "A", "color" => "#3B82F6"]);' | Out-Null
Pop-Location
Arreter

Write-Host '2. Mise à jour (avec le même paquet)'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'scripts\mettre-a-jour.ps1') -ZipPath $zip
if ($LASTEXITCODE -ne 0) { throw 'La mise à jour a échoué.' }

Write-Host '3. Redémarrage : le profil doit être conservé'
Demarrer
$n = CompterProfils
Arreter
if ($n -ne '1') { throw "Le profil a été perdu pendant la mise à jour ($n profil)." }
Write-Host 'Paquet OK : démarrage, mise à jour et conservation des données.' -ForegroundColor Green
