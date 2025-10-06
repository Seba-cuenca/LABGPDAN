const express = require('express');
const path = require('path');
const app = express();

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, 'client/build')));
app.use(express.static(__dirname)); // Para las imágenes en la raíz

// Ruta catch-all para SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`
========================================
GPDAN - SERVIDOR DE PRUEBA INICIADO
========================================

Abre: http://localhost:${PORT}

VERIFICA QUE FUNCIONE:
1. Fondo de pantalla con imágenes
2. Login con: admin / admin123
3. Dashboard sin errores

Presiona Ctrl+C para detener
========================================
  `);
});