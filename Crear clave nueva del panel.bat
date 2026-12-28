@echo off
cd /d "%~dp0"
echo Cierra primero la ventana de GROW Envios.
node src\servidor.js --clave
pause
