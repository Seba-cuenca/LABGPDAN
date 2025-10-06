# 🧪 PLAN DE PRUEBAS COMPLETO - GPDAN Sistema

## ⚙️ PRE-REQUISITOS

### 1. Verificar Deploy
- Ve a: https://app.netlify.com/sites/labgpdanv2/deploys
- Verifica que el último deploy `872ae12` esté **Published** (verde)
- Espera 2-3 minutos si aún está procesando

### 2. Crear Usuarios del Sistema
1. Abre https://labgpdanv2.netlify.app en **ventana incógnito** (Ctrl+Shift+N)
2. Click en "Herramientas del sistema" (abajo del botón Ingresar)
3. Click en "🔧 Crear/Actualizar Usuarios"
4. Espera confirmación
5. Abre consola (F12) → Tab "Console" → Verás las credenciales

---

## 📋 CREDENCIALES DEL SISTEMA

```
Admin:     admin / admin123
Lab:       laboratorio / lab123
Comercial: comercial / comercial123  
Cliente:   porkal / gpdan2025
```

---

## 🧪 PRUEBA 1: USUARIO COMERCIAL

### Login
- ✅ Usuario: `comercial`
- ✅ Password: `comercial123`
- ✅ Debe entrar al **ComercialDashboard**

### Funcionalidades a Probar:

#### 1.1 Gestión de Clientes
- [ ] Ver lista de clientes (debe haber al menos 1: porkal)
- [ ] Click en "Nuevo Cliente"
- [ ] Completar formulario:
  - CUIT: `20-12345678-9`
  - Razón Social: `Granja Test SA`
  - Email: `test@granja.com`
  - Teléfono: `011-1234-5678`
  - **📅 Días para Realizar Pedidos**: Marcar martes, jueves
  - **🚚 Días de Entrega**: Marcar miércoles, viernes
- [ ] Click "Crear Cliente"
- [ ] Verificar que aparece en la lista con las credenciales generadas
- [ ] Verificar que se muestra el recuadro gris con los días configurados

#### 1.2 Editar Cliente
- [ ] Click en "✏️ Editar" en el cliente recién creado
- [ ] Verificar que el modal muestra los días seleccionados
- [ ] Cambiar días de pedido y entrega
- [ ] Guardar cambios
- [ ] Verificar que se actualiza la visualización

#### 1.3 Eliminar Cliente
- [ ] Click en "🗑️ Eliminar" en el cliente test
- [ ] Ingresar motivo: "Prueba de eliminación"
- [ ] Confirmar eliminación
- [ ] Verificar que desaparece de la lista

---

## 🧪 PRUEBA 2: USUARIO ADMIN

### Login
- ✅ Logout del comercial
- ✅ Usuario: `admin`
- ✅ Password: `admin123`
- ✅ Debe entrar al **LaboratorioDashboard** con tabs extras

### Funcionalidades a Probar:

#### 2.1 Ver Clientes Eliminados
- [ ] Click en tab "Gestión de Clientes"
- [ ] Click en botón "🗑️ Ver Eliminados (1)"
- [ ] Debe aparecer el cliente que comercial eliminó
- [ ] Verificar que muestra:
  - Fondo amarillo
  - Badge "🗑️ Eliminado"
  - Fecha de eliminación
  - Motivo: "Prueba de eliminación"
  - Eliminado por: "comercial"

#### 2.2 Eliminar Permanentemente
- [ ] Click en "💀 Eliminar Permanentemente"
- [ ] Confirmar en el alert
- [ ] Ingresar motivo en el prompt: "Limpieza de pruebas"
- [ ] Verificar mensaje de éxito
- [ ] Click en "👤 Ver Activos"
- [ ] Verificar que hay menos clientes

#### 2.3 Crear Cliente desde Admin
- [ ] Click "Nuevo Cliente"
- [ ] Crear cliente "Granja Admin Test"
- [ ] Verificar que aparece en lista activos
- [ ] Verificar credenciales generadas

---

## 🧪 PRUEBA 3: USUARIO CLIENTE (porkal)

### Login
- ✅ Logout del admin
- ✅ Usuario: `porkal`
- ✅ Password: `gpdan2025`
- ✅ **NO debe dar pantalla violeta** (error arreglado)
- ✅ Debe entrar al **ClienteDashboard**

### Funcionalidades a Probar:

#### 3.1 Crear Pedido
- [ ] Click en "Nuevo Pedido"
- [ ] Seleccionar raza: Yorkshire
- [ ] Ingresar cantidad: 50
- [ ] Seleccionar tipo: Postcervical
- [ ] Click "Agregar al Pedido"
- [ ] Verificar que aparece en la tabla
- [ ] Seleccionar fecha de llegada: mañana
- [ ] Observaciones: "Pedido de prueba"
- [ ] Click "Crear Pedido"
- [ ] Verificar mensaje de éxito
- [ ] Verificar que aparece en "Mis Pedidos"

#### 3.2 Ver Pedidos
- [ ] Verificar que muestra el pedido recién creado
- [ ] Estado debe ser "pendiente" o "en_proceso"
- [ ] Click en "Ver Seguimiento"
- [ ] Verificar timeline del pedido

---

## 🧪 PRUEBA 4: USUARIO LABORATORIO

### Login
- ✅ Logout del cliente
- ✅ Usuario: `laboratorio`
- ✅ Password: `lab123`
- ✅ Debe entrar al **LaboratorioDashboard**

### Funcionalidades a Probar:

#### 4.1 Gestionar Pedidos
- [ ] Tab "Pedidos" debe mostrar el pedido de porkal
- [ ] Click en el pedido
- [ ] Cambiar estado a "en_proceso"
- [ ] Ingresar motivo: "Iniciando producción"
- [ ] Verificar que cambia el estado
- [ ] Cambiar a "listo"
- [ ] Cambiar a "en_viaje"
- [ ] Ingresar chofer y patente
- [ ] Verificar timeline

#### 4.2 Enviar Notificación
- [ ] Click "📨 Enviar Notificación"
- [ ] Escribir mensaje: "Su pedido está en camino"
- [ ] Enviar
- [ ] Verificar confirmación

#### 4.3 Generar PDF
- [ ] Click "📄 Generar PDF"
- [ ] Verificar que descarga el PDF
- [ ] Abrir PDF y verificar información

---

## 🧪 PRUEBA 5: VERIFICAR SINCRONIZACIÓN

### 5.1 Cliente ve cambios del Lab
- [ ] Login como porkal
- [ ] Verificar que el pedido cambió a "en_viaje"
- [ ] Click "Ver Seguimiento"
- [ ] Verificar que aparece el timeline completo

### 5.2 Confirmar Recepción
- [ ] Cuando el pedido esté "entregado"
- [ ] Click "✅ Confirmar Recepción"
- [ ] Seleccionar "Sin quejas"
- [ ] Confirmar
- [ ] Verificar que cambia a "recibido"

### 5.3 Admin ya NO ve pedido recibido
- [ ] Login como admin
- [ ] Tab "Pedidos"
- [ ] Verificar que el pedido recibido NO aparece (filtrado)

---

## 📊 RESUMEN DE VERIFICACIONES

### ✅ Funcionalidades Críticas:

1. **Login y Autenticación**
   - [ ] Todos los usuarios pueden loguearse
   - [ ] No hay pantalla violeta con porkal
   - [ ] Redirige al dashboard correcto según rol

2. **Comercial**
   - [ ] Puede crear clientes
   - [ ] Puede editar clientes
   - [ ] Puede eliminar clientes (soft delete)
   - [ ] Puede configurar días de pedido y entrega
   - [ ] Visualiza los días configurados en las tarjetas

3. **Admin**
   - [ ] Ve todos los clientes
   - [ ] Puede ver clientes eliminados
   - [ ] Puede eliminar permanentemente
   - [ ] Ve tabs exclusivos (Análisis, Estadísticas)

4. **Cliente**
   - [ ] Puede crear pedidos multi-item
   - [ ] Ve sus pedidos
   - [ ] Ve el seguimiento en tiempo real
   - [ ] Puede confirmar recepción

5. **Laboratorio**
   - [ ] Ve todos los pedidos activos
   - [ ] Puede cambiar estados
   - [ ] Puede enviar notificaciones
   - [ ] Genera PDFs correctamente

6. **Sincronización**
   - [ ] Los cambios se reflejan en tiempo real
   - [ ] Firebase almacena correctamente
   - [ ] Los filtros funcionan correctamente

---

## 🐛 REPORTAR PROBLEMAS

Si encuentras errores, anota:

1. **Usuario con el que ocurrió**: (admin/comercial/lab/cliente)
2. **Acción que realizabas**: (crear pedido, eliminar cliente, etc.)
3. **Error mostrado**: (mensaje en pantalla o consola)
4. **Captura de pantalla**: Si es posible
5. **Consola del navegador**: F12 → Console → Copiar errores rojos

---

## ✅ CHECKLIST FINAL

Después de todas las pruebas:

- [ ] Todos los usuarios pueden loguearse
- [ ] Comercial puede gestionar clientes con días
- [ ] Admin puede ver y eliminar clientes eliminados
- [ ] Cliente (porkal) no da error y puede pedir
- [ ] Laboratorio puede procesar pedidos
- [ ] PDFs se generan correctamente
- [ ] Notificaciones funcionan
- [ ] Sincronización en tiempo real funciona
- [ ] No hay errores en consola

---

## 🎯 RESULTADO ESPERADO

Al completar todas las pruebas:

✅ **Sistema completamente funcional**
✅ **Flujo completo: Comercial → Cliente → Lab → Admin**
✅ **Configuración de días operativa**
✅ **Gestión de eliminados operativa**
✅ **Usuario porkal arreglado**
✅ **Sin errores de pantalla violeta**

---

**Tiempo estimado de pruebas**: 20-30 minutos
**Deploy actual**: `872ae12`
**Última actualización**: 2025-10-06 20:06
