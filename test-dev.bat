@echo off
echo ========================================
echo GPDAN - PRUEBA EN DESARROLLO
echo ========================================
echo.

echo Copiando imagenes al public...
cd client
copy ..\*.jpg public\ 2>nul
copy ..\*.webp public\ 2>nul
copy ..\*.png public\ 2>nul

echo.
echo Iniciando servidor de desarrollo...
echo.
echo ========================================
echo SERVIDOR DE DESARROLLO INICIADO
echo ========================================
echo.
echo Abre: http://localhost:3000
echo.
echo VERIFICA QUE FUNCIONE:
echo 1. Fondo de pantalla con imagenes rotando
echo 2. Login con: admin / admin123
echo 3. Dashboard se carga sin errores
echo.
echo Si funciona aqui, haremos el build
echo.
echo Presiona Ctrl+C para detener
echo ========================================

npm start