# Assemble le paquet Windows (exécuté par GitHub Actions, PowerShell 7).
# Résultat : dist/mon-cartable-windows.zip
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $repo 'dist'
$pkg  = Join-Path $dist 'mon-cartable'
if (Test-Path $dist) { Remove-Item -Recurse -Force $dist }
New-Item -ItemType Directory -Force -Path $pkg | Out-Null

# 1. L'application (vendor/ et public/build/ ont été préparés avant), sans les outils de développement
$app = Join-Path $pkg 'app'
robocopy $repo $app /E /NFL /NDL /NJH /NJS /NP `
    /XD (Join-Path $repo '.git') (Join-Path $repo '.github') (Join-Path $repo '.claude') `
        (Join-Path $repo 'node_modules') (Join-Path $repo 'tests') (Join-Path $repo 'docker') `
        (Join-Path $repo 'prototype') (Join-Path $repo 'windows') $dist `
    /XF .env .env.backup .phpunit.result.cache compose.yaml .dockerignore phpunit.xml hot *.sqlite
if ($LASTEXITCODE -ge 8) { throw "robocopy a échoué ($LASTEXITCODE)" }
$global:LASTEXITCODE = 0
if (-not (Test-Path (Join-Path $app 'public\build\manifest.json'))) { throw 'Le front n''a pas été compilé (public/build manquant).' }
if (-not (Test-Path (Join-Path $app 'vendor\autoload.php'))) { throw 'Les dépendances PHP manquent (vendor).' }

# 2. PHP portable pour Windows, avec SQLite
$phpZip = Join-Path $dist 'php.zip'
Invoke-WebRequest -Uri 'https://windows.php.net/downloads/releases/latest/php-8.5-nts-Win32-vs17-x64-latest.zip' -OutFile $phpZip
Expand-Archive -Path $phpZip -DestinationPath (Join-Path $pkg 'php')
Remove-Item $phpZip
$ini = Get-Content (Join-Path $pkg 'php\php.ini-production') -Raw
$ini = $ini -replace ';\s*extension_dir = "ext"', 'extension_dir = "ext"'
foreach ($ext in 'curl', 'fileinfo', 'mbstring', 'openssl', 'pdo_sqlite', 'sqlite3') {
    $ini = $ini -replace ";extension=$ext\b", "extension=$ext"
}
$ini += "`r`n; Mon cartable`r`nmemory_limit = 256M`r`n"
Set-Content -Path (Join-Path $pkg 'php\php.ini') -Value $ini

# 3. Les scripts de démarrage et de mise à jour, la notice, la version
Copy-Item (Join-Path $PSScriptRoot 'Demarrer.bat'), (Join-Path $PSScriptRoot 'Mettre-a-jour.bat'), (Join-Path $PSScriptRoot 'LISEZ-MOI.txt') $pkg
Copy-Item (Join-Path $PSScriptRoot 'scripts') (Join-Path $pkg 'scripts') -Recurse
$sha = if ($env:GITHUB_SHA) { $env:GITHUB_SHA.Substring(0, 7) } else { 'local' }
Set-Content -Path (Join-Path $pkg 'VERSION.txt') -Value "version $env:GITHUB_RUN_NUMBER du $(Get-Date -Format 'dd/MM/yyyy') ($sha)"

# 4. Le zip
Push-Location $dist
tar.exe -a -c -f 'mon-cartable-windows.zip' 'mon-cartable'
if ($LASTEXITCODE -ne 0) { throw 'Création du zip impossible.' }
Pop-Location
'{0:N1} Mo' -f ((Get-Item (Join-Path $dist 'mon-cartable-windows.zip')).Length / 1MB)
