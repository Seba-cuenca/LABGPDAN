# 🔄 FLUJO COMPLETO DE COMUNICACIÓN ENTRE USUARIOS

## 📋 OBJETIVO
Verificar que TODOS los usuarios pueden comunicarse correctamente y que los cambios se sincronizan en tiempo real.

---

## 🎯 PRUEBA 1: COMERCIAL → CLIENTE (Creación)

### **Participantes**: COMERCIAL + CLIENTE

### **Pasos**:
1. **Login como COMERCIAL** (`comercial` / `comercial123`)
2. Click "➕ Nuevo Cliente"
3. Completa formulario:
   - Nombre Fantasía: `Test Sync`
   - Razón Social: `Test Sync SA`
   - CUIT: `20-88888888-8`
   - Email: `testsync@test.com`
   - Teléfono: `011-9999-9999`
   - **Días para Realizar Pedidos**: Marcar martes, jueves, sábado
   - **Días de Entrega**: Marcar miércoles, viernes, domingo
   - (completar resto de campos)
4. Click "Crear Cliente"
5. **Anota credenciales**: `test-sync / GPDAN2025`

### **Verificación**:
- ✅ Mensaje de éxito mostrado
- ✅ Cliente aparece en lista del comercial
- ✅ Se muestra recuadro con días configurados

### **Ahora como CLIENTE**:
6. **Logout** del comercial
7. **Login como test-sync** (`test-sync` / `GPDAN2025`)
8. ✅ **DEBE entrar al ClienteDashboard SIN pantalla violeta**
9. ✅ Dashboard debe mostrar "Mis Pedidos" vacío
10. ✅ Botón "Nuevo Pedido" debe estar disponible

**✅ RESULTADO ESPERADO**: El cliente creado por comercial puede loguearse correctamente.

---

## 🎯 PRUEBA 2: CLIENTE → LABORATORIO (Crear Pedido)

### **Participantes**: CLIENTE + LABORATORIO

### **Pasos**:
1. **Continúa como test-sync** (del paso anterior)
2. Click "Nuevo Pedido"
3. Formulario de pedido:
   - Selecciona raza: **Yorkshire**
   - Cantidad: **50**
   - Tipo: **Postcervical**
   - Click "Agregar al Pedido"
   
4. Agrega otro item:
   - Selecciona raza: **Duroc**
   - Cantidad: **30**
   - Tipo: **Precervical**
   - Click "Agregar al Pedido"

5. Completa pedido:
   - Fecha de llegada: **Mañana**
   - Observaciones: "Pedido de prueba sincronización"
   - Click "Crear Pedido"

6. ✅ Mensaje de éxito
7. ✅ Pedido aparece en "Mis Pedidos"
8. ✅ Estado: "pendiente" o "registrado"

### **Verificación en LABORATORIO**:
9. **Abre otra ventana incógnito** (no cierres la del cliente)
10. Login como **laboratorio1** (`laboratorio1` / `lab123`)
11. ✅ **El pedido del cliente DEBE aparecer automáticamente** (sincronización en tiempo real)
12. Verifica que muestra:
    - Cliente: Test Sync
    - 2 items (Yorkshire 50, Duroc 30)
    - Observaciones: "Pedido de prueba sincronización"
    - Estado: pendiente/registrado

**✅ RESULTADO ESPERADO**: El pedido del cliente aparece INMEDIATAMENTE en el laboratorio sin refrescar.

---

## 🎯 PRUEBA 3: LABORATORIO → CLIENTE (Cambio de Estado)

### **Participantes**: LABORATORIO + CLIENTE

### **Pasos**:
1. **Continúa como laboratorio1** (ventana incógnito)
2. Click en el pedido de "Test Sync"
3. Click "Cambiar Estado"
4. Selecciona: **En proceso**
5. Motivo: "Iniciando producción"
6. Click "Cambiar Estado"
7. ✅ Estado cambia a "en_proceso"

### **Verificación en CLIENTE**:
8. **Vuelve a la ventana del cliente** (test-sync)
9. ✅ **El estado DEBE cambiar automáticamente a "En proceso"** (sin refrescar)
10. Click "Ver Seguimiento"
11. ✅ Timeline debe mostrar:
    - ✅ Registrado (fecha/hora)
    - ✅ En proceso (fecha/hora + motivo)

### **Continuar ciclo completo**:
12. **Vuelve al laboratorio**
13. Cambia estado a: **Listo**
14. Motivo: "Producción completada"
15. ✅ Cliente ve cambio automático

16. Cambia estado a: **En viaje**
17. Chofer: "Juan Pérez"
18. Patente: "ABC123"
19. ✅ Cliente ve cambio automático

20. Cambia estado a: **Entregado**
21. ✅ Cliente ve cambio automático

### **Cliente confirma recepción**:
22. **En ventana del cliente**
23. Click "✅ Confirmar Recepción"
24. Selecciona: "Sin quejas"
25. Click "Confirmar"
26. ✅ Estado cambia a "recibido"

### **Verificar en laboratorio**:
27. **Vuelve al laboratorio**
28. ✅ **El pedido debe desaparecer de la lista** (filtrado automático de pedidos recibidos)

**✅ RESULTADO ESPERADO**: Todos los cambios de estado se sincronizan en tiempo real entre lab y cliente.

---

## 🎯 PRUEBA 4: LABORATORIO → CLIENTE (Notificación)

### **Participantes**: LABORATORIO + CLIENTE

### **Pasos**:
1. Cliente hace **otro pedido** (repetir PRUEBA 2)
2. **Laboratorio** cambia a "en_proceso"
3. Click "📨 Enviar Notificación"
4. Mensaje: "Su pedido está siendo preparado"
5. Click "Enviar"

### **Verificación**:
6. ✅ Mensaje de éxito en laboratorio
7. **Vuelve al cliente**
8. ✅ **Debe aparecer notificación** en el dashboard
9. ✅ Timeline debe mostrar la notificación

**✅ RESULTADO ESPERADO**: Las notificaciones se envían y reciben correctamente.

---

## 🎯 PRUEBA 5: COMERCIAL → ADMIN (Eliminar Cliente)

### **Participantes**: COMERCIAL + ADMIN

### **Pasos**:
1. **Login como comercial**
2. Busca el cliente "Test Sync"
3. Click "🗑️ Eliminar"
4. **Ingresa motivo**: "Prueba de sincronización completada"
5. Confirma eliminación
6. ✅ Cliente desaparece de lista activos
7. Click "🗑️ Ver Eliminados"
8. ✅ Cliente aparece con fondo amarillo
9. ✅ Muestra motivo y fecha de eliminación

### **Verificación en ADMIN**:
10. **Abre ventana incógnito**
11. Login como **admin** (`admin` / `admin123`)
12. Tab "Gestión de Clientes"
13. Click "🗑️ Ver Eliminados"
14. ✅ **El cliente eliminado por comercial DEBE aparecer**
15. ✅ Muestra:
    - Motivo: "Prueba de sincronización completada"
    - Eliminado por: "comercial"
    - Fecha de eliminación

16. Click "💀 Eliminar Permanentemente"
17. Motivo: "Limpieza de pruebas"
18. Confirmar
19. ✅ Cliente desaparece completamente

### **Verificar en comercial**:
20. **Vuelve a ventana del comercial**
21. Refresca o ve a "Ver Eliminados"
22. ✅ **El cliente ya NO debe aparecer** (fue eliminado permanentemente)

**✅ RESULTADO ESPERADO**: La eliminación se sincroniza entre comercial y admin.

---

## 🎯 PRUEBA 6: ADMIN → TODOS (Gestión Global)

### **Participantes**: ADMIN + todos los demás

### **Pasos como ADMIN**:
1. **Login como admin**
2. Tab "Pedidos"
3. ✅ Debe ver **TODOS los pedidos de TODOS los clientes**
4. Tab "Gestión de Clientes"
5. ✅ Debe ver **TODOS los clientes** (activos y eliminados)
6. Tab "Análisis de Quejas"
7. ✅ Debe ver estadísticas de satisfacción global

### **Crear cliente desde admin**:
8. Click "Nuevo Cliente"
9. Crear cliente "Admin Test"
10. ✅ Mensaje de éxito

### **Verificar en comercial**:
11. **Vuelve al comercial**
12. ✅ **El cliente creado por admin DEBE aparecer** en la lista

**✅ RESULTADO ESPERADO**: Admin tiene visibilidad global y sus cambios se sincronizan con otros roles.

---

## 🎯 PRUEBA 7: MÚLTIPLES LABORATORIOS (Tiempo Real)

### **Participantes**: LAB1 + LAB2 + CLIENTE

### **Pasos**:
1. Cliente crea un pedido nuevo
2. **Abre 2 ventanas incógnito**:
   - Ventana 1: Login como `laboratorio1`
   - Ventana 2: Login como `laboratorio2`
3. ✅ **Ambos labs ven el mismo pedido**

4. **En lab1**: Cambia estado a "en_proceso"
5. ✅ **En lab2**: Estado se actualiza automáticamente a "en_proceso"
6. ✅ **En cliente**: Estado se actualiza automáticamente

7. **En lab2**: Envía notificación
8. ✅ **Cliente** recibe la notificación
9. ✅ **Lab1** puede ver en timeline que lab2 envió la notificación

**✅ RESULTADO ESPERADO**: Múltiples operadores ven cambios en tiempo real entre sí.

---

## 📊 RESUMEN DE VERIFICACIONES CRÍTICAS

### **1. Creación de Usuarios**
- ✅ Comercial puede crear clientes
- ✅ Admin puede crear clientes
- ✅ Clientes creados pueden loguearse inmediatamente
- ✅ Password `GPDAN2025` funciona para todos los clientes nuevos

### **2. Sincronización en Tiempo Real**
- ✅ Pedidos del cliente aparecen instantáneamente en laboratorio
- ✅ Cambios de estado del lab se reflejan en cliente
- ✅ Notificaciones se reciben en tiempo real
- ✅ Eliminaciones se sincronizan entre comercial y admin

### **3. Flujo Completo de Pedido**
- ✅ Cliente crea pedido multi-item
- ✅ Lab ve pedido inmediatamente
- ✅ Lab cambia estados (registrado → en_proceso → listo → en_viaje → entregado)
- ✅ Cliente ve todos los cambios
- ✅ Cliente confirma recepción
- ✅ Pedido desaparece del lab (filtrado)

### **4. Gestión de Clientes**
- ✅ Comercial elimina con motivo (soft delete)
- ✅ Admin ve clientes eliminados
- ✅ Admin elimina permanentemente
- ✅ Cambios se sincronizan entre roles

### **5. Roles y Permisos**
- ✅ Cliente: Solo ve sus propios pedidos
- ✅ Laboratorio: Ve pedidos de todos los clientes
- ✅ Comercial: Gestiona clientes, no ve pedidos de producción
- ✅ Admin: Visibilidad y control total

---

## ⚠️ PROBLEMAS CONOCIDOS A VERIFICAR

### **Problema 1: Pantalla Violeta**
- **Causa**: Template literal minificado + datos incompletos del cliente
- **Solución aplicada**: Línea 152 de ClienteDashboard.js reemplazada
- **Verificar**: Login con cliente nuevo NO debe dar pantalla violeta

### **Problema 2: Login de Clientes Nuevos**
- **Causa**: Campo `password` no se guardaba directamente
- **Solución aplicada**: ComercialDashboard guarda `password` + `credencialesGeneradas.password`
- **Verificar**: Clientes creados por comercial pueden loguearse

### **Problema 3: Botón Eliminar en Admin**
- **Causa**: Nunca se agregó en la interfaz
- **Solución**: Código listo, debe agregarse manualmente
- **Verificar**: Admin tiene botón "🗑️ Eliminar" en lista de clientes activos

---

## 🎯 RESULTADO ESPERADO FINAL

Al completar TODAS las pruebas, el sistema debe demostrar:

1. ✅ **Comunicación bidireccional** entre todos los roles
2. ✅ **Sincronización en tiempo real** vía Firebase listeners
3. ✅ **Persistencia de datos** correcta en Firestore
4. ✅ **Flujo completo** desde creación de cliente hasta confirmación de entrega
5. ✅ **Gestión de eliminados** funcional entre comercial y admin
6. ✅ **Sin errores** de pantalla violeta o login fallido

---

## 📝 CHECKLIST FINAL

Después de ejecutar todas las pruebas:

- [ ] Cliente nuevo puede loguearse (GPDAN2025)
- [ ] NO hay pantalla violeta en ningún cliente
- [ ] Pedidos se sincronizan instantáneamente
- [ ] Cambios de estado se ven en tiempo real
- [ ] Notificaciones funcionan
- [ ] Eliminación de clientes sincroniza
- [ ] Admin ve todos los datos globales
- [ ] Múltiples labs ven cambios entre sí
- [ ] Timeline de pedidos se actualiza correctamente
- [ ] Botón eliminar existe en Admin

---

**Tiempo estimado**: 30-45 minutos para ejecutar todas las pruebas

**Deploy necesario**: `d008880` (último commit)

**Estado**: ⏳ Esperando deploy de Netlify para comenzar pruebas
