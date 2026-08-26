// =========================================
// MaKeMe Admin Panel
// admin.js
// PART 1
// =========================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    getDocs,
    query,
    orderBy,
    where,
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";

// =========================================
// Firebase Config
// =========================================

const firebaseConfig = {

    apiKey: "AIzaSyA5Y1FqxM9wnqKiB_Fv6-rc2kw-h33AvFg",

    authDomain: "makeme-1f29b.firebaseapp.com",

    projectId: "makeme-1f29b",

    storageBucket: "makeme-1f29b.firebasestorage.app",

    messagingSenderId: "197191209445",

    appId: "1:197191209445:web:499c8daa1678d77bee9f0c"

};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

// Interfaith Inbox secure bridge URL
// Change only if you use a different bridge domain.
const INTERFAITH_BRIDGE_API = "https://bridge.makemenow.online/api/interfaith/approve";

// =========================================
// HTML Objects
// =========================================

const dashboardBtn = document.getElementById("dashboardBtn");
const usersBtn = document.getElementById("usersBtn");
const interfaithBtn = document.getElementById("interfaithBtn");
const logoutBtn = document.getElementById("logoutBtn");

const dashboardPage = document.getElementById("dashboardPage");
const usersPage = document.getElementById("usersPage");
const interfaithPage = document.getElementById("interfaithPage");

const usersList = document.getElementById("usersList");
const requestTable = document.getElementById("requestTable");

// =========================================
// Global Variables
// =========================================

let allUsers = [];
let allRequests = [];

let pendingCount = 0;
let approvedCount = 0;
let rejectedCount = 0;

// =========================================
// Login Check
// =========================================

onAuthStateChanged(auth, async(user)=>{

    if(!user){

        location.href="login.html";
        return;

    }

    await loadDashboard();
    startSupportListener(user.uid);
});

// =========================================
// Page Hide Function
// =========================================

function hidePages(){

    dashboardPage.style.display="none";
    usersPage.style.display="none";
    interfaithPage.style.display="none";

}

// =========================================
// PART 2
// Navigation + Dashboard + Users
// =========================================

// Dashboard Button

dashboardBtn.onclick = async()=>{

    hidePages();

    dashboardPage.style.display="block";

    await loadDashboard();

};


// Users Button

usersBtn.onclick = async()=>{

    hidePages();

    usersPage.style.display="block";

    await loadUsers();

};


// Interfaith Button

interfaithBtn.onclick = async()=>{

    hidePages();

    interfaithPage.style.display="block";

    await loadInterfaithRequests();

};


// Logout

logoutBtn.onclick = async()=>{

    if(confirm("Logout ?")){

        await signOut(auth);

        location.href="login.html";

    }

};


// =========================================
// Dashboard
// =========================================

async function loadDashboard(){

    const snap = await getDocs(collection(db,"users"));

    allUsers = [];

    snap.forEach((docSnap)=>{

        allUsers.push({
            id:docSnap.id,
            ...docSnap.data()
        });

    });

    document.getElementById("totalUsers").innerText = allUsers.length;

    await loadInterfaithCounter();

}


// =========================================
// Users
// =========================================

async function loadUsers(){

    usersList.innerHTML="Loading...";

    const snap = await getDocs(collection(db,"users"));

    usersList.innerHTML="";

    allUsers=[];

    if(snap.empty){

        usersList.innerHTML="<h3>No Users Found</h3>";

        return;

    }

    snap.forEach((docSnap)=>{

        const user = docSnap.data();

        allUsers.push({

            id:docSnap.id,

            ...user

        });

        usersList.innerHTML += `

<div class="user-card">

<div class="user-info">

<img src="${user.photo || 'images/logo.png'}">

<div class="user-details">

<b>${user.username || "Unknown"}</b>

<span>${user.email || ""}</span>

<span>${user.gender || ""}</span>

</div>

</div>

<div>

<button class="rejectBtn"
onclick="banUser('${docSnap.id}')">

🚫 Ban

</button>

<button class="acceptBtn"
onclick="deleteUser('${docSnap.id}')">

🗑 Delete

</button>

</div>

</div>

`;

    });

}


// =========================================
// Ban User
// =========================================

window.banUser = async function(uid){

    if(!confirm("Ban this user ?")) return;

    await updateDoc(doc(db,"users",uid),{

        isBanned:true

    });

    alert("User Banned");

    loadUsers();

};


// =========================================
// Delete User
// =========================================

window.deleteUser = async function(uid){

    if(!confirm("Delete this user ?")) return;

    await deleteDoc(doc(db,"users",uid));

    alert("User Deleted");

    loadUsers();

    loadDashboard();

};

// =========================================
// PART 3
// Interfaith Counter + Load Requests
// =========================================

async function loadInterfaithCounter(){

    const snap = await getDocs(collection(db,"interfaith_requests"));

    pendingCount = 0;
    approvedCount = 0;
    rejectedCount = 0;

    snap.forEach((docSnap)=>{

        const data = docSnap.data();

        if(data.status==="pending") pendingCount++;

        if(data.status==="approved") approvedCount++;

        if(data.status==="rejected") rejectedCount++;

    });

    document.getElementById("pendingRequests").innerText = pendingCount;

    document.getElementById("approvedRequests").innerText = approvedCount;

    document.getElementById("rejectedRequests").innerText = rejectedCount;

}



// =========================================
// Load Interfaith Requests
// =========================================

async function loadInterfaithRequests(){

    requestTable.innerHTML="";

    allRequests=[];

    const snap = await getDocs(

        query(

            collection(db,"interfaith_requests"),

            orderBy("requestTime","desc")

        )

    );

    if(snap.empty){

        requestTable.innerHTML =

        `<tr>

            <td colspan="6">

                No Request Found

            </td>

        </tr>`;

        await loadInterfaithCounter();

        return;

    }

    snap.forEach((docSnap)=>{

        const data = docSnap.data();

        allRequests.push({

            id:docSnap.id,

            ...data

        });

        let action = "";

        if(data.status==="pending"){

            action = `

<button
class="acceptBtn"
onclick="approveRequest('${docSnap.id}')">

✅ Accept

</button>

<button
class="rejectBtn"
onclick="rejectRequest('${docSnap.id}')">

❌ Reject

</button>

`;

        }else{

            action = `<b>Completed</b>`;

        }

        requestTable.innerHTML += `

<tr>

<td>${data.username || ""}</td>

<td>${data.email || ""}</td>

<td>${data.requestTime || ""}</td>

<td>${data.clickCount || 0}</td>

<td>${data.status || "pending"}</td>

<td>

${action}

</td>

</tr>

`;

    });

    await loadInterfaithCounter();

}



// =========================================
// Search
// =========================================

const searchUser = document.getElementById("searchUser");

if(searchUser){

    searchUser.addEventListener("keyup",()=>{

        const keyword = searchUser.value.toLowerCase();

        const rows = document.querySelectorAll("#requestTable tr");

        rows.forEach((row)=>{

            if(row.innerText.toLowerCase().includes(keyword)){

                row.style.display="";

            }else{

                row.style.display="none";

            }

        });

    });

}

// =========================================
// PART 4
// Approve / Reject
// =========================================


window.approveRequest = async function(requestId){
    try{
        const request = allRequests.find(r => r.id === requestId);
        if(!request) throw new Error("Request not found. Refresh and try again.");

        // The logged-in MaKeMeNow admin proves the request to the secure server.
        const adminUser = auth.currentUser;
        if(!adminUser) throw new Error("Admin login required.");
        const idToken = await adminUser.getIdToken();

        const bridgeResponse = await fetch(INTERFAITH_BRIDGE_API, {
            method:"POST",
            headers:{
                "Content-Type":"application/json",
                "Authorization":"Bearer " + idToken
            },
            body:JSON.stringify({ requestId })
        });

        const bridgeResult = await bridgeResponse.json().catch(()=>({}));
        if(!bridgeResponse.ok || !bridgeResult.success){
            throw new Error(bridgeResult.error || "Inbox account creation failed.");
        }

        // Existing MaKeMeNow/CometChat flow stays in place.
        const response = await fetch("/api/cometchat/create-user",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({ uid:request.uid, username:request.username })
        });
        const result = await response.json();
        console.log("Create User:", result);

        const tokenResponse = await fetch("/api/cometchat/token",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({ uid:request.uid })
        });
        const tokenResult = await tokenResponse.json();
        console.log("Token Result:", tokenResult);

        const authToken = tokenResult.data?.authToken;
        if(authToken) localStorage.setItem("cometchatAuthToken",authToken);

        alert("✅ User Approved and Interfaith Inbox ID created");
        await loadInterfaithRequests();
        await loadDashboard();
    }catch(e){
        console.error("Approve request failed:",e);
        alert("❌ " + (e.message || "Approval failed. Please try again."));
    }
};

window.rejectRequest = async function(requestId){

    try{

        await updateDoc(

            doc(db,"interfaith_requests",requestId),

            {

                approved:false,

                status:"rejected",

                approvedBy:"Admin",

                approvedTime:new Date().toLocaleString()

            }

        );

        alert("❌ User Rejected");

        await loadInterfaithRequests();

        await loadDashboard();

    }

    catch(e){

        console.error(e);

        alert("Reject Failed");

    }

};



// =========================================
// Auto Refresh
// =========================================

setInterval(async()=>{

    if(interfaithPage.style.display!=="none"){

        await loadInterfaithRequests();

    }

},10000);



setInterval(async()=>{

    if(dashboardPage.style.display!=="none"){

        await loadDashboard();

    }

},30000);



// Manual Refresh Button

const refreshBtn = document.getElementById("refreshInterfaith");

if(refreshBtn){

    refreshBtn.onclick = async()=>{

        await loadInterfaithRequests();

    };

}

// =========================================
// PART 5
// Final Clean Finish
// =========================================

// Status Badge

function getStatusBadge(status){

    if(status==="approved"){

        return "<span style='color:#22c55e;font-weight:bold;'>🟢 Approved</span>";

    }

    if(status==="rejected"){

        return "<span style='color:#ef4444;font-weight:bold;'>🔴 Rejected</span>";

    }

    return "<span style='color:#facc15;font-weight:bold;'>🟡 Pending</span>";

}



// =========================================
// Reload Requests Table
// =========================================

async function reloadRequests(){

    await loadInterfaithRequests();

    await loadDashboard();

}



// =========================================
// Refresh Counters
// =========================================

setInterval(()=>{

    document.getElementById("pendingRequests").innerText=pendingCount;

    document.getElementById("approvedRequests").innerText=approvedCount;

    document.getElementById("rejectedRequests").innerText=rejectedCount;

},2000);



// =========================================
// Live Refresh
// =========================================

document.addEventListener("visibilitychange",()=>{

    if(!document.hidden){

        loadDashboard();

        loadInterfaithRequests();

    }

});



// =========================================
// Page Load
// =========================================

window.addEventListener("load",async()=>{

    hidePages();

    dashboardPage.style.display="block";

    await loadDashboard();

});



// =========================================
// Search Users
// =========================================

const userSearch=document.getElementById("userSearch");

if(userSearch){

    userSearch.addEventListener("keyup",()=>{

        const value=userSearch.value.toLowerCase();

        document.querySelectorAll(".user-card").forEach(card=>{

            card.style.display=

            card.innerText.toLowerCase().includes(value)

            ?"flex"

            :"none";

        });

    });

}



// =========================================
// Admin Ready
// =========================================

console.log("✅ MakeMe Admin Panel Loaded Successfully");

function startSupportListener(adminUid){

    const q = query(
        collection(db,"support_calls"),
        where("receiverUid","==",adminUid),
        where("status","==","calling")
    );

    onSnapshot(q,(snapshot)=>{

        snapshot.forEach(async(call)=>{

            const data=call.data();

            const accept=confirm(
                "📞 Incoming Support Call\n\nAccept?"
            );

            if(!accept){

                await updateDoc(doc(db,"support_calls",call.id),{

                    status:"rejected"

                });

                return;

            }

            await updateDoc(doc(db,"support_calls",call.id),{

                status:"accepted"

            });

            window.location.href="call.html?room="+data.roomId;
          

        });

    });

}
