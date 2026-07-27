import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCsemsFRPMBsVy6jqNVWJbA0Jp9NNTPS38",
  authDomain: "restaurant-wedsite.firebaseapp.com",
  projectId: "restaurant-wedsite",
  storageBucket: "restaurant-wedsite.firebasestorage.app",
  messagingSenderId: "414223328746",
  appId: "1:414223328746:web:88a61dd82acf329cd7be93",
  measurementId: "G-M2NL3SKXEB"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);