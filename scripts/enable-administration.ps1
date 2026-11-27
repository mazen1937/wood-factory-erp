param([string]$ContainerName = 'wood-factory-erp-postgres')
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$migrationPath = Join-Path $projectRoot 'database\postgres\migrations\018_program_administration.sql'
if (-not (Test-Path -LiteralPath $migrationPath)) { throw 'Migration 018 was not found.' }
if ($ContainerName -notmatch '^[a-zA-Z0-9][a-zA-Z0-9_.-]*$') { throw 'Invalid container name.' }
function Invoke-CheckedDocker {
    param([string[]]$DockerArguments)
    & docker @DockerArguments
    if ($LASTEXITCODE -ne 0) { throw ('Docker operation failed (exit ' + $LASTEXITCODE + '). No later step was run.') }
}

# No volume reset, no rerun of previous migrations, no password written to output.
# Resolve only database/user names; passwords are never passed as arguments.
$databaseMetadata = @(Invoke-CheckedDocker -DockerArguments @('exec',$ContainerName,'printenv','POSTGRES_USER','POSTGRES_DB'))
if ($databaseMetadata.Count -ne 2) { throw 'POSTGRES_USER and POSTGRES_DB must be configured on the container.' }
$databaseUser = $databaseMetadata[0].Trim()
$databaseName = $databaseMetadata[1].Trim()
if ($databaseUser -notmatch '^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,62}$' -or $databaseName -notmatch '^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,62}$') { throw 'Database/user name requires a manual migration with your PostgreSQL administrator.' }
$databaseMetadata = $null
$suffix = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$containerBackup = '/tmp/wood-erp-before-administration-' + $suffix + '.dump'
$localBackup = Join-Path $projectRoot ('before-administration-' + $suffix + '.dump')
$containerMigration = '/tmp/wood-erp-administration-' + $suffix + '.sql'
Write-Host 'Checking PostgreSQL and required existing schema...'
Invoke-CheckedDocker -DockerArguments @('exec',$ContainerName,'psql','-U',$databaseUser,'-d',$databaseName,'-v','ON_ERROR_STOP=1','-c','SELECT count(*) FROM production_completions;')
Write-Host 'Creating database backup before migration 018...'
Invoke-CheckedDocker -DockerArguments @('exec',$ContainerName,'pg_dump','-U',$databaseUser,'-d',$databaseName,'-Fc','-f',$containerBackup)
# docker cp preserves binary dump bytes even in Windows PowerShell 5.1.
Invoke-CheckedDocker -DockerArguments @('cp',($ContainerName + ':' + $containerBackup),$localBackup)
if ((Get-Item -LiteralPath $localBackup).Length -eq 0) { throw 'Backup is empty; migration was not applied.' }
Write-Host ('Backup saved: ' + $localBackup)
Invoke-CheckedDocker -DockerArguments @('cp',$migrationPath,($ContainerName + ':' + $containerMigration))
Invoke-CheckedDocker -DockerArguments @('exec',$ContainerName,'psql','-U',$databaseUser,'-d',$databaseName,'-v','ON_ERROR_STOP=1','-f',$containerMigration)
Invoke-CheckedDocker -DockerArguments @('exec',$ContainerName,'psql','-U',$databaseUser,'-d',$databaseName,'-v','ON_ERROR_STOP=1','-c','SELECT factory_name,version FROM program_settings; SELECT count(*) AS users_with_session_version FROM users WHERE session_version IS NOT NULL;')
Write-Host 'Administration schema is ready. Restart the API and rebuild/reopen the desktop app.'
Write-Host 'This creates a backup file; a separate restore rehearsal is still required.'
