# 📦 CÓMO CREAR UN PEDIDO - Guía Paso a Paso

## ✅ CORRECCIÓN APLICADA

El botón "Crear Pedido" ahora muestra claramente por qué está deshabilitado:
- Si no hay items: **"📦 Agregar Items Primero"**
- Si hay items: **"✅ Crear Pedido"**

---

## 🎯 PASOS CORRECTOS PARA CREAR UN PEDIDO

### 1️⃣ **Agregar Items al Pedido (OBLIGATORIO)**

El botón "Crear Pedido" está DESHABILITADO hasta que agregues al menos 1 item.

**Para agregar un item:**

1. **Seleccionar Raza:**
   - Hacer clic en la IMAGEN de la raza (Yorkshire, Duroc, o Landrace)
   - Debe aparecer un borde verde alrededor de la imagen seleccionada

2. **Cantidad de Dosis:**
   - Escribir un número (ejemplo: 12)
   - Debe ser mayor que 0

3. **Tipo de Dosis:**
   - Seleccionar del dropdown:
     - Post-cervical
     - Pre-cervical
     - Intra-uterina
     - etc.

4. **Hacer clic en "➕ Agregar Item"**
   - Debe aparecer mensaje: "Item agregado al pedido"
   - El formulario se limpia automáticamente
   - Puedes agregar más items si quieres

### 2️⃣ **Seleccionar Fecha de Llegada Deseada (OBLIGATORIO)**

1. Hacer clic en el campo de fecha
2. Seleccionar una fecha FUTURA (al menos 24 horas de anticipación)
3. La fecha debe ser un día permitido para tu cliente

### 3️⃣ **Observaciones (OPCIONAL)**

- Puedes agregar comentarios adicionales
- Por ejemplo: "Entrega en corral 5" o "Contactar al llegar"

### 4️⃣ **Hacer Clic en "✅ Crear Pedido"**

**IMPORTANTE:** El botón solo estará habilitado si:
- ✅ Tienes AL MENOS 1 item agregado
- ✅ Seleccionaste fecha de llegada
- ✅ Estás dentro del horario permitido

---

## 🔍 DIAGNÓSTICO CON F12 (Para Debug)

Si el botón sigue sin funcionar después de agregar items:

1. **Abrir consola del navegador:** Presiona `F12`
2. **Ir a la pestaña "Console"**
3. **Hacer clic en "Crear Pedido"**
4. **Buscar estos mensajes:**

```javascript
🔵 handleSubmit llamado
📦 Items en pedido: [...]
📅 Fecha llegada: 2025-10-XX
⏰ Verificación horarios: { puede: true/false, razon: "..." }
📝 Validación formulario: OK
```

### Posibles Errores y Soluciones:

**Error 1: "Fuera de horario para hoy"**
```
⏰ Verificación horarios: { puede: false, razon: "Fuera de horario..." }
```
**Solución:** Espera al horario permitido o contacta al admin

**Error 2: "Se requieren 24 hs de anticipación"**
```
⏰ Verificación horarios: { puede: false, razon: "Se requieren 24 hs..." }
```
**Solución:** Selecciona una fecha más adelante

**Error 3: "Debe agregar al menos un item"**
```
📝 Validación formulario: ["Debe agregar al menos un item al pedido"]
```
**Solución:** Sigue los pasos de "Agregar Items" arriba

**Error 4: "Debe seleccionar una fecha de llegada"**
```
📝 Validación formulario: ["Debe seleccionar una fecha de llegada"]
```
**Solución:** Selecciona fecha en el campo correspondiente

---

## 🎬 EJEMPLO COMPLETO PASO A PASO

### Escenario: Crear pedido de 12 dosis Yorkshire Post-cervical

1. **Clic en imagen de Yorkshire** → Se marca con borde verde
2. **Escribir "12" en Cantidad**
3. **Seleccionar "Post-cervical" del dropdown**
4. **Clic en "➕ Agregar Item"** → Mensaje: "Item agregado al pedido"
5. **Seleccionar fecha** (ejemplo: 16/10/2025)
6. **Escribir observación** (opcional): "Entrega urgente"
7. **Clic en "✅ Crear Pedido"** → Mensaje: "Pedido creado exitosamente"

---

## ✅ VERIFICAR QUE FUNCIONÓ

Después de crear el pedido:

1. ✅ El formulario se limpia automáticamente
2. ✅ Aparece mensaje verde: "Pedido creado exitosamente"
3. ✅ En la sección "Mis Pedidos" abajo debe aparecer el nuevo pedido
4. ✅ El contador de "Pedidos Registrados" aumenta

---

## 🚨 SI SIGUE SIN FUNCIONAR

**Copia EXACTAMENTE lo que aparece en la consola (F12) cuando haces clic en "Crear Pedido":**

1. Todos los mensajes azules (🔵)
2. Todos los mensajes rojos (errores)
3. Los logs de validación (📝)

**Y compártelo para debug preciso.**

---

## 🎯 CHECKLIST RÁPIDO

Antes de hacer clic en "Crear Pedido", verifica:

- [ ] ¿Agregaste AL MENOS 1 item? (clic en ➕ Agregar Item)
- [ ] ¿Seleccionaste fecha de llegada?
- [ ] ¿La fecha es al menos 24 horas en el futuro?
- [ ] ¿El botón dice "✅ Crear Pedido" (NO "📦 Agregar Items Primero")?
- [ ] ¿Estás dentro del horario permitido?

Si todas las respuestas son SÍ, el botón debe funcionar.
