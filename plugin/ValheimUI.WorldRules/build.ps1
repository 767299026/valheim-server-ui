# Build the bridge from a locally installed dedicated server; no game assemblies are copied.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$ServerDir)
$ErrorActionPreference = 'Stop'
$ServerDir = (Resolve-Path -LiteralPath $ServerDir).Path
$managed = Join-Path $ServerDir 'valheim_server_Data/Managed'
$core = Join-Path $ServerDir 'BepInEx/core'
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$out = Join-Path $root 'internal/agent/worldrules/ValheimUI.WorldRules.dll'
$refs = @((Join-Path $core 'BepInEx.dll'),(Join-Path $core '0Harmony.dll'))
$refs += @('assembly_valheim.dll','assembly_utils.dll','UnityEngine.dll','UnityEngine.CoreModule.dll','UnityEngine.UI.dll','netstandard.dll') | ForEach-Object { Join-Path $managed $_ }
foreach ($ref in $refs) { if (!(Test-Path -LiteralPath $ref)) { throw "Missing reference: $ref" } }
if (!(Test-Path -LiteralPath $csc)) { throw 'Missing Windows .NET Framework C# compiler' }
$refArgs = $refs | ForEach-Object { "/reference:$_" }
& $csc /nologo /target:library /optimize+ "/out:$out" @refArgs (Join-Path $PSScriptRoot 'WorldRules.cs')
if ($LASTEXITCODE -ne 0) { throw 'Bridge compilation failed' }
Get-FileHash -LiteralPath $out -Algorithm SHA256
