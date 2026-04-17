$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$categoriesPath = Join-Path $scriptDir 'categories.txt'
$failedPath = Join-Path $scriptDir 'failed-categories.txt'
$appPath = Join-Path $scriptDir 'app.js'

if (-not (Test-Path $categoriesPath)) {
  throw "categories.txt 파일을 찾을 수 없습니다: $categoriesPath"
}

[System.IO.File]::WriteAllText($failedPath, '', [System.Text.UTF8Encoding]::new($false))

$categoryIds = Get-Content $categoriesPath |
  ForEach-Object { $_.Trim() } |
  Where-Object { $_ }

if ($categoryIds.Count -eq 0) {
  Write-Warning "[batch] categories.txt 에 실행할 카테고리가 없습니다."
  Write-Host "[batch] failed list -> $failedPath"
  exit 0
}

for ($i = 0; $i -lt $categoryIds.Count; $i++) {
  $categoryId = $categoryIds[$i]

  Write-Host "[batch] start category $categoryId"
  node $appPath $categoryId

  if ($LASTEXITCODE -ne 0) {
    Add-Content -Path $failedPath -Value $categoryId -Encoding utf8
    Write-Warning "[batch] failed category $categoryId"
  }
  else {
    Write-Host "[batch] done category $categoryId"
  }

  # 마지막 카테고리가 아니면 2~3분(120~180초) 랜덤 대기
  if ($i -lt $categoryIds.Count - 1) {
    $waitSeconds = Get-Random -Minimum 120 -Maximum 181
    Write-Host "[batch] waiting $waitSeconds seconds before next category..."
    Start-Sleep -Seconds $waitSeconds
  }
}

Write-Host "[batch] failed list -> $failedPath"