[CmdletBinding()]
param(
    [ValidateSet('Initialize', 'Fingerprint', 'Backup', 'Gradle')]
    [string]$Action = 'Fingerprint',
    [string]$OfflineDirectory,
    [ValidateSet('preview', 'production')]
    [string]$Channel = 'production',
    [switch]$LegacyBridge,
    [switch]$ReleaseCandidate,
    [switch]$Offline,
    [switch]$SkipAndroidLint,
    [string]$DependencyCache
)

$ErrorActionPreference = 'Stop'
$OwnerDirectory = Join-Path $env:LOCALAPPDATA 'FunRunSigning'
$Store = Join-Path $OwnerDirectory 'funrun-release.p12'
$SealedPassword = Join-Path $OwnerDirectory 'funrun-release-password.dpapi'
$Certificate = Join-Path $OwnerDirectory 'funrun-release.cer'
$Alias = 'funrun-release'
$Java = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { 'C:/Program Files/Android/Android Studio/jbr' }
$Keytool = Join-Path $Java 'bin/keytool.exe'
if (!(Test-Path -LiteralPath $Keytool -PathType Leaf)) { throw 'Set JAVA_HOME to your Android Studio Java runtime.' }

function Invoke-Keytool {
    param([string[]] $Arguments)
    & $Keytool @Arguments
    if ($LASTEXITCODE -ne 0) { throw 'Java keytool could not complete the requested action.' }
}

function Show-Fingerprint {
    if (!(Test-Path -LiteralPath $Certificate -PathType Leaf)) { throw 'Initialize the release identity first.' }
    (Get-FileHash -LiteralPath $Certificate -Algorithm SHA256).Hash.ToLowerInvariant()
}

if ($Action -eq 'Initialize') {
    if (Test-Path -LiteralPath $OwnerDirectory) { throw 'The signing directory already exists. Preserve the existing identity.' }
    New-Item -ItemType Directory -Path $OwnerDirectory | Out-Null
    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = [System.Security.AccessControl.DirectorySecurity]::new()
    $acl.SetOwner($sid)
    $acl.SetAccessRuleProtection($true, $false)
    $rule = [System.Security.AccessControl.FileSystemAccessRule]::new(
        $sid, 'FullControl', 'ContainerInherit, ObjectInherit', 'None', 'Allow'
    )
    $acl.AddAccessRule($rule)
    Set-Acl -LiteralPath $OwnerDirectory -AclObject $acl
    try {
        $random = [byte[]]::new(32)
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($random) } finally { $rng.Dispose() }
        $env:FUNRUN_KEYTOOL_LOCAL_PASSWORD = [BitConverter]::ToString($random).Replace('-', '')
        [Array]::Clear($random, 0, $random.Length)
        $secure = ConvertTo-SecureString $env:FUNRUN_KEYTOOL_LOCAL_PASSWORD -AsPlainText -Force
        try { ConvertFrom-SecureString $secure | Set-Content -LiteralPath $SealedPassword } finally { $secure.Dispose() }
        Invoke-Keytool @('-genkeypair', '-alias', $Alias, '-keyalg', 'RSA', '-keysize', '3072', '-sigalg', 'SHA256withRSA', '-validity', '10950', '-dname', 'CN=FunRun Release', '-storetype', 'PKCS12', '-keystore', $Store, '-storepass:env', 'FUNRUN_KEYTOOL_LOCAL_PASSWORD')
        Invoke-Keytool @('-exportcert', '-alias', $Alias, '-keystore', $Store, '-storepass:env', 'FUNRUN_KEYTOOL_LOCAL_PASSWORD', '-file', $Certificate)
        Show-Fingerprint
    } finally {
        Remove-Item Env:FUNRUN_KEYTOOL_LOCAL_PASSWORD -ErrorAction SilentlyContinue
    }
    return
}

if ($Action -eq 'Fingerprint') { Show-Fingerprint; return }
if (($Action -ne 'Gradle' -or !$LegacyBridge) -and (!(Test-Path -LiteralPath $Store -PathType Leaf) -or !(Test-Path -LiteralPath $SealedPassword -PathType Leaf))) {
    throw 'Initialize the release signing identity first.'
}
if ($Action -eq 'Backup') {
    if (!$OfflineDirectory) { throw 'Supply the folder on the detached backup medium using -OfflineDirectory.' }
    $directory = (Resolve-Path -LiteralPath $OfflineDirectory).ProviderPath
    $backup = Join-Path $directory 'funrun-release-offline.p12'
    if (Test-Path -LiteralPath $backup) { throw 'The backup file already exists. Preserve that copy.' }
    $secret = Read-Host 'Enter a unique offline backup passphrase (at least 24 characters)' -AsSecureString
    try {
        if ($secret.Length -lt 24) { throw 'Use a stronger offline backup passphrase.' }
        $confirmation = Read-Host 'Confirm offline backup passphrase' -AsSecureString
        try {
            $env:FUNRUN_KEYTOOL_BACKUP_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
            if ($env:FUNRUN_KEYTOOL_BACKUP_PASSWORD -cne [System.Net.NetworkCredential]::new('', $confirmation).Password) {
                throw 'Backup passphrases do not match.'
            }
            $local = Get-Content -LiteralPath $SealedPassword | ConvertTo-SecureString
            try { $env:FUNRUN_KEYTOOL_LOCAL_PASSWORD = [System.Net.NetworkCredential]::new('', $local).Password } finally { $local.Dispose() }
            Invoke-Keytool @('-importkeystore', '-noprompt', '-srckeystore', $Store, '-srcstoretype', 'PKCS12', '-srcalias', $Alias, '-srcstorepass:env', 'FUNRUN_KEYTOOL_LOCAL_PASSWORD', '-destkeystore', $backup, '-deststoretype', 'PKCS12', '-deststorepass:env', 'FUNRUN_KEYTOOL_BACKUP_PASSWORD')
            $proof = [IO.Path]::GetTempFileName()
            try {
                Invoke-Keytool @('-exportcert', '-alias', $Alias, '-keystore', $backup, '-storepass:env', 'FUNRUN_KEYTOOL_BACKUP_PASSWORD', '-file', $proof)
                if ((Get-FileHash -LiteralPath $proof -Algorithm SHA256).Hash -ne (Show-Fingerprint)) { throw 'The offline copy did not match the approved certificate.' }
            } finally { Remove-Item -LiteralPath $proof }
            'Verified encrypted offline copy. Record this file SHA-256 separately from the media.'
            Get-FileHash -LiteralPath $backup -Algorithm SHA256
            'Disconnect the medium and store the passphrase separately.'
        } finally { $confirmation.Dispose() }
    } finally {
        $secret.Dispose()
        Remove-Item Env:FUNRUN_KEYTOOL_LOCAL_PASSWORD, Env:FUNRUN_KEYTOOL_BACKUP_PASSWORD -ErrorAction SilentlyContinue
    }
    return
}

# Both child processes and verified test APKs stay local.
$mobile = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../apps/mobile')).ProviderPath
if ($LegacyBridge -and $Channel -ne 'production') { throw 'The private legacy bridge uses the bundled app only.' }
if ($ReleaseCandidate -and ($LegacyBridge -or $Channel -ne 'production')) { throw 'The integrated candidate uses dedicated signing and bundled JavaScript only.' }
$local = $null
try {
    if ($LegacyBridge) {
        $env:FUNRUN_ANDROID_LEGACY_BRIDGE = '1'
        $artifactName = 'FunRun-Legacy-Backup-Bridge.apk'
        $fingerprint = 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c'
    } else {
        $local = Get-Content -LiteralPath $SealedPassword | ConvertTo-SecureString
        $env:FUNRUN_ANDROID_RELEASE_KEYSTORE = $Store
        $env:FUNRUN_ANDROID_RELEASE_PASSWORD = [System.Net.NetworkCredential]::new('', $local).Password
        $env:FUNRUN_ANDROID_SECURE_RELEASE = '1'
        $artifactName = "FunRun-Secure-Migration-$Channel.apk"
        if ($ReleaseCandidate) {
            $env:FUNRUN_ANDROID_RELEASE_CANDIDATE = '1'
            # Derive the candidate filename from the app's current integrated
            # version so each build is stored under its own version and never
            # overwrites an earlier private candidate artifact.
            $cfgText = Get-Content -LiteralPath (Join-Path $mobile 'app.config.ts') -Raw
            if ($cfgText -match 'integratedCandidate\s+\?\s*"([^"]+)"') {
                $artifactName = "FunRun-$($Matches[1])-arm64.apk"
            } else {
                $artifactName = 'FunRun-1.0.3-arm64.apk'
            }
        }
        $fingerprint = Show-Fingerprint
    }
    $env:FUNRUN_UPDATE_CHANNEL = $Channel
    if ($DependencyCache) {
        $env:FUNRUN_ANDROID_DEPENDENCY_CACHE = (Resolve-Path -LiteralPath $DependencyCache).ProviderPath
    }
    $env:JAVA_HOME = $Java
    if (!$env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
    $apksigner = Get-ChildItem -LiteralPath (Join-Path $env:ANDROID_HOME 'build-tools') -Directory |
        Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'apksigner.bat' } |
        Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (!$apksigner) { throw 'Install Android SDK build-tools or set ANDROID_HOME to the existing SDK.' }
    Push-Location $mobile
    try {
        npx expo prebuild --platform android --no-install
        if ($LASTEXITCODE -ne 0) { throw 'Android prebuild failed.' }
        Push-Location android
        try {
            $gradleArgs = @('--no-daemon', '-I', '../../../infrastructure/gradle-toolchain.init.gradle', ':app:assembleRelease', '-PreactNativeArchitectures=arm64-v8a', '-Pkotlin.compiler.execution.strategy=in-process', '--max-workers=3')
            if ($Offline) { $gradleArgs += '--offline' }
            if ($SkipAndroidLint) { $gradleArgs += @('-x', ':app:lintVitalRelease', '-x', ':app:lintVitalReportRelease') }
            .\gradlew.bat @gradleArgs
            if ($LASTEXITCODE -ne 0) { throw 'Android release assembly failed.' }
            $apk = Resolve-Path -LiteralPath 'app/build/outputs/apk/release/app-release.apk'
            $verification = & $apksigner verify --print-certs $apk.ProviderPath
            $verificationExit = $LASTEXITCODE
            $certificates = @($verification | Select-String '\bSigner(?: #\d+)?:? certificate SHA-256 digest: ([\da-f]{64})$' |
                ForEach-Object { $_.Matches[0].Groups[1].Value } | Sort-Object -Unique)
            if ($verificationExit -ne 0 -or $certificates.Count -ne 1 -or $certificates[0] -ne $fingerprint) {
                throw 'The APK did not verify with the expected signing certificate.'
            }
            $private = Join-Path $OwnerDirectory $(if ($ReleaseCandidate) { 'candidate-apks' } else { 'migration-apks' })
            New-Item -ItemType Directory -Path $private -Force | Out-Null
            $verifiedApk = Join-Path $private $artifactName
            if ($ReleaseCandidate) {
                [IO.File]::Copy($apk.ProviderPath, $verifiedApk, $false)
            } else {
                Copy-Item -LiteralPath $apk.ProviderPath -Destination $verifiedApk
            }
            Get-FileHash -LiteralPath $verifiedApk -Algorithm SHA256
        } finally { Pop-Location }
    } finally { Pop-Location }
} finally {
    if ($local) { $local.Dispose() }
    Remove-Item Env:FUNRUN_ANDROID_RELEASE_KEYSTORE, Env:FUNRUN_ANDROID_RELEASE_PASSWORD, Env:FUNRUN_ANDROID_SECURE_RELEASE, Env:FUNRUN_ANDROID_LEGACY_BRIDGE, Env:FUNRUN_ANDROID_RELEASE_CANDIDATE, Env:FUNRUN_UPDATE_CHANNEL, Env:FUNRUN_ANDROID_DEPENDENCY_CACHE -ErrorAction SilentlyContinue
}
