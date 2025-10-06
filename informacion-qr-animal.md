# 📱 Información del QR del Animal - GPDAN Sistema

## 🔍 **¿Qué información contiene el QR del animal?**

El QR del animal en el PDF de la ficha contiene información completa y estructurada para identificación y seguimiento. Hay dos niveles de información:

### 📊 **Datos Completos Almacenados (qrAnimalData):**

```javascript
{
  tipo: 'ANIMAL_GPDAN',
  animalId: 'A001',                    // ID/Caravana del animal
  nombre: 'Pepito',                    // Nombre del animal
  raza: 'yorkshire',                   // Raza del animal
  edad: '8 meses',                     // Edad actual
  peso: '75.5 kg',                     // Peso estimado/actual
  propietario: 'Granja San Martin',    // Propietario del animal
  totalMuestras: 5,                    // Total de extracciones realizadas
  totalDosis: 125,                     // Total de dosis extraídas
  ultimaExtraccion: '2025-01-15',      // Fecha de última extracción
  empresa: 'GPDAN Argentina',          // Empresa del laboratorio
  telefono: '011-4567-8900',           // Teléfono de contacto
  contacto: 'info@gpdan.com',          // Email de contacto
  generado: '31/01/2025',              // Fecha de generación del QR
  url: 'https://gpdan.com/animal/A001' // URL para más información
}
```

### 📱 **Datos del QR Escaneado (formato compacto):**

```
GPDAN-ANIMAL:A001|Pepito|yorkshire|Granja San Martin|31/01/2025
```

**Estructura del QR:**
- `GPDAN-ANIMAL:` - Identificador del tipo de QR
- `A001` - ID/Caravana del animal
- `Pepito` - Nombre del animal
- `yorkshire` - Raza del animal
- `Granja San Martin` - Propietario
- `31/01/2025` - Fecha de generación

## 🎯 **¿Para qué sirve esta información?**

### 👨‍🔬 **En el Laboratorio:**
- **Identificación rápida** del animal durante el proceso
- **Verificación de datos** antes de la extracción
- **Historial de extracciones** previas
- **Contacto directo** con el propietario si es necesario

### 🐷 **En el Corral:**
- **Identificación inmediata** del animal
- **Datos del propietario** para contacto
- **Información de raza y edad** para manejo
- **Historial de procedimientos** realizados

### 📊 **Para el Propietario:**
- **Verificación de identidad** del animal
- **Historial completo** de extracciones
- **Datos actualizados** de peso y edad
- **Contacto directo** con GPDAN

### 🔗 **Para Terceros:**
- **Autenticidad** del documento GPDAN
- **Información básica** del animal
- **Contacto con la empresa** para verificaciones
- **Acceso a información adicional** vía URL

## 📱 **¿Cómo escanear el QR?**

### 📲 **Con cualquier app de QR:**
1. Abrir app de cámara o QR scanner
2. Apuntar al código QR en la ficha
3. El texto aparecerá como: `GPDAN-ANIMAL:A001|Pepito|yorkshire|Granja San Martin|31/01/2025`

### 🔍 **Interpretación del resultado:**
- **GPDAN-ANIMAL:** Confirma que es un QR oficial de GPDAN
- **A001:** ID único del animal en el sistema
- **Pepito:** Nombre del animal para identificación
- **yorkshire:** Raza para manejo específico
- **Granja San Martin:** Propietario para contacto
- **31/01/2025:** Fecha de generación del documento

## 🛡️ **Características de Seguridad:**

### 🔒 **Autenticidad:**
- Formato específico `GPDAN-ANIMAL:`
- Colores corporativos (bordo #8B1538)
- Información verificable en sistema

### 📊 **Trazabilidad:**
- ID único del animal
- Fecha de generación
- Empresa emisora
- Contacto para verificación

### 🎯 **Optimización:**
- **Tamaño:** 40x40 px (óptimo para escaneo)
- **Posición:** Esquina superior derecha
- **Corrección de errores:** Nivel M
- **Contraste:** Alto para mejor lectura

## 💡 **Casos de Uso Prácticos:**

### 🏥 **En Veterinaria:**
```
"Este animal (A001 - Pepito) es un Yorkshire de Granja San Martin.
Última extracción: 15/01/2025. Contacto: info@gpdan.com"
```

### 🚚 **En Transporte:**
```
"Animal identificado: A001 - Pepito
Destino: Granja San Martin
Documento generado: 31/01/2025"
```

### 📋 **En Auditoría:**
```
"QR válido de GPDAN Argentina
Animal: A001 - Pepito (Yorkshire)
Propietario verificado: Granja San Martin"
```

## 🔧 **Características Técnicas:**

### 📱 **Formato del QR:**
- **Tipo:** QR Code estándar
- **Codificación:** UTF-8
- **Nivel de corrección:** M (15% de recuperación)
- **Tamaño:** 200x200 px generado, 40x40 px en PDF

### 🎨 **Diseño:**
- **Color principal:** Bordo GPDAN (#8B1538)
- **Fondo:** Blanco (#FFFFFF)
- **Marco:** Borde corporativo
- **Etiquetas:** "ESCANEAR PARA INFO"

### 🛠️ **Compatibilidad:**
- ✅ Cualquier app de QR scanner
- ✅ Cámara de smartphone
- ✅ Lectores industriales
- ✅ Apps de inventario

## 📈 **Beneficios del Sistema:**

### ⚡ **Rapidez:**
- Identificación instantánea del animal
- Acceso inmediato a datos clave
- No requiere conexión a internet para datos básicos

### 🎯 **Precisión:**
- Elimina errores de transcripción manual
- Datos siempre actualizados al momento de generación
- Formato estandarizado

### 🔗 **Conectividad:**
- Enlace directo con el sistema GPDAN
- Posibilidad de verificación online
- Contacto inmediato con la empresa

### 📊 **Trazabilidad:**
- Historial completo del animal
- Seguimiento de procedimientos
- Documentación oficial

## 🎯 **Resumen:**

El QR del animal es una **herramienta completa de identificación y trazabilidad** que contiene:

✅ **Información básica:** ID, nombre, raza, propietario
✅ **Datos técnicos:** Edad, peso, historial de extracciones  
✅ **Contacto:** Empresa, teléfono, email
✅ **Verificación:** Fecha de generación, URL de validación
✅ **Seguridad:** Formato oficial GPDAN, colores corporativos

Es **fácil de escanear**, **completo en información** y **útil para todos los actores** del proceso: laboratorio, propietarios, veterinarios, transportistas y auditores.