$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
& node (Join-Path $root 'scripts\verify-payment-assets.mjs')
if($LASTEXITCODE -ne 0){throw 'Payment asset baseline changed or unavailable; review before deployment'}
$buildDir=Join-Path $root '.next\standalone'
if(!(Test-Path -LiteralPath (Join-Path $buildDir 'server.js'))){throw 'Standalone build missing'}
Copy-Item -LiteralPath (Join-Path $root 'public') -Destination $buildDir -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root '.next\static') -Destination (Join-Path $buildDir '.next') -Recurse -Force
New-Item -ItemType Directory -Force -Path (Join-Path $buildDir 'src\server'),(Join-Path $buildDir 'src\data'),(Join-Path $buildDir 'src\lib'),(Join-Path $buildDir 'scripts'),(Join-Path $buildDir 'deploy') | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'src\lib\payment-feedback.ts') -Destination (Join-Path $buildDir 'src\lib') -Force
Copy-Item -LiteralPath (Join-Path $root 'src\server\payments') -Destination (Join-Path $buildDir 'src\server') -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root 'src\data\products.json') -Destination (Join-Path $buildDir 'src\data') -Force
Copy-Item -LiteralPath (Join-Path $root 'scripts\payment-worker.ts') -Destination (Join-Path $buildDir 'scripts') -Force
Copy-Item -LiteralPath (Join-Path $root 'deploy\backup-payments.sh') -Destination (Join-Path $buildDir 'deploy') -Force
$releaseId='payments-'+(Get-Date -Format 'yyyyMMdd-HHmmss')
$opsDir=Join-Path $env:LOCALAPPDATA 'ZorvanOps'
New-Item -ItemType Directory -Force -Path $opsDir | Out-Null
$archive=Join-Path $opsDir ($releaseId+'.tar.gz')
tar -czf $archive -C $buildDir .
if($LASTEXITCODE -ne 0){throw 'Archive failed'}
$hash=(Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
@{release=$releaseId;archive=$archive;sha256=$hash}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $opsDir 'payment-release.json')
Write-Output "Packaged $releaseId SHA256=$hash"
