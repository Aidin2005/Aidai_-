/**
 * Конфигурация Firebase.
 *
 * 1. Создайте проект на https://console.firebase.google.com
 * 2. Project settings → Your apps → Web app → скопируйте объект firebaseConfig сюда.
 * 3. Authentication → Sign-in method → включите Google.
 * 4. Authentication → Settings → Authorized domains → добавьте домен Render (например, school-schedule.onrender.com).
 * 5. Firestore Database → создайте базу и вставьте правила из файла firestore.rules.
 * 6. Впишите свою почту в ADMIN_EMAILS (здесь и в firestore.rules).
 *
 * Пока apiKey пустой, приложение работает в ДЕМО-режиме:
 * данные хранятся в localStorage браузера, вход выполняется выбором роли.
 */
window.FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

/** Почты администраторов (завуч / учебная часть). Получают полные права при первом входе. */
window.ADMIN_EMAILS = [
  // 'zavuch@school.kg'
];
