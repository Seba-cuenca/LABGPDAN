@echo off
echo ========================================
echo GPDAN - BUILD PARA NETLIFY
echo ========================================
echo.

echo 1. Limpiando build anterior...
if exist client\build rmdir /s /q client\build

echo.
echo 2. Instalando dependencias...
cd client
call npm install
if errorlevel 1 (
    echo ERROR: Fallo la instalacion
    pause
    exit /b 1
)

echo.
echo 3. Copiando imagenes al public...
copy ..\*.jpg public\ 2>nul
copy ..\*.png public\ 2>nul  
copy ..\*.webp public\ 2>nul

echo.
echo 4. Creando build de produccion...
call npm run build
if errorlevel 1 (
    echo ERROR: Fallo el build
    pause
    exit /b 1
)

cd ..

echo.
echo ========================================
echo BUILD COMPLETADO!
echo ========================================
echo.
echo PARA SUBIR A NETLIFY:
echo.
echo OPCION 1 - Drag & Drop:
echo 1. Ve a https://netlify.com
echo 2. Arrastra la carpeta 'client\build' completa
echo.
echo OPCION 2 - Git Deploy:
echo 1. Sube todo el proyecto a GitHub
echo 2. Conecta el repo en Netlify
echo 3. Netlify usara el archivo netlify.toml automaticamente
echo.
echo OPCION 3 - Netlify CLI:
echo 1. npm install -g netlify-cli
echo 2. netlify deploy --prod --dir=client/build
echo.
echo La app usara Firebase automaticamente en produccion
echo ========================================

pause