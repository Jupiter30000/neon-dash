# Сборка установщика и настоящий запуск игры на Windows: из архива и после установки
$ErrorActionPreference = 'Stop'
$work = Join-Path $env:RUNNER_TEMP 'nd'
Expand-Archive -Path release/NEON-DASH-Windows.zip -DestinationPath "$work/zip" -Force
$app = (Get-Item "$work/zip/NEON DASH-win32-x64").FullName

function Test-Game($exe) {
  $env:NEON_SMOKE = '1'
  $p = Start-Process -FilePath $exe -PassThru
  $null = $p.Handle
  if (-not $p.WaitForExit(120000)) { $p.Kill(); throw "Игра не ответила: $exe" }
  Remove-Item Env:NEON_SMOKE
  if ($p.ExitCode -ne 0) { throw "Проверка запуска не пройдена (код $($p.ExitCode)): $exe" }
  Write-Host "Запуск проверен: $exe"
}
function Invoke-Wait($exe, $arguments) {
  $p = Start-Process -FilePath $exe -ArgumentList $arguments -PassThru
  $null = $p.Handle
  if (-not $p.WaitForExit(300000)) { $p.Kill(); throw "Зависло: $exe" }
  if ($p.ExitCode -ne 0) { throw "Код $($p.ExitCode): $exe" }
}

# Приложение должно быть 64-разрядным для Intel/AMD (машина 0x8664 в заголовке PE)
$bytes = [IO.File]::ReadAllBytes("$app/NEON DASH.exe")
$machine = [BitConverter]::ToUInt16($bytes, [BitConverter]::ToInt32($bytes, 0x3C) + 4)
if ($machine -ne 0x8664) { throw ('Не x64: 0x{0:X}' -f $machine) }
Write-Host 'Архитектура: x64'
Test-Game "$app/NEON DASH.exe"

$makensis = "${env:ProgramFiles(x86)}\NSIS\makensis.exe"
if (-not (Test-Path $makensis)) { choco install nsis -y --no-progress | Out-Null }
# NSIS не находит пути с прямой косой чертой
$list = Join-Path $work 'uninstall-files.nsh'
node desktop/nsis-files.mjs $app $list
$setup = Join-Path (Get-Location) 'release\NEON-DASH-Windows-Setup.exe'
& $makensis /V2 /INPUTCHARSET UTF8 "/DAPPDIR=$app" "/DICON=$(Resolve-Path release/icon.ico)" "/DFILELIST=$list" "/DOUTFILE=$setup" desktop/installer.nsi
if ($LASTEXITCODE -ne 0) { throw 'makensis завершился с ошибкой' }

# Тихая установка в папку с пробелами, запуск и удаление; чужой файл рядом должен уцелеть
$target = "$work\Мои игры\NEON DASH"
Invoke-Wait $setup "/S /D=$target"
Test-Game "$target\NEON DASH.exe"
Set-Content "$target\чужой файл.txt" 'не удалять'
Invoke-Wait "$target\uninstall.exe" "/S _?=$target"
if (Test-Path "$target\NEON DASH.exe") { throw 'Удаление не убрало игру' }
if (-not (Test-Path "$target\чужой файл.txt")) { throw 'Удаление стёрло чужой файл' }
Write-Host 'Установка и удаление проверены'
Remove-Item release/icon.ico
