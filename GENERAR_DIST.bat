@echo off
title SIGCS - Generar front para publicar
cd /d "%~dp0"

set "DESTINO=%USERPROFILE%\Downloads\sigcs-front-PUBLICAR"

echo.
echo === 1/3 Compilando el front (usa .env.production) ===
call npm run build
if errorlevel 1 (
  echo.
  echo ERROR: no se pudo compilar. Revisa los mensajes de arriba.
  pause & exit /b 1
)

echo.
echo === 2/3 Copiando a %DESTINO% ===
if exist "%DESTINO%" rmdir /s /q "%DESTINO%"
xcopy "dist" "%DESTINO%\" /e /i /h /y >nul
if errorlevel 1 (
  echo ERROR: no se pudo copiar la carpeta dist.
  pause & exit /b 1
)

echo.
echo === 3/3 Listo ===
echo Copia TODO el contenido de esta carpeta (incluido .htaccess, que esta oculto)
echo dentro de sigcs.cortedelsanta.com en el Administrador de archivos de cPanel.
echo No borres .well-known ni cgi-bin del servidor.
start "" explorer "%DESTINO%"
pause
