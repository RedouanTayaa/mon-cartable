# Mon cartable - démarrage sous Windows (sans Docker, PHP est fourni dans le dossier « php »)
param(
    [switch]$NoBrowser,   # pour les tests : ne pas ouvrir le navigateur
    [int]$Port = 8000
)
$ErrorActionPreference = 'Stop'

$root    = Split-Path -Parent $PSScriptRoot
$php     = Join-Path $root 'php\php.exe'
$app     = Join-Path $root 'app'
$data    = Join-Path $root 'donnees'          # profils et résultats : jamais touché par les mises à jour
$db      = Join-Path $data 'database.sqlite'
$envFile = Join-Path $data '.env'
$url     = "http://127.0.0.1:$Port"

Write-Host ''
Write-Host '  Mon cartable - révisions de CP' -ForegroundColor Cyan
Write-Host ''

if (-not (Test-Path $php)) { throw "PHP est introuvable ($php). Le dossier est-il complet ?" }

# Déjà ouvert ? On montre simplement la page.
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "  Mon cartable est déjà ouvert : $url"
    if (-not $NoBrowser) { Start-Process $url }
    exit 0
}

New-Item -ItemType Directory -Force -Path $data | Out-Null

# Première fois : la base de données et les réglages propres à ce PC
if (-not (Test-Path $db)) { New-Item -ItemType File -Path $db | Out-Null }
if (-not (Test-Path $envFile)) {
    Write-Host '  Première ouverture : préparation...'
    Push-Location $app
    $key = (& $php artisan key:generate --show | Select-Object -Last 1).Trim()
    Pop-Location
    $content = Get-Content (Join-Path $app '.env.example') -Raw
    $content = $content -replace '(?m)^APP_ENV=.*$', 'APP_ENV=production'
    $content = $content -replace '(?m)^APP_DEBUG=.*$', 'APP_DEBUG=false'
    $content = $content -replace '(?m)^APP_KEY=.*$', "APP_KEY=$key"
    $content = $content -replace '(?m)^APP_URL=.*$', "APP_URL=$url"
    $content = $content -replace '(?m)^LOG_LEVEL=.*$', 'LOG_LEVEL=warning'
    $content = $content -replace '(?m)^DB_CONNECTION=.*$', "DB_CONNECTION=sqlite`nDB_DATABASE=`"$($db -replace '\\', '/')`""
    # UTF-8 sans BOM (un BOM casserait la première ligne du fichier .env)
    [System.IO.File]::WriteAllText($envFile, $content, (New-Object System.Text.UTF8Encoding $false))
}
Copy-Item $envFile (Join-Path $app '.env') -Force

Set-Location $app
& $php artisan migrate --force | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'La base de données n''a pas pu être préparée.' }

# Le navigateur s'ouvre dès que l'application répond
if (-not $NoBrowser) {
    Start-Job -ArgumentList $url -ScriptBlock {
        param($u)
        for ($i = 0; $i -lt 60; $i++) {
            try { Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep -Milliseconds 500 }
        }
        Start-Process $u
    } | Out-Null
}

Write-Host "  Mon cartable est ouvert dans le navigateur : $url" -ForegroundColor Green
Write-Host '  Laissez cette fenêtre ouverte pendant que les enfants jouent.'
Write-Host '  Pour arrêter Mon cartable, fermez cette fenêtre.'
Write-Host ''
& $php artisan serve --host=127.0.0.1 --port=$Port --no-reload
