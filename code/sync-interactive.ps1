$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'prototype'
$destination = Join-Path $root 'code/scene'
$media = Join-Path $root 'assets/media/home/books'
$runtimeFiles = @(
    'prototype.css'
    'prototype.js'
    'table-audio.js'
    'book-prints.js'
    'card-art.js'
    'cabin-mesh.js'
    'cabin-view.js'
    'ghost-idle.js'
    'golden-veil.js'
    'skin-mirror.js'
    'portrait-light.js'
)

foreach ($file in (@('index.html') + $runtimeFiles)) {
    if (-not (Test-Path -LiteralPath (Join-Path $source $file) -PathType Leaf)) {
        throw "Missing runtime file: prototype/$file"
    }
}

# Keep the double-click HTML preview in step with the editable PNG sources.
$pngs = [ordered]@{}
foreach ($name in @('bloodborne', 'nightreign')) {
    $pngs[$name] = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $media "$name.png")))
}
$loader = Join-Path $source 'book-prints.js'
$code = [IO.File]::ReadAllText($loader)
$code = $code -replace '(?m)^const offlineBookPNGs = [^;]+;', ('const offlineBookPNGs = ' + ($pngs | ConvertTo-Json -Compress) + ';')
[IO.File]::WriteAllText($loader, $code, [Text.UTF8Encoding]::new($false))

$entry = [IO.File]::ReadAllText((Join-Path $source 'index.html')).Replace('../code/', './')
foreach ($file in $runtimeFiles) {
    $entry = $entry.Replace(('"' + $file + '?'), ('"./scene/' + $file + '?'))
    $entry = $entry.Replace(('"' + $file + '"'), ('"./scene/' + $file + '"'))
    $target = Join-Path $destination $file
    [void][System.IO.Directory]::CreateDirectory((Split-Path -Parent $target))
    Copy-Item -LiteralPath (Join-Path $source $file) -Destination $target
}
[IO.File]::WriteAllText((Join-Path $root 'code/scene.html'), $entry, [Text.UTF8Encoding]::new($false))
Write-Output "Synced the scene entry and $($runtimeFiles.Count) runtime files."
