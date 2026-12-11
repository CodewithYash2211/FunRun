[CmdletBinding()]
param([switch]$CompetitiveEvidence)

$ErrorActionPreference = 'Stop'
$image = 'public.ecr.aws/supabase/postgres:17.12.0.006@sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7'
$container = 'funrun-task015-' + [Guid]::NewGuid().ToString('N').Substring(0, 10)
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).ProviderPath
$forward = 'database/migrations/202612060013_gameplay_integrity.sql'
$rollback = 'database/rollback/202612060013_gameplay_integrity.sql'
$contract = 'database/test/gameplay-v102-contract.sql'
$evidenceMigration = 'database/migrations/202612110014_competitive_gps_evidence.sql'
$evidenceRollback = 'database/rollback/202612110014_competitive_gps_evidence.sql'

function Read-Sql([string]$Sql) {
    $output = & docker exec -u postgres $container psql -XAt -v ON_ERROR_STOP=1 -c $Sql
    if ($LASTEXITCODE -ne 0) { throw 'Isolated SQL query failed.' }
    return ($output -join "`n")
}

function Invoke-SqlFile([string]$File) {
    Get-Content -Raw -LiteralPath $File | docker exec -i -u postgres $container psql -Xq -v ON_ERROR_STOP=1 -f -
    if ($LASTEXITCODE -ne 0) { throw "Isolated SQL failed for $File" }
    Write-Output "PASS $File"
}

function Test-Claims([switch]$Baseline) {
    $arguments = @('database/test/concurrency.mjs', $container)
    if ($Baseline) { $arguments += '--baseline' }
    & node @arguments
    if ($LASTEXITCODE -ne 0) { throw 'Isolated concurrency test failed.' }
}

function Test-Evidence {
    $fixtures = Get-Content -Raw -LiteralPath 'database/test/gps-motion-fixtures.json'
    $test = Get-Content -Raw -LiteralPath 'database/test/gps-evidence.sql'
    ('do $setup$ begin perform set_config(''funrun.test.motion'',$fixture$' + $fixtures + '$fixture$,false); end $setup$;' + "`n" + $test) |
        docker exec -i -u postgres $container psql -Xq -v ON_ERROR_STOP=1 -f -
    if ($LASTEXITCODE -ne 0) { throw 'Isolated competitive evidence test failed.' }
    Write-Output 'PASS synthetic movement, competitive receipt and fairness fixtures'
}

Push-Location $root
try {
    & docker run --pull=never -d --name $container --network none --label funrun.verification=task015 `
        --user postgres -e PGHOST=/tmp -e PGUSER=postgres -e PGDATABASE=postgres --entrypoint /bin/bash $image -ec `
        'initdb -D /tmp/funrun-db -U postgres -A trust --no-locale -E UTF8 && exec postgres -D /tmp/funrun-db -c listen_addresses= -c unix_socket_directories=/tmp -c shared_preload_libraries=pg_cron -c cron.use_background_workers=on' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Start failed. Pull $image before running this check." }
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        & docker exec -u postgres $container pg_isready -q
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
        Start-Sleep -Seconds 1
    }
    if (!$ready) { & docker logs --tail 20 $container; throw 'Isolated database did not start.' }

    Invoke-SqlFile 'database/test/supabase-fixture.sql'
    Get-ChildItem -LiteralPath database/migrations -Filter '*.sql' | Where-Object Name -LT '202612030012' |
        Sort-Object Name | ForEach-Object { Invoke-SqlFile $_.FullName }

    $versions = Read-Sql "select current_setting('server_version'), (select extversion from pg_extension where extname='postgis'), (select extversion from pg_extension where extname='pg_cron')"
    if ($versions -notmatch '^17\.12(?:[^|]*)\|3\.3\.7\|1\.6\.4$') { throw "Unexpected versions $versions" }
    Write-Output "PASS versions $versions"
    Read-Sql 'select extensions.postgis_full_version()'

    $cron = "select row(jobid,schedule,command,database,username,active)::text from cron.job where jobname='funrun-resolve-defense'"
    # PostgreSQL can retain the checkout's CRLF in a function body.
    $objects = "select md5(string_agg(replace(pg_get_functiondef(p.oid),chr(13),''), E'\n' order by n.nspname,p.proname)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='funrun_game' and p.proname in ('capture','lock_writes','reconcile')) or (n.nspname='public' and p.proname='funrun_submit')"
    $profileGrant = "select has_table_privilege('authenticated','public.profiles','INSERT')"
    $initialCron = Read-Sql $cron
    $initialObjects = Read-Sql $objects
    if (!$initialCron -or (Read-Sql $profileGrant) -ne 't') { throw 'Baseline Cron or profile grant differs.' }

    Invoke-SqlFile $contract
    Test-Claims -Baseline
    Invoke-SqlFile $forward
    if ((Read-Sql $cron) -cne $initialCron -or (Read-Sql $profileGrant) -ne 't') { throw 'Forward changed Cron or the profile grant.' }
    if ($CompetitiveEvidence) {
        Test-Evidence
        $measured = "select md5(replace(pg_get_functiondef('funrun_game.measured(jsonb,timestamp with time zone)'::regprocedure),chr(13),''))"
        $priorMeasured = Read-Sql $measured
        $priorGameplay = Read-Sql $objects
        Invoke-SqlFile $evidenceMigration
        if ((Read-Sql $cron) -cne $initialCron -or (Read-Sql $profileGrant) -ne 't') { throw 'Evidence migration changed Cron or the profile grant.' }
        Test-Evidence
        Invoke-SqlFile 'database/test/community-challenges.sql'
    }
    Invoke-SqlFile $contract
    Invoke-SqlFile 'database/test/territory.sql'
    Test-Claims

    $lastRun = Read-Sql "select coalesce(max(runid),0) from cron.job_run_details where jobid=(select jobid from cron.job where jobname='funrun-resolve-defense')"
    Invoke-SqlFile 'database/test/gameplay-cron-fixture.sql'
    $transfer = "select count(*) from funrun_game.events e join funrun_game.challenges c on e.challenge=c.id join funrun_game.territories t on t.id=c.territory where c.id='a015a000-0000-4000-8000-000000000006' and c.state='transferred' and t.owner=c.attacker and e.kind='transferred'"
    $success = "select exists(select from cron.job_run_details where runid>$lastRun and status='succeeded' and jobid=(select jobid from cron.job where jobname='funrun-resolve-defense'))"
    $reconciled = $false
    for ($attempt = 0; $attempt -lt 38; $attempt++) {
        if ((Read-Sql $transfer) -eq '1' -and (Read-Sql $success) -eq 't') { $reconciled = $true; break }
        Start-Sleep -Seconds 2
    }
    if (!$reconciled) { throw 'The Cron worker did not transfer the expired fixture exactly once.' }
    Write-Output 'PASS minute Cron worker committed exactly one expired defense transfer'

    if ($CompetitiveEvidence) {
        Invoke-SqlFile $evidenceRollback
        if ((Read-Sql $measured) -cne $priorMeasured -or (Read-Sql $objects) -cne $priorGameplay -or (Read-Sql $transfer) -ne '1') {
            throw 'Evidence rollback did not restore 013 definitions or preserve committed ownership.'
        }
        Write-Output 'PASS evidence rollback restored 013 definitions and retained ownership'
        Invoke-SqlFile $contract
    }
    Invoke-SqlFile $rollback
    if ((Read-Sql $objects) -cne $initialObjects) { throw 'Rollback changed a baseline function definition.' }
    if ((Read-Sql $cron) -cne $initialCron) { throw 'Rollback changed the Cron job.' }
    if ((Read-Sql $transfer) -ne '1') { throw 'Rollback changed committed territory ownership.' }
    if ((Read-Sql $profileGrant) -ne 't') { throw 'Rollback changed the profiles INSERT grant.' }
    if ((Read-Sql "select to_regprocedure('public.funrun_territory_detail(uuid)') is null") -ne 't') { throw 'Detail RPC remains after rollback.' }
    Write-Output 'PASS rollback restored prior function definitions and preserved committed ownership'
    Invoke-SqlFile $contract
    Test-Claims -Baseline
} finally {
    $identity = & docker inspect --format '{{index .Config.Labels "funrun.verification"}} {{.HostConfig.NetworkMode}}' $container 2>$null
    if ($LASTEXITCODE -eq 0 -and $identity -eq 'task015 none') { & docker rm --force -v $container | Out-Null }
    Pop-Location
}
