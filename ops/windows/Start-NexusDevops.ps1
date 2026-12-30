<#
.SYNOPSIS
  Old name of Start-NexusenaDevops.ps1. Logon tasks registered before the NEXUSENA rename still start this path.
#>
[CmdletBinding()]
param(
  [ValidateRange(1024, 65535)][int]$Port = 3000,
  [string]$NodePath = '',
  [string]$RepoRoot = ''
)
& (Join-Path $PSScriptRoot 'Start-NexusenaDevops.ps1') -Port $Port -NodePath $NodePath -RepoRoot $RepoRoot
exit $LASTEXITCODE
