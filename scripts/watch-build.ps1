[CmdletBinding()]
param(
    [string]$ProjectRoot = '',
    [ValidateRange(0, 86400)]
    [int]$RunForSeconds = 0
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    $ProjectRoot = Split-Path -Parent $PSScriptRoot
}

$script:ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot).TrimEnd('\', '/')
$script:ConfigPath = Join-Path $script:ProjectRoot 'scripts\build-monitor.config.json'
$script:ManifestPath = Join-Path $script:ProjectRoot 'app\config\build-manifest.json'
$script:BuildDirectory = Join-Path $script:ProjectRoot 'storage\build'
$script:FileStatePath = Join-Path $script:BuildDirectory 'file-state.json'
$script:MonitorStatePath = Join-Path $script:BuildDirectory 'monitor-state.json'
$script:LogPath = Join-Path $script:ProjectRoot 'storage\logs\build-monitor.log'
$script:ManifestBackupPath = Join-Path $script:BuildDirectory 'backups\build-manifest.previous.json'
$script:Config = Get-Content -LiteralPath $script:ConfigPath -Raw | ConvertFrom-Json
$script:PendingFiles = [hashtable]::Synchronized(@{})
$script:SourceIdentifiers = @()
$script:Watcher = $null
$script:Mutex = $null
$script:DeferredPaths = @{}

if (!(Test-Path -LiteralPath $script:ManifestPath -PathType Leaf)) {
    throw 'The centralized build manifest was not found.'
}

if (
    [int]$script:Config.debounce_milliseconds -lt 100 -or
    [int]$script:Config.reconciliation_seconds -lt 1 -or
    [int]$script:Config.heartbeat_seconds -lt 1 -or
    [string]$script:Config.synced_environment_file -ne '.env' -or
    [string]$script:Config.synced_environment_key -ne 'APP_VERSION'
) {
    throw 'Build monitor timing values in scripts/build-monitor.config.json are invalid.'
}

$script:VersionBump = [string]$script:Config.version_bump
if (!$script:VersionBump) {
    $script:VersionBump = 'patch'
}
if ($script:VersionBump -notin @('major', 'minor', 'patch')) {
    throw 'version_bump in scripts/build-monitor.config.json must be major, minor, or patch.'
}

function Get-NextSemanticVersion {
    param([string]$Version)

    if ($Version -notmatch '^(\d+)\.(\d+)\.(\d+)(?:-[A-Za-z0-9.-]+)?$') {
        throw 'The build manifest version must use major.minor.patch format.'
    }

    $major = [int]$Matches[1]
    $minor = [int]$Matches[2]
    $patch = [int]$Matches[3]

    switch ($script:VersionBump) {
        'major' {
            $major++
            $minor = 0
            $patch = 0
        }
        'minor' {
            $minor++
            $patch = 0
        }
        'patch' {
            $patch++
        }
    }

    return '{0}.{1}.{2}' -f $major, $minor, $patch
}

function Write-MonitorLog {
    param([string]$Message)

    $logDirectory = Split-Path -Parent $script:LogPath
    if (!(Test-Path -LiteralPath $logDirectory -PathType Container)) {
        New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
    }

    $line = '{0} {1}{2}' -f (Get-Date -Format o), $Message, [Environment]::NewLine
    [IO.File]::AppendAllText(
        $script:LogPath,
        $line,
        (New-Object System.Text.UTF8Encoding($false))
    )
}

function Get-RelativePath {
    param([string]$Path)

    $fullPath = [IO.Path]::GetFullPath($Path)
    $rootPrefix = $script:ProjectRoot + [IO.Path]::DirectorySeparatorChar

    if (!$fullPath.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        return $null
    }

    return $fullPath.Substring($rootPrefix.Length).Replace('\', '/')
}

function Test-ExcludedPath {
    param([string]$RelativePath)

    $normalized = $RelativePath.Replace('\', '/').Trim('/').ToLowerInvariant()
    if (!$normalized) {
        return $true
    }

    foreach ($excludedDirectory in @($script:Config.excluded_directories)) {
        $directory = ([string]$excludedDirectory).Replace('\', '/').Trim('/').ToLowerInvariant()
        if ($normalized -eq $directory -or $normalized.StartsWith($directory + '/')) {
            return $true
        }
    }

    foreach ($excludedPath in @($script:Config.excluded_paths)) {
        if ($normalized -eq ([string]$excludedPath).Replace('\', '/').Trim('/').ToLowerInvariant()) {
            return $true
        }
    }

    $fileName = [IO.Path]::GetFileName($normalized)
    if ($fileName.StartsWith('.env') -and $fileName -ne '.env.example') {
        return $true
    }

    foreach ($pattern in @($script:Config.excluded_file_patterns)) {
        if ($fileName -like [string]$pattern) {
            return $true
        }
    }

    if ($normalized -match '\.(?:sqlite|sqlite3|db)(?:-(?:journal|wal|shm))?$') {
        return $true
    }

    $extension = [IO.Path]::GetExtension($fileName).ToLowerInvariant()
    return (@($script:Config.excluded_extensions) -contains $extension)
}

function Test-SyncedEnvironmentPath {
    param([string]$RelativePath)

    $normalizedPath = $RelativePath.Replace('\', '/').Trim('/').ToLowerInvariant()
    $configuredPath = ([string]$script:Config.synced_environment_file).Replace('\', '/').Trim('/').ToLowerInvariant()

    return $normalizedPath -eq $configuredPath
}

function Get-SyncedEnvironmentValue {
    param([string]$Path)

    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) {
        return $null
    }

    $key = [regex]::Escape([string]$script:Config.synced_environment_key)
    $pattern = '^\s*' + $key + '\s*=(.*)$'
    $reader = New-Object System.IO.StreamReader($Path, [Text.Encoding]::UTF8, $true)
    $value = $null
    $matches = 0

    try {
        while (($line = $reader.ReadLine()) -ne $null) {
            $match = [regex]::Match($line, $pattern)
            if ($match.Success) {
                $matches++
                $value = $match.Groups[1].Value.Trim()
            }
        }
    } finally {
        $reader.Dispose()
    }

    if ($matches -gt 1) {
        throw 'The .env file contains duplicate APP_VERSION entries.'
    }

    return $value
}

function Get-SyncedEnvironmentHash {
    param([string]$Path)

    try {
        $value = Get-SyncedEnvironmentValue -Path $Path
    } catch [System.IO.IOException] {
        $relativePath = Get-RelativePath $Path
        if ($relativePath) {
            $script:DeferredPaths[$relativePath] = $true
        }
        Write-MonitorLog 'Deferred the APP_VERSION check because the .env file is being written.'
        return $null
    }

    $valueForHash = if ($null -eq $value) {
        '<missing>'
    } else {
        $value
    }
    $bytes = [Text.Encoding]::UTF8.GetBytes(
        ([string]$script:Config.synced_environment_key) + '=' + $valueForHash
    )
    $sha256 = [Security.Cryptography.SHA256]::Create()

    try {
        return [BitConverter]::ToString($sha256.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant()
    } finally {
        $sha256.Dispose()
    }
}

function Set-SyncedEnvironmentValue {
    param(
        [string]$Path,
        [string]$Value
    )

    if ($Value -notmatch '^MARKOS-\d+\.\d+\.\d+\+\d{4,}$') {
        throw 'The build identifier is invalid for APP_VERSION synchronization.'
    }

    $key = [string]$script:Config.synced_environment_key
    $currentValue = Get-SyncedEnvironmentValue -Path $Path
    if ($currentValue -ceq $Value) {
        return
    }

    $content = ''
    $hasUtf8Bom = $false

    if (Test-Path -LiteralPath $Path -PathType Leaf) {
        $fileBytes = [IO.File]::ReadAllBytes($Path)
        $hasUtf8Bom = (
            $fileBytes.Length -ge 3 -and
            $fileBytes[0] -eq 0xEF -and
            $fileBytes[1] -eq 0xBB -and
            $fileBytes[2] -eq 0xBF
        )
        $byteOffset = if ($hasUtf8Bom) { 3 } else { 0 }
        $utf8 = New-Object System.Text.UTF8Encoding($false)
        $content = $utf8.GetString($fileBytes, $byteOffset, $fileBytes.Length - $byteOffset)
    }

    $linePattern = '^[ \t]*' + [regex]::Escape($key) + '[ \t]*=[^\r\n]*'
    $lineMatches = [regex]::Matches($content, $linePattern, [Text.RegularExpressions.RegexOptions]::Multiline)

    if ($lineMatches.Count -gt 1) {
        throw 'The .env file contains duplicate APP_VERSION entries.'
    }

    $replacement = $key + '=' + $Value
    if ($lineMatches.Count -eq 1) {
        $lineMatch = $lineMatches[0]
        $content = $content.Substring(0, $lineMatch.Index) +
            $replacement +
            $content.Substring($lineMatch.Index + $lineMatch.Length)
    } else {
        $newLine = if ($content.Contains("`r`n")) { "`r`n" } else { "`n" }
        if ($content.Length -gt 0 -and !$content.EndsWith("`n") -and !$content.EndsWith("`r")) {
            $content += $newLine
        }
        $content += $replacement + $newLine
    }

    $buildDirectory = $script:BuildDirectory
    if (!(Test-Path -LiteralPath $buildDirectory -PathType Container)) {
        New-Item -ItemType Directory -Path $buildDirectory -Force | Out-Null
    }

    $temporaryPath = Join-Path $buildDirectory ('.env-sync-' + [Guid]::NewGuid().ToString('N') + '.tmp')
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    $contentBytes = $utf8.GetBytes($content)

    if ($hasUtf8Bom) {
        $fileBytes = New-Object byte[] ($contentBytes.Length + 3)
        $fileBytes[0] = 0xEF
        $fileBytes[1] = 0xBB
        $fileBytes[2] = 0xBF
        [Array]::Copy($contentBytes, 0, $fileBytes, 3, $contentBytes.Length)
        $contentBytes = $fileBytes
    }

    try {
        [IO.File]::WriteAllBytes($temporaryPath, $contentBytes)

        if (-not ('Markos.BuildMonitor.NativeFile' -as [type])) {
            Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;

namespace Markos.BuildMonitor
{
    public static class NativeFile
    {
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool MoveFileEx(string existingFileName, string newFileName, int flags);
    }
}
'@
        }

        $moveFlags = 0x1 -bor 0x8
        $moved = [Markos.BuildMonitor.NativeFile]::MoveFileEx($temporaryPath, $Path, $moveFlags)
        if (!$moved) {
            $errorCode = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
            throw (New-Object ComponentModel.Win32Exception($errorCode, 'Unable to atomically update APP_VERSION in .env.'))
        }
    } finally {
        if (Test-Path -LiteralPath $temporaryPath -PathType Leaf) {
            Remove-Item -LiteralPath $temporaryPath -Force
        }
    }
}

function Get-FileCategory {
    param([string]$RelativePath)

    $normalized = $RelativePath.Replace('\', '/').ToLowerInvariant()
    $extension = [IO.Path]::GetExtension($normalized)

    if ($normalized -match '(^|/)composer\.(json|lock)$') {
        return 'Dependencies'
    }

    if ($normalized -match '(^|/)database/migrations/' -or $extension -eq '.sql') {
        return 'Database'
    }

    if ($normalized.StartsWith('resources/views/')) {
        return 'Frontend'
    }

    if ($extension -eq '.css') {
        return 'Styling'
    }

    if ($extension -in @('.js', '.html', '.htm')) {
        return 'Frontend'
    }

    if ($extension -in @('.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg', '.ico', '.mp3', '.ogg', '.wav', '.woff', '.woff2', '.ttf', '.otf')) {
        return 'Assets'
    }

    if ($extension -in @('.md', '.txt', '.rst')) {
        return 'Documentation'
    }

    return 'Backend'
}

function Get-TrackedFiles {
    param(
        [string]$Directory,
        [string]$RelativeDirectory = ''
    )

    foreach ($item in Get-ChildItem -LiteralPath $Directory -Force) {
        $relativePath = if ($RelativeDirectory) {
            $RelativeDirectory + '/' + $item.Name
        } else {
            $item.Name
        }

        if (Test-ExcludedPath $relativePath) {
            continue
        }

        if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
            continue
        }

        if ($item.PSIsContainer) {
            Get-TrackedFiles -Directory $item.FullName -RelativeDirectory $relativePath
        } else {
            $item.FullName
        }
    }
}

function Get-FileHashValue {
    param([string]$Path)

    try {
        return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
    } catch [System.IO.IOException] {
        $relativePath = Get-RelativePath $Path
        if ($relativePath) {
            $script:DeferredPaths[$relativePath] = $true
        }
        Write-MonitorLog ('Deferred a source file that is currently being written: ' + $relativePath)
        return $null
    }
}

function Get-FileSnapshot {
    $snapshot = @{}
    $script:DeferredPaths = @{}

    foreach ($path in Get-TrackedFiles -Directory $script:ProjectRoot) {
        $relativePath = Get-RelativePath $path
        if (!$relativePath) {
            continue
        }

        $hash = Get-FileHashValue $path
        if ($hash) {
            $snapshot[$relativePath] = $hash
        }
    }

    $environmentRelativePath = [string]$script:Config.synced_environment_file
    $environmentPath = Join-Path $script:ProjectRoot $environmentRelativePath
    $environmentHash = Get-SyncedEnvironmentHash -Path $environmentPath
    if ($environmentHash) {
        $snapshot[$environmentRelativePath] = $environmentHash
    }

    return $snapshot
}

function Read-FileState {
    if (!(Test-Path -LiteralPath $script:FileStatePath -PathType Leaf)) {
        return $null
    }

    $parsed = Get-Content -LiteralPath $script:FileStatePath -Raw | ConvertFrom-Json
    $state = @{}

    foreach ($property in $parsed.PSObject.Properties) {
        $state[$property.Name] = [string]$property.Value
    }

    return $state
}

function Write-AtomicJson {
    param(
        [string]$Path,
        [object]$Value,
        [switch]$BackupPrevious
    )

    $directory = Split-Path -Parent $Path
    if (!(Test-Path -LiteralPath $directory -PathType Container)) {
        New-Item -ItemType Directory -Path $directory -Force | Out-Null
    }

    $temporaryPath = Join-Path $directory ([IO.Path]::GetRandomFileName() + '.tmp')
    $json = ConvertTo-Json -InputObject $Value -Depth 30
    $encoding = New-Object System.Text.UTF8Encoding($false)

    try {
        [IO.File]::WriteAllText($temporaryPath, $json, $encoding)

        if (Test-Path -LiteralPath $Path -PathType Leaf) {
            $replaceBackupPath = $Path + '.replace-backup'

            if ($BackupPrevious) {
                $backupDirectory = Split-Path -Parent $script:ManifestBackupPath
                if (!(Test-Path -LiteralPath $backupDirectory -PathType Container)) {
                    New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
                }

                $replaceBackupPath = $script:ManifestBackupPath
            }

            if (Test-Path -LiteralPath $replaceBackupPath -PathType Leaf) {
                Remove-Item -LiteralPath $replaceBackupPath
            }

            [IO.File]::Replace($temporaryPath, $Path, $replaceBackupPath)

            if (!$BackupPrevious -and (Test-Path -LiteralPath $replaceBackupPath -PathType Leaf)) {
                Remove-Item -LiteralPath $replaceBackupPath
            }
        } else {
            [IO.File]::Move($temporaryPath, $Path)
        }
    } finally {
        if (Test-Path -LiteralPath $temporaryPath -PathType Leaf) {
            Remove-Item -LiteralPath $temporaryPath
        }
    }
}

function Write-MonitorState {
    param([string]$Status)

    Write-AtomicJson -Path $script:MonitorStatePath -Value ([ordered]@{
        status = $Status
        updated_at = (Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz")
        process_id = $PID
    })
}

function Convert-EventPathsToChanges {
    param(
        [string[]]$Paths,
        [hashtable]$KnownHashes
    )

    $changes = @()
    $seen = @{}

    foreach ($path in $Paths) {
        $relativePath = Get-RelativePath $path
        if (
            !$relativePath -or
            (!(Test-SyncedEnvironmentPath $relativePath) -and (Test-ExcludedPath $relativePath))
        ) {
            continue
        }

        $key = $relativePath.ToLowerInvariant()
        if ($seen.ContainsKey($key)) {
            continue
        }
        $seen[$key] = $true

        $oldHash = $KnownHashes[$relativePath]
        $newHash = $null

        if (Test-SyncedEnvironmentPath $relativePath) {
            $newHash = Get-SyncedEnvironmentHash -Path $path
            if (!$newHash) {
                continue
            }
        } elseif (Test-Path -LiteralPath $path -PathType Leaf) {
            $newHash = Get-FileHashValue $path
            if (!$newHash) {
                continue
            }
        }

        if ($oldHash -eq $newHash) {
            continue
        }

        $changeType = if (!$oldHash) {
            'added'
        } elseif (!$newHash) {
            'deleted'
        } else {
            'modified'
        }

        $changes += [ordered]@{
            path = $relativePath
            change = $changeType
            category = Get-FileCategory $relativePath
        }

        if ($newHash) {
            $KnownHashes[$relativePath] = $newHash
        } else {
            [void]$KnownHashes.Remove($relativePath)
        }
    }

    return $changes
}

function Convert-SnapshotToChanges {
    param(
        [hashtable]$Previous,
        [hashtable]$Current
    )

    $paths = @($Previous.Keys) + @($Current.Keys) | Sort-Object -Unique
    $changes = @()

    foreach ($relativePath in $paths) {
        $oldHash = $Previous[$relativePath]
        $newHash = $Current[$relativePath]
        if ($oldHash -eq $newHash) {
            continue
        }

        $changeType = if (!$oldHash) {
            'added'
        } elseif (!$newHash) {
            'deleted'
        } else {
            'modified'
        }

        $changes += [ordered]@{
            path = $relativePath
            change = $changeType
            category = Get-FileCategory $relativePath
        }
    }

    return $changes
}

function Save-BuildBatch {
    param(
        [object[]]$Changes,
        [hashtable]$KnownHashes
    )

    if (!$Changes -or $Changes.Count -eq 0) {
        return
    }

    $manifest = Get-Content -LiteralPath $script:ManifestPath -Raw | ConvertFrom-Json
    $changes = @($Changes | Sort-Object -Property path)
    $categories = @($changes | ForEach-Object category | Sort-Object -Unique)
    $changedPaths = @($changes | ForEach-Object path)
    $nextBuild = [int]$manifest.build + 1
    $nextVersion = Get-NextSemanticVersion -Version ([string]$manifest.version)
    $manifest.major = [int]($nextVersion.Split('.')[0])
    $manifest.minor = [int]($nextVersion.Split('.')[1])
    $manifest.patch = [int]($nextVersion.Split('.')[2])
    $manifest.version = $nextVersion
    $timestamp = Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz"
    $changeWord = if ($changes.Count -eq 1) {
        [string]$changes[0].change
    } else {
        'batch'
    }
    $reason = if ($changes.Count -eq 1) {
        'Source file ' + $changeWord
    } else {
        'Source changes grouped into one save batch'
    }
    $buildId = 'MARKOS-{0}+{1:D4}' -f $nextVersion, $nextBuild
    $record = [ordered]@{
        build_id = $buildId
        built_at = $timestamp
        modified_files = $changes
        categories = $categories
        reason = $reason
    }

    $manifest.build = $nextBuild
    $manifest.build_id = $buildId
    $manifest.built_at = $timestamp
    $manifest.last_modified_file = $changedPaths[-1]
    $manifest.build_reason = $reason
    $manifest.total_builds = [int]$manifest.total_builds + 1
    $manifest.latest_files = $changes
    $manifest.latest_categories = $categories
    $manifest.history = @($manifest.history) + @($record)

    $environmentPath = Join-Path $script:ProjectRoot ([string]$script:Config.synced_environment_file)
    Set-SyncedEnvironmentValue -Path $environmentPath -Value $buildId
    $environmentHash = Get-SyncedEnvironmentHash -Path $environmentPath
    if ($environmentHash) {
        $KnownHashes[[string]$script:Config.synced_environment_file] = $environmentHash
    }

    Write-AtomicJson -Path $script:ManifestPath -Value $manifest -BackupPrevious
    Write-Host ('BUILD ' + $buildId + ' | ' + $changes.Count + ' file(s) | ' + ($categories -join ', '))
}

function Get-ReadyPendingPaths {
    $readyPaths = @()
    [System.Threading.Monitor]::Enter($script:PendingFiles.SyncRoot)

    try {
        if ($script:PendingFiles.Count -eq 0) {
            return $readyPaths
        }

        $latestTicks = [long](($script:PendingFiles.Values | Measure-Object -Maximum).Maximum)
        $quietTicks = [DateTime]::UtcNow.Ticks - $latestTicks
        $requiredTicks = [int]$script:Config.debounce_milliseconds * [TimeSpan]::TicksPerMillisecond

        if ($quietTicks -lt $requiredTicks) {
            return $readyPaths
        }

        foreach ($path in @($script:PendingFiles.Keys)) {
            $readyPaths += [string]$path
        }
        $script:PendingFiles.Clear()
    } finally {
        [System.Threading.Monitor]::Exit($script:PendingFiles.SyncRoot)
    }

    return $readyPaths
}

$rootHash = [BitConverter]::ToString(
    [Security.Cryptography.SHA256]::Create().ComputeHash(
        [Text.Encoding]::UTF8.GetBytes($script:ProjectRoot.ToLowerInvariant())
    )
).Replace('-', '').Substring(0, 16)
$mutexName = 'Local\MARKOSBuildMonitor-' + $rootHash
$script:Mutex = New-Object System.Threading.Mutex($false, $mutexName)

if (!$script:Mutex.WaitOne(0)) {
    throw 'A MARKOS build monitor is already running for this project.'
}

try {
    $knownHashes = Read-FileState
    if (
        $null -ne $knownHashes -and
        !$knownHashes.ContainsKey([string]$script:Config.synced_environment_file)
    ) {
        $environmentPath = Join-Path $script:ProjectRoot ([string]$script:Config.synced_environment_file)
        $environmentHash = Get-SyncedEnvironmentHash -Path $environmentPath
        if ($environmentHash) {
            $knownHashes[[string]$script:Config.synced_environment_file] = $environmentHash
            Write-AtomicJson -Path $script:FileStatePath -Value $knownHashes
        }
    }

    $script:Watcher = New-Object System.IO.FileSystemWatcher
    $script:Watcher.Path = $script:ProjectRoot
    $script:Watcher.Filter = '*'
    $script:Watcher.IncludeSubdirectories = $true
    $script:Watcher.NotifyFilter = [IO.NotifyFilters]'FileName, DirectoryName, LastWrite, Size, CreationTime'

    $eventAction = {
        $pending = $Event.MessageData
        $eventArgs = $Event.SourceEventArgs
        $eventPaths = @($eventArgs.FullPath)

        if ($eventArgs -is [IO.RenamedEventArgs]) {
            $eventPaths += $eventArgs.OldFullPath
        }

        [System.Threading.Monitor]::Enter($pending.SyncRoot)
        try {
            foreach ($eventPath in $eventPaths) {
                $pending[$eventPath] = [DateTime]::UtcNow.Ticks
            }
        } finally {
            [System.Threading.Monitor]::Exit($pending.SyncRoot)
        }
    }

    foreach ($eventName in @('Changed', 'Created', 'Deleted', 'Renamed')) {
        $sourceIdentifier = 'MARKOSBuildMonitor-{0}-{1}' -f $PID, $eventName
        Register-ObjectEvent `
            -InputObject $script:Watcher `
            -EventName $eventName `
            -SourceIdentifier $sourceIdentifier `
            -MessageData $script:PendingFiles `
            -Action $eventAction | Out-Null
        $script:SourceIdentifiers += $sourceIdentifier
    }

    $script:Watcher.EnableRaisingEvents = $true

    if ($null -eq $knownHashes) {
        $knownHashes = Get-FileSnapshot
        Write-AtomicJson -Path $script:FileStatePath -Value $knownHashes
    }

    Write-MonitorState -Status 'running'
    Write-Host ('MARKOS build monitor started for ' + $script:ProjectRoot)
    Write-Host 'Monitoring source files; press Ctrl+C to stop.'

    $startedAt = [DateTime]::UtcNow
    $lastReconcile = $startedAt.AddSeconds(-[int]$script:Config.reconciliation_seconds)
    $lastHeartbeat = $startedAt

    while ($true) {
        $now = [DateTime]::UtcNow
        $readyPaths = Get-ReadyPendingPaths

        if ($readyPaths.Count -gt 0) {
            $changes = Convert-EventPathsToChanges -Paths $readyPaths -KnownHashes $knownHashes
            if ($changes.Count -gt 0) {
                Save-BuildBatch -Changes $changes -KnownHashes $knownHashes
                Write-AtomicJson -Path $script:FileStatePath -Value $knownHashes
            }
        }

        if (($now - $lastReconcile).TotalSeconds -ge [int]$script:Config.reconciliation_seconds) {
            $currentHashes = Get-FileSnapshot

            foreach ($relativePath in $script:DeferredPaths.Keys) {
                if ($knownHashes.ContainsKey($relativePath)) {
                    $currentHashes[$relativePath] = $knownHashes[$relativePath]
                }
            }

            $changes = Convert-SnapshotToChanges -Previous $knownHashes -Current $currentHashes

            if ($changes.Count -gt 0) {
                Save-BuildBatch -Changes $changes -KnownHashes $currentHashes
            }

            $knownHashes = $currentHashes
            Write-AtomicJson -Path $script:FileStatePath -Value $knownHashes
            $lastReconcile = $now
        }

        if (($now - $lastHeartbeat).TotalSeconds -ge [int]$script:Config.heartbeat_seconds) {
            Write-MonitorState -Status 'running'
            $lastHeartbeat = $now
        }

        if ($RunForSeconds -gt 0 -and ($now - $startedAt).TotalSeconds -ge $RunForSeconds) {
            break
        }

        Start-Sleep -Milliseconds 100
    }
} finally {
    if ($script:Watcher) {
        $script:Watcher.EnableRaisingEvents = $false
        $script:Watcher.Dispose()
    }

    foreach ($sourceIdentifier in $script:SourceIdentifiers) {
        Unregister-Event -SourceIdentifier $sourceIdentifier -ErrorAction SilentlyContinue
        Get-Event -SourceIdentifier $sourceIdentifier -ErrorAction SilentlyContinue |
            Remove-Event -ErrorAction SilentlyContinue
    }

    if ($script:Mutex) {
        Write-MonitorState -Status 'stopped'
        $script:Mutex.ReleaseMutex()
        $script:Mutex.Dispose()
    }

    Write-Host 'MARKOS build monitor stopped.'
}
