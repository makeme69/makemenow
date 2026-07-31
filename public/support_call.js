import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

const firebaseConfig = {
    apiKey:"AIzaSyA5Y1FqxM9wnqKiB_Fv6-rc2kw-h33AvFg",
    authDomain:"makeme-1f29b.firebaseapp.com",
    projectId:"makeme-1f29b",
    storageBucket:"makeme-1f29b.firebasestorage.app",
    messagingSenderId:"197191209445",
    appId:"1:197191209445:web:499c8daa1678d77bee9f0c"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

const auth = getAuth(app);

const status = document.getElementById("status");
const callBtn = document.getElementById("callBtn");
const cancelBtn = document.getElementById("cancelBtn");

let currentUser = null;

onAuthStateChanged(auth,(user)=>{

    if(!user){
        location.href="login.html";
        return;
    }

    currentUser=user;

});