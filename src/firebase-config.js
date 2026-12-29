// From Firebase console > Project settings > Your apps. These web keys are public by design;
// the security rules in firestore.rules are what protect the data.
export const firebaseConfig = {
  apiKey: 'AIzaSyAfQ_jvQq2D0b8jHFBd4guwRNoNo2eplaI',
  authDomain: 'annie-typing.firebaseapp.com',
  projectId: 'annie-typing',
  storageBucket: 'annie-typing.firebasestorage.app',
  messagingSenderId: '825719823885',
  appId: '1:825719823885:web:edf574bccafacf5cce7f44',
};
export const configured = !firebaseConfig.apiKey.startsWith('PASTE');
