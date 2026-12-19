# Mon cartable - mise à jour : télécharge la dernière version publiée sur GitHub.
# Le dossier « donnees » (profils et résultats des enfants) n'est jamais modifié.
param(
    [string]$ZipPath,     # pour les tests : utiliser ce fichier au lieu de le télécharger
    [int]$Port = 8000
)
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$url  = 'https://github.com/RedouanTayaa/mon-cartable/releases/latest/download/mon-cartable-windows.zip'

Write-Host ''
Write-Host '  Mon cartable - mise à jour' -ForegroundColor Cyan
Write-Host ''

if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host '  Fermez d''abord la fenêtre « Mon cartable », puis relancez la mise à jour.' -ForegroundColor Yellow
    exit 1
}

$tmp = Join-Path $env:TEMP ('mon-cartable-maj-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
    if (-not $ZipPath) {
        Write-Host '  Téléchargement de la dernière version...'
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $ProgressPreference = 'SilentlyContinue'   # beaucoup plus rapide
        $ZipPath = Join-Path $tmp 'mon-cartable.zip'
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $ZipPath
    }

    Write-Host '  Décompression...'
    Expand-Archive -Path $ZipPath -DestinationPath $tmp -Force
    $new = Join-Path $tmp 'mon-cartable'
    if (-not (Test-Path (Join-Path $new 'app\artisan'))) { throw 'Le fichier téléchargé est incomplet.' }

    $avant = (Get-Content (Join-Path $root 'VERSION.txt') -ErrorAction SilentlyContinue) -join ''
    $apres = (Get-Content (Join-Path $new 'VERSION.txt')) -join ''

    Write-Host '  Installation...'
    foreach ($dir in 'app', 'php', 'scripts') {
        $target = Join-Path $root $dir
        if (Test-Path $target) { Remove-Item -Recurse -Force $target }
        Move-Item (Join-Path $new $dir) $target
    }
    foreach ($file in 'Demarrer.bat', 'Mettre-a-jour.bat', 'LISEZ-MOI.txt', 'VERSION.txt') {
        Copy-Item (Join-Path $new $file) (Join-Path $root $file) -Force
    }

    Write-Host ''
    Write-Host "  Mise à jour terminée !  $avant  ->  $apres" -ForegroundColor Green
    Write-Host '  Les profils et les résultats des enfants sont conservés.'
    Write-Host '  Vous pouvez relancer « Demarrer ».'
}
catch {
    Write-Host ''
    Write-Host "  La mise à jour a échoué : $($_.Exception.Message)" -ForegroundColor Red
    Write-Host '  Vérifiez la connexion Internet et réessayez. Les données des enfants n''ont pas été touchées.'
    exit 1
}
finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
