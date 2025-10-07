// client/src/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Configuración real de Firebase para GPDAN
const firebaseConfig = {
  apiKey: "AIzaSyC2-pGrn8uvGHgWMsarhwR0sUzrwHmTnmE",
  authDomain: "gpdan-26387.firebaseapp.com",
  projectId: "gpdan-26387",
  storageBucket: "gpdan-26387.firebasestorage.app",
  messagingSenderId: "167073070230",
  appId: "1:167073070230:web:6c2f08d551492a1b8116b7",
  measurementId: "G-5EC5NZ5TVL"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar servicios
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = getAnalytics(app);

// Habilitar persistencia offline de Firestore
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

export default app;