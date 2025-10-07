# Diagnóstico de Usuarios - GPDAN

## Problema Reportado
No se puede hacer login como 'comercial' / 'comercial123'

## Posibles Causas

### 1. Usuario no existe en Firebase
- Ir a Firebase Console: https://console.firebase.google.com/project/gpdan-26387/firestore/data/~2Fusers
- Buscar documento con campo `username: "comercial"`
- Si NO existe, crear usuario desde el panel de login (Herramientas del sistema > Crear/Actualizar Usuarios)

### 2. Usuario marcado como eliminado
- Verificar en Firebase que el usuario 'comercial' tenga:
  ```json
  {
    "username": "comercial",
    "activo": true,
    "eliminado": false  // <-- IMPORTANTE
  }
  ```
- Si `eliminado: true`, cambiar a `false` manualmente en Firebase

### 3. Usuario sin campo 'eliminado'
- Si el usuario fue creado antes de la actualización, puede NO tener el campo `eliminado`
- Esto debería funcionar bien (el filtro `!u.eliminado` lo dejará pasar)
- Pero para estar seguros, agregar manualmente: `eliminado: false`

### 4. Problema con persistencia offline
- La nueva configuración de `enableIndexedDbPersistence` puede causar conflictos
- Solución temporal: Deshabilitar en `firebase.js` línea 27

## Pasos para Solucionar

### Opción A: Desde el Panel de Login
1. Abrir la aplicación en http://localhost:3000
2. Hacer clic en "Herramientas del sistema"
3. Hacer clic en "🔍 Verificar Usuarios" - Esto mostrará en consola qué usuarios existen
4. Si comercial NO aparece, hacer clic en "🔧 Crear/Actualizar Usuarios"
5. Intentar login nuevamente

### Opción B: Desde Firebase Console
1. Ir a: https://console.firebase.google.com/project/gpdan-26387/firestore/data/~2Fusers
2. Buscar todos los documentos
3. Eliminar documentos vacíos o corruptos (sin campos importantes)
4. Verificar que 'comercial' exista con estos campos mínimos:
   ```
   username: comercial
   role: comercial
   activo: true
   eliminado: false
   nombre: Área Comercial
   email: comercial@gpdan.com
   ```
5. Si no existe, crearlo manualmente o desde el panel

### Opción C: Deshabilitar persistencia offline temporalmente
Si las opciones anteriores no funcionan:

1. Editar `c:\Users\SEBASTIAN\Desktop\DANBRED\client\src\firebase.js`
2. Comentar líneas 27-39:
   ```javascript
   // TEMPORALMENTE DESHABILITADO
   /*
   enableIndexedDbPersistence(db)
     .then(() => {
       console.log('✅ Persistencia offline de Firestore habilitada');
     })
     .catch((err) => {
       if (err.code === 'failed-precondition') {
         console.warn('⚠️ Persistencia offline: Múltiples pestañas abiertas, solo una puede tener persistencia');
       } else if (err.code === 'unimplemented') {
         console.warn('⚠️ Persistencia offline no soportada en este navegador');
       } else {
         console.error('❌ Error habilitando persistencia offline:', err);
       }
     });
   */
   ```
3. Guardar y recargar la app

## Credenciales del Sistema

```
admin / admin123 (admin)
laboratorio1 / lab123 (laboratorio)
laboratorio2 / lab123 (laboratorio)
laboratorio3 / lab123 (laboratorio)
laboratorio4 / lab123 (laboratorio)
comercial / comercial123 (comercial)  <-- ESTE ES EL QUE NO FUNCIONA
cliente1 / cliente123 (cliente)
```

## Logs a Verificar en Consola del Navegador

Al intentar login, deberías ver:
```
Intentando autenticar usuario: comercial
Usuarios activos encontrados: X
```

Si sale "Usuarios activos encontrados: 0", el problema es que NO HAY usuarios en Firebase o TODOS están eliminados.

Si sale "Usuario no encontrado, inactivo o eliminado: comercial", el usuario:
- No existe en Firebase, O
- Tiene activo: false, O  
- Tiene eliminado: true
