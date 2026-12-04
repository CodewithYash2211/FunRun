[CmdletBinding()]
param(
    [ValidateSet('Initialize', 'Fingerprint', 'Backup', 'Gradle')]
    [string]$Action = 'Fingerprint',
    [string]$OfflineDirectory,
    [ValidateSet('preview', 'production')]
    [string]$Channel = 'preview'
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
if (!(Test-Path -LiteralPath $Store -PathType Leaf) -or !(Test-Path -LiteralPath $SealedPassword -PathType Leaf)) {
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
            'Verified encrypted offline copy. Disconnect the medium and store the passphrase separately.'
        } finally { $confirmation.Dispose() }
    } finally {
        $secret.Dispose()
        Remove-Item Env:FUNRUN_KEYTOOL_LOCAL_PASSWORD, Env:FUNRUN_KEYTOOL_BACKUP_PASSWORD -ErrorAction SilentlyContinue
    }
    return
}

# Run only after the release gate permits APK assembly. Both child processes stay local.
$mobile = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../apps/mobile')).ProviderPath
$local = Get-Content -LiteralPath $SealedPassword | ConvertTo-SecureString
try {
    $env:FUNRUN_ANDROID_RELEASE_KEYSTORE = $Store
    $env:FUNRUN_ANDROID_RELEASE_PASSWORD = [System.Net.NetworkCredential]::new('', $local).Password
    $env:FUNRUN_ANDROID_SECURE_RELEASE = '1'
    $env:FUNRUN_UPDATE_CHANNEL = $Channel
    $env:JAVA_HOME = $Java
    Push-Location $mobile
    try {
        npx expo prebuild --platform android --no-install
        if ($LASTEXITCODE -ne 0) { throw 'Android prebuild failed.' }
        Push-Location android
        try {
            .\gradlew.bat --no-daemon -I ../../../infrastructure/gradle-toolchain.init.gradle :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a' '-Pkotlin.compiler.execution.strategy=in-process' '-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=1024m -Dfile.encoding=UTF-8' --max-workers=3
            if ($LASTEXITCODE -ne 0) { throw 'Android release assembly failed.' }
        } finally { Pop-Location }
    } finally { Pop-Location }
} finally {
    $local.Dispose()
    Remove-Item Env:FUNRUN_ANDROID_RELEASE_KEYSTORE, Env:FUNRUN_ANDROID_RELEASE_PASSWORD, Env:FUNRUN_ANDROID_SECURE_RELEASE, Env:FUNRUN_UPDATE_CHANNEL -ErrorAction SilentlyContinue
}
