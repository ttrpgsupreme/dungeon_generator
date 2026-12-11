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
$archive = Join-Path $outputDirectory ('dungeon-architect-v' + $manifest.version + '.zip')
Compress-Archive -LiteralPath $moduleDirectory -DestinationPath $archive -Force
Write-Output ('Packaged ' + $archive)
