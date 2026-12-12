$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content -LiteralPath (Join-Path $projectRoot 'module.json') -Raw | ConvertFrom-Json
$outputDirectory = Join-Path $projectRoot 'dist'
$stagingDirectory = Join-Path $projectRoot ('tmp\package-' + [guid]::NewGuid().ToString('N'))
$moduleDirectory = Join-Path $stagingDirectory 'dungeon-architect'
New-Item -ItemType Directory -Path $outputDirectory, $moduleDirectory -Force | Out-Null
$items = @('module.json','index.html','package.json','README.md','LICENSE','Start-Dungeon-Architect.cmd','src','styles','assets','scripts','tests','docs')
foreach ($item in $items) {
  Copy-Item -LiteralPath (Join-Path $projectRoot $item) -Destination $moduleDirectory -Recurse
}
# Keep the standalone module manifest out of the full module archive.
foreach ($file in @('module.json','README.md')) {
  Remove-Item -LiteralPath (Join-Path $moduleDirectory ('src\foundry\importer\' + $file))
}
$archive = Join-Path $outputDirectory ('dungeon-architect-v' + $manifest.version + '.zip')
Compress-Archive -LiteralPath $moduleDirectory -DestinationPath $archive -Force
Write-Output ('Packaged ' + $archive)

$importSource = Join-Path $projectRoot 'src\foundry\importer'
$importManifest = Get-Content -LiteralPath (Join-Path $importSource 'module.json') -Raw | ConvertFrom-Json
$importDirectory = Join-Path $stagingDirectory 'dungeon-architect-importer'
Copy-Item -LiteralPath $importSource -Destination $importDirectory -Recurse
Copy-Item -LiteralPath (Join-Path $projectRoot 'LICENSE') -Destination $importDirectory
$importArchive = Join-Path $outputDirectory ('dungeon-architect-importer-v' + $importManifest.version + '.zip')
Compress-Archive -LiteralPath $importDirectory -DestinationPath $importArchive -Force
Write-Output ('Packaged ' + $importArchive)
