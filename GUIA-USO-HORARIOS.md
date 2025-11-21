# 📖 Guía de Uso - Configuración de Horarios por Cliente

## 🎯 Objetivo
Permitir al usuario comercial configurar horarios límite personalizados para que cada cliente pueda realizar pedidos según reglas específicas de producción.

---

## 🚀 Acceso Rápido

### Credenciales:
- **Usuario:** `comercial`
- **Contraseña:** `comercial123`

### Ruta:
```
Panel Comercial → Gestión de Clientes → ✏️ Editar Cliente → 
Desplazarse hasta "⏰ Horarios Límite para Pedidos por Día"
```

---

## 📋 Paso a Paso

### 1️⃣ Ingresar al Sistema
1. Abrir la aplicación en el navegador
2. Ingresar con usuario `comercial` y contraseña `comercial123`
3. Esperar a que cargue el Panel Comercial

### 2️⃣ Seleccionar Cliente
1. En la pestaña "Gestión de Clientes"
2. Buscar el cliente que deseas configurar
3. Hacer clic en el botón "✏️ Editar"

### 3️⃣ Navegar a Configuración de Horarios
1. En el modal que se abre, desplazarse hacia abajo
2. Buscar la sección "⏰ Horarios Límite para Pedidos por Día"
3. Verás 7 cards, una por cada día de la semana

### 4️⃣ Configurar Horario General
Para cada día, puedes configurar el horario límite general:

**Ejemplo: Lunes**
```
Lunes: [Hasta las] [23:00] [hs]
```

Esto significa que el cliente puede pedir los lunes hasta las 23:00 hs.

### 5️⃣ Agregar Horarios Específicos (Cortes)
Si necesitas horarios diferentes según el día de llegada:

1. Hacer clic en "➕ Agregar horario específico"
2. Seleccionar el día de llegada en el dropdown
3. Configurar el horario límite para ese día
4. Repetir para agregar más cortes

**Ejemplo: Lunes con corte para martes**
```
Lunes: Hasta las 23:00 hs

Horarios específicos según día de llegada:
  Para llegada el [Martes ▼] hasta las [12:00] [❌]
```

### 6️⃣ Eliminar Cortes
Si necesitas eliminar un horario específico:
- Hacer clic en el botón "❌" al lado del corte que deseas eliminar

### 7️⃣ Guardar Cambios
1. Revisar toda la configuración
2. Hacer clic en "✅ Guardar Cambios" al final del modal
3. Esperar el mensaje de confirmación
4. Cerrar el modal

---

## 💡 Ejemplos Prácticos

### Ejemplo 1: Cliente Estándar
**Granja Los Pinos** - Horarios simples

```
Lunes:    Hasta 23:00 hs
Martes:   Hasta 23:00 hs
Miércoles: Hasta 23:00 hs
Jueves:   Hasta 23:00 hs
Viernes:  Hasta 20:00 hs (cierre temprano)
Sábado:   Hasta 00:00 hs (no produce)
Domingo:  Hasta 23:00 hs
```

**Sin cortes específicos** - El cliente puede pedir hasta el horario indicado cualquier día.

---

### Ejemplo 2: Cliente con Restricciones
**Granja San Martín** - Horarios según día de llegada

```
Lunes:
  - General: Hasta 23:00 hs
  - Para llegada el martes: Hasta 12:00 hs
  
Martes:
  - General: Hasta 12:00 hs
  - Para llegada el miércoles: Hasta 12:00 hs
  
Miércoles:
  - General: Hasta 23:00 hs
  - Para llegada el jueves: Hasta 23:00 hs
```

**Interpretación:**
- Si el cliente pide un lunes para que llegue el martes, debe hacerlo antes de las 12:00 hs del lunes
- Si pide un lunes para que llegue otro día (no martes), puede hacerlo hasta las 23:00 hs

---

### Ejemplo 3: Cliente Complejo
**Granja El Progreso** - Múltiples restricciones

```
Viernes:
  - General: Hasta 20:00 hs
  - Para llegada el sábado: Hasta 15:00 hs
  - Para llegada el domingo: Hasta 12:00 hs
  - Para llegada el lunes: Hasta 18:00 hs
```

**Interpretación:**
- Pedido para sábado: Debe hacerse antes de las 15:00 hs del viernes
- Pedido para domingo: Debe hacerse antes de las 12:00 hs del viernes
- Pedido para lunes: Debe hacerse antes de las 18:00 hs del viernes
- Pedido para cualquier otro día: Puede hacerse hasta las 20:00 hs del viernes

---

## 🎨 Interfaz Visual

### Card de Día (Ejemplo: Lunes)
```
┌─────────────────────────────────────────────────────┐
│ Lunes:  Hasta las [23:00] hs                        │
│                                                      │
│ Horarios específicos según día de llegada:          │
│                                                      │
│ Para llegada el [Martes ▼] hasta las [12:00] [❌]  │
│ Para llegada el [Jueves ▼] hasta las [18:00] [❌]  │
│                                                      │
│ [➕ Agregar horario específico]                     │
└─────────────────────────────────────────────────────┘
```

### Sección de Ayuda
```
┌─────────────────────────────────────────────────────┐
│ 💡 Ejemplo de uso:                                  │
│                                                      │
│ Si configuras "Lunes hasta las 23:00" con un corte │
│ específico "Para llegada el martes hasta las 12:00",│
│ significa que:                                       │
│                                                      │
│ • El cliente puede pedir los lunes hasta las 23:00  │
│   hs en general                                      │
│ • Pero si quiere que llegue el martes, solo puede   │
│   pedir hasta las 12:00 hs del lunes                │
└─────────────────────────────────────────────────────┘
```

---

## ⚠️ Consideraciones Importantes

### 1. Horarios Coherentes
- El horario específico debe ser **menor o igual** al horario general
- Ejemplo válido: General 23:00, Corte para martes 12:00 ✅
- Ejemplo inválido: General 12:00, Corte para martes 23:00 ❌

### 2. Días de Llegada
- Solo puedes seleccionar días que estén habilitados en "Días permitidos para llegada"
- Si un día no está habilitado, no aparecerá en el dropdown de cortes

### 3. Múltiples Cortes
- Puedes agregar tantos cortes como necesites por día
- Cada corte debe ser para un día de llegada diferente
- Si agregas dos cortes para el mismo día, el último prevalecerá

### 4. Persistencia
- Los cambios se guardan inmediatamente en Firebase
- Si cierras el modal sin guardar, los cambios se perderán
- Siempre verifica el mensaje de confirmación después de guardar

---

## 🔍 Verificación de Configuración

### Después de Guardar:
1. Cerrar el modal
2. Volver a abrir el cliente editado
3. Verificar que los horarios se mantienen
4. Si algo no se guardó, repetir el proceso

### Prueba con Cliente:
1. Ingresar como el cliente configurado
2. Intentar crear un pedido
3. Verificar que los horarios límite se aplican correctamente
4. Probar diferentes días y horarios

---

## 🆘 Solución de Problemas

### Problema: No se guardan los cambios
**Solución:**
1. Verificar conexión a internet
2. Verificar que Firebase esté funcionando
3. Revisar la consola del navegador (F12) por errores
4. Intentar guardar nuevamente

### Problema: No aparece la sección de horarios
**Solución:**
1. Verificar que estás en el modal de edición correcto
2. Desplazarse completamente hacia abajo
3. Actualizar la página y volver a intentar

### Problema: Los cortes no se agregan
**Solución:**
1. Verificar que hiciste clic en "➕ Agregar horario específico"
2. Configurar el día de llegada y horario
3. Guardar los cambios antes de cerrar el modal

### Problema: El cliente no ve los horarios límite
**Solución:**
1. Verificar que guardaste los cambios en el panel comercial
2. El cliente debe cerrar sesión y volver a ingresar
3. Verificar que la integración con ClienteDashboard esté completa

---

## 📊 Configuraciones Recomendadas

### Para Producción Normal:
```
Lunes a Jueves: Hasta 23:00 hs
Viernes: Hasta 20:00 hs
Sábado: Hasta 00:00 hs (no produce)
Domingo: Hasta 23:00 hs
```

### Para Producción con Anticipación:
```
Todos los días:
  - General: Hasta 23:00 hs
  - Para llegada al día siguiente: Hasta 12:00 hs
```

### Para Producción Compleja:
```
Cada día con horarios específicos según:
  - Día de llegada
  - Tipo de producto
  - Capacidad de producción
```

---

## 🎯 Mejores Prácticas

### 1. Planificación
- Definir horarios antes de configurar
- Considerar capacidad de producción
- Consultar con el laboratorio

### 2. Comunicación
- Informar al cliente sobre sus horarios
- Enviar email con la configuración
- Explicar las restricciones claramente

### 3. Revisión
- Revisar configuración periódicamente
- Ajustar según demanda
- Documentar cambios importantes

### 4. Consistencia
- Mantener horarios similares entre clientes similares
- Usar templates cuando sea posible
- Evitar configuraciones muy complejas

---

## 📞 Contacto y Soporte

Si necesitas ayuda con la configuración de horarios:

1. **Revisar esta guía** completa
2. **Ejecutar el test:** `node test-configuracion-horarios.js`
3. **Consultar el resumen:** `RESUMEN-CONFIGURACION-HORARIOS.md`
4. **Contactar soporte técnico:** soporte@gpdan.com

---

## ✅ Checklist de Configuración

Antes de finalizar, verifica:

- [ ] Todos los días tienen horario configurado
- [ ] Los horarios son coherentes (cortes ≤ general)
- [ ] Los cortes son para días habilitados
- [ ] Se guardaron los cambios correctamente
- [ ] Se verificó que persisten después de recargar
- [ ] Se informó al cliente sobre su configuración
- [ ] Se documentó la configuración especial (si aplica)

---

**¡Listo!** Ahora el cliente tiene horarios personalizados para realizar sus pedidos. 🎉

---

**Versión:** 1.0.0  
**Última actualización:** 21 de Noviembre 2025  
**Autor:** Sistema GPDAN
