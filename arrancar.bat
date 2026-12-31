@echo off
setlocal
chcp 65001 >nul 2>nul
title Mermaid Viewer - Servidor local

rem ============================================================
rem  Arranca el visor en el primer puerto libre entre 5173 y 5273,
rem  para poder tener varios proyectos en paralelo.
rem  La busqueda vive en puerto.ps1 (mas robusto que incrustar
rem  PowerShell dentro del .bat).
rem  --bypass-lock: Vite 8 bloquea una segunda instancia del MISMO
rem  proyecto; como ya elegimos un puerto libre, se desactiva.
rem ============================================================

set "MIN=5173"
set "MAX=5273"
set "PORT="

cd /d "%~dp0app"
if not exist package.json (
  echo [ERROR] No se encuentra app\package.json. Ejecuta primero: npm install
  pause
  exit /b 1
)

echo Buscando puerto libre entre %MIN% y %MAX%...

for /f "usebackq delims=" %%P in (`powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0puerto.ps1" -Min %MIN% -Max %MAX%`) do set "PORT=%%P"

if not defined PORT (
  echo [ERROR] Ningun puerto libre entre %MIN% y %MAX%.
  pause
  exit /b 1
)

echo.
echo   Puerto: %PORT%
echo   URL:    http://localhost:%PORT%
echo   (se abrira en el navegador cuando este listo)
echo.

call npm run dev -- --port %PORT% --strictPort --bypass-lock --open

endlocal
