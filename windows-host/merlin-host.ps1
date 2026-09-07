# Merlin Windows Host — Controlled Action Executor
# -----------------------------------------------
# This script polls the Supabase action queue for pending actions,
# executes only whitelisted commands, and reports results back.
#
# Usage:
#   $env:MERLIN_SUPABASE_URL = "https://<project>.supabase.co"
#   $env:MERLIN_SERVICE_KEY  = "<service-role-key>"
#   powershell -ExecutionPolicy Bypass -File merlin-host.ps1
#
# Safety:
#   - Only actions in the whitelist below are executed.
#   - Unknown action IDs are reported as "blocked: not whitelisted".
#   - No arbitrary command execution, no file writes outside the whitelist.

param(
  [string]$SupabaseUrl = $env:MERLIN_SUPABASE_URL,
  [string]$ServiceKey  = $env:MERLIN_SERVICE_KEY,
  [int]$PollIntervalSec = 5
)

if (-not $SupabaseUrl -or -not $ServiceKey) {
  Write-Host "Error: Set MERLIN_SUPABASE_URL and MERLIN_SERVICE_KEY environment variables." -ForegroundColor Red
  Write-Host "  `$env:MERLIN_SUPABASE_URL = 'https://<project>.supabase.co'"
  Write-Host "  `$env:MERLIN_SERVICE_KEY  = '<service-role-key>'"
  exit 1
}

# Whitelist of allowed actions
$AllowedActions = @{
  "open-calculator" = { Start-Process "calc.exe" }
  "open-notepad"    = { Start-Process "notepad.exe" }
  "defender-scan"   = { Start-Process "MpCmdRun.exe" -ArgumentList "-Scan -ScanType 1" -NoNewWindow }
}

$Headers = @{
  "apikey"        = $ServiceKey
  "Authorization" = "Bearer $ServiceKey"
  "Content-Type"  = "application/json"
}

$RelayUrl = "$SupabaseUrl/functions/v1/merlin-action-relay"

Write-Host "Merlin Windows Host started. Polling every $PollIntervalSec seconds..." -ForegroundColor Cyan

while ($true) {
  try {
    # Fetch pending action
    $resp = Invoke-RestMethod -Uri "$RelayUrl/pending" -Method GET -Headers $Headers -ErrorAction Stop

    if ($resp.actions -and $resp.actions.Count -gt 0) {
      $action = $resp.actions[0]
      $actionId = $action.action_id
      $rowId = $action.id

      Write-Host "Received action: $actionId ($($action.action_name))" -ForegroundColor Yellow

      if ($AllowedActions.ContainsKey($actionId)) {
        # Mark as executing
        $body = @{ id = $rowId; status = "executing" } | ConvertTo-Json
        Invoke-RestMethod -Uri "$RelayUrl/result" -Method PUT -Headers $Headers -Body $body | Out-Null

        try {
          & $AllowedActions[$actionId]
          $result = "Executed successfully on $(Get-Date -Format 'o')"
          $status = "completed"
          Write-Host "  -> Completed" -ForegroundColor Green
        } catch {
          $result = "Execution error: $($_.Exception.Message)"
          $status = "failed"
          Write-Host "  -> Failed: $result" -ForegroundColor Red
        }

        $body = @{ id = $rowId; status = $status; result_detail = $result } | ConvertTo-Json
        Invoke-RestMethod -Uri "$RelayUrl/result" -Method PUT -Headers $Headers -Body $body | Out-Null
      } else {
        $body = @{ id = $rowId; status = "failed"; result_detail = "blocked: action '$actionId' is not whitelisted" } | ConvertTo-Json
        Invoke-RestMethod -Uri "$RelayUrl/result" -Method PUT -Headers $Headers -Body $body | Out-Null
        Write-Host "  -> Blocked (not whitelisted)" -ForegroundColor Red
      }
    }
  } catch {
    Write-Host "Polling error: $($_.Exception.Message)" -ForegroundColor DarkYellow
  }

  Start-Sleep -Seconds $PollIntervalSec
}
