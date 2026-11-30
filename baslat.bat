@echo off
setlocal
cd /d "%~dp0"
title Maharet - Yerel sunucu
echo.
echo  Maharet baslatiliyor...
echo  Klasor: %CD%
echo.
where powershell >nul 2>&1
if %ERRORLEVEL%==0 (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0baslat.ps1"
  goto :eof
)
REM PowerShell yoksa python / py dene
set PORT=4173
set URL=http://localhost:%PORT%/
where python >nul 2>&1 && (
  start "" "%URL%"
  python -m http.server %PORT%
  goto :eof
)
where py >nul 2>&1 && (
  start "" "%URL%"
  py -3 -m http.server %PORT%
  goto :eof
)
echo Bu bilgisayarda PowerShell veya Python bulunamadi.
echo Python'u https://www.python.org/downloads/ adresinden kurup tekrar baslat.bat dosyasini calistirin.
pause
