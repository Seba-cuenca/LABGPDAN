import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Configuración de Firebase - GPDAN Sistema
// REEMPLAZA ESTOS VALORES CON TU CONFIGURACIÓN REAL DE FIREBASE
const firebaseConfig = {
  apiKey: "AIzaSyBvOkBwNfsaMgJHVyIlzfHjGQciOiMIgOo",
  authDomain: "gpdan-26387.firebaseapp.com",
  projectId: "gpdan-26387",
  storageBucket: "gpdan-26387.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar Firestore
export const db = getFirestore(app);

// Inicializar Auth
export const auth = getAuth(app);

console.log('🔥 Firebase inicializado para proyecto:', firebaseConfig.projectId);

export default app;