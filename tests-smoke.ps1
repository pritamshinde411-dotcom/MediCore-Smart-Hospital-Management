# Run this after starting MediCore to verify the local services.
$ErrorActionPreference = 'Stop'
$checks = @(
  @{ Name = 'Node API'; Url = 'http://127.0.0.1:3000/api/health' },
  @{ Name = 'Python analytics'; Url = 'http://127.0.0.1:5001/health' },
  @{ Name = 'Java operations'; Url = 'http://127.0.0.1:5002/health' }
)
foreach ($check in $checks) {
  $result = Invoke-RestMethod -Uri $check.Url -Method Get
  Write-Host "PASS  $($check.Name)" -ForegroundColor Green
  $result | ConvertTo-Json -Compress | Write-Host
}
