# 🧪 INSTRUCCIONES DE PRUEBA - GPDAN

## ✅ Correcciones Aplicadas

1. **firebaseService.js**
   - `getUsers()` filtra eliminados por defecto
   - `authenticate()` rechaza usuarios eliminados
   - `createUser()` marca como `eliminado: false`

2. **ClienteDashboard.js**
   - `getRazasPermitidasSafe()` - Protección contra errores
   - `getUserConfig()` - Try-catch robusto
   - `getDefaultConfig()` - Config por defecto separada

3. **firebase.js**
   - Persistencia offline habilitada

---

## 🚀 PASOS PARA PROBAR

### 1. Arrancar el Servidor

```bash
cd c:\Users\SEBASTIAN\Desktop\DANBRED\client
npm start
```

**Esperar a que se abra el navegador en:** http://localhost:3000

---

### 2. PRUEBA 1: Login como Comercial

**Credenciales:**
- Usuario: `comercial`
- Contraseña: `comercial123`

**Resultado esperado:**
✅ Debe entrar al Panel Comercial

**Si falla:**
- Abrir consola del navegador (F12)
- En la pantalla de login, hacer clic en "Herramientas del sistema"
- Hacer clic en "🔧 Crear/Actualizar Usuarios"
- Esperar mensaje de confirmación
- Intentar login nuevamente

---

### 3. PRUEBA 2: Crear Cliente de Prueba

Desde el Panel Comercial:

1. Hacer clic en **"+ Nuevo Cliente"**

2. Llenar el formulario:
   ```
   CUIT: 20-99999999-9
   Razón Social: CLIENTE PRUEBA SA
   Nombre Fantasía: Cliente Prueba
   Email: prueba@test.com
   Teléfono: 011-1234-5678
   Dirección: Calle Test 123
   Ciudad: Buenos Aires
   Provincia: Buenos Aires
   Código Postal: 1000
   ```

3. Hacer clic en **"Crear Cliente"**

4. **IMPORTANTE:** Copiar las credenciales que aparecen:
   ```
   Usuario: prueba_XXXXX (copiar exactamente)
   Contraseña: XXXXXXXXXX (copiar exactamente)
   ```

5. Hacer **Logout** (botón arriba a la derecha)

---

### 4. PRUEBA 3: Login con el Nuevo Cliente (LA CRÍTICA)

**Usar las credenciales copiadas en el paso anterior**

**Resultado esperado:**
✅ Debe entrar al Dashboard del Cliente **SIN PANTALLA VIOLETA**
✅ Debe ver:
   - Formulario para crear pedidos
   - Selector de razas (Yorkshire, Duroc, Landrace)
   - Botón "Crear Pedido"

**Si sale PANTALLA VIOLETA:**
1. Abrir consola del navegador (F12)
2. Buscar errores en rojo
3. Copiar el error EXACTO
4. Revisar la pestaña "Console"
5. Buscar líneas que digan:
   - "Error obteniendo razas permitidas"
   - "Error obteniendo configuración de usuario"
   - "Error parseando..."

---

### 5. PRUEBA 4: Verificar Logs en Consola

Con F12 abierto (pestaña Console), deberías ver:

**Al cargar la app:**
```
✅ Persistencia offline de Firestore habilitada
```

**Al hacer login:**
```
Intentando autenticar usuario: [tu_usuario]
Usuarios activos encontrados: X
```

**Si aparecen errores:**
- Captura de pantalla de la consola
- Copia el error completo
- Me lo envías para debug

---

### 6. PRUEBA 5: Eliminar Cliente y Verificar No Puede Loguearse

1. Login como **admin** (admin / admin123)
2. Ir a pestaña **"Gestión de Clientes"**
3. Hacer clic en **"👥 Ver Clientes Eliminados"** para alternar
4. Encontrar el cliente de prueba
5. Hacer clic en **"🗑️ Eliminar"**
6. Confirmar eliminación
7. **Logout**
8. Intentar login con el cliente eliminado

**Resultado esperado:**
❌ "Usuario no encontrado o cuenta inactiva"

---

## 🔧 SOLUCIÓN DE PROBLEMAS

### Problema: No aparece el usuario comercial

**Solución:**
1. En pantalla de login, clic en "Herramientas del sistema"
2. Clic en "🔍 Verificar Usuarios"
3. Ver en consola qué usuarios existen
4. Si falta comercial, clic en "🔧 Crear/Actualizar Usuarios"

### Problema: Pantalla violeta persiste

**Causas posibles:**
1. **Datos corruptos en Firebase** - Limpiar documentos vacíos
2. **LocalStorage corrupto** - Limpiar: F12 > Application > Local Storage > Clear
3. **Caché del navegador** - Ctrl+Shift+Delete > Borrar caché

**Debug:**
```javascript
// Ejecutar en consola del navegador (F12):
localStorage.clear()
location.reload()
```

### Problema: No arranca npm start

**Soluciones:**
```bash
# 1. Limpiar node_modules y reinstalar
cd c:\Users\SEBASTIAN\Desktop\DANBRED\client
rm -r node_modules
npm install
npm start

# 2. Verificar puerto 3000 no está ocupado
netstat -ano | findstr :3000
# Si hay algo, matar el proceso

# 3. Verificar versión de Node
node --version
# Debe ser >= 14.0.0
```

---

## 📊 CHECKLIST DE PRUEBAS

- [ ] ✅ Login como comercial funciona
- [ ] ✅ Puedo crear un nuevo cliente
- [ ] ✅ Copio las credenciales del nuevo cliente
- [ ] ✅ Login con nuevo cliente SIN pantalla violeta
- [ ] ✅ Dashboard del cliente se ve correctamente
- [ ] ✅ Puedo crear un pedido de prueba
- [ ] ✅ Como admin, puedo eliminar el cliente de prueba
- [ ] ✅ El cliente eliminado NO puede loguearse
- [ ] ✅ No hay errores en consola del navegador

---

## 🎯 RESULTADO FINAL ESPERADO

**Antes de las correcciones:**
- ❌ Nuevos clientes → Pantalla violeta
- ❌ Clientes eliminados podían loguearse
- ❌ Datos inconsistentes entre Firebase y app

**Después de las correcciones:**
- ✅ Nuevos clientes → Dashboard funcional
- ✅ Clientes eliminados rechazados en login
- ✅ Datos sincronizados correctamente
- ✅ Manejo robusto de errores
- ✅ Persistencia offline mejorada

---

## 📞 SI ALGO FALLA

Envíame:
1. Captura de pantalla del error
2. Logs completos de la consola del navegador (F12)
3. El paso exacto donde falla
4. El error exacto que aparece

¡ÉXITO! 🚀
