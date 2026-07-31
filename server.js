require("dotenv").config();
console.log("APP_ID =", process.env.COMETCHAT_APP_ID);
console.log("REGION =", process.env.COMETCHAT_REGION);
console.log("REST_KEY =", process.env.COMETCHAT_REST_API_KEY);
const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const axios = require("axios");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const db = new sqlite3.Database("./makeme.db", (err) => {
    if (err) {
        console.log("Database Error:", err.message);
    } else {
        console.log("SQLite Connected");
    }
});

// ===============================
// CometChat Configuration
// ===============================

const COMETCHAT_APP_ID =
    process.env.COMETCHAT_APP_ID || "16810615084b33ee8";

const COMETCHAT_REGION =
    process.env.COMETCHAT_REGION || "IN";

const COMETCHAT_REST_API_KEY =
    process.env.COMETCHAT_REST_API_KEY || "YOUR_COMETCHAT_REST_API_KEY";

// ===============================
// Create CometChat User
// ===============================

async function createCometChatUser(uid, name) {

    try {

        const response = await axios.post(

            `https://${COMETCHAT_APP_ID}.api-${COMETCHAT_REGION}.cometchat.io/v3/users`,

            {
                uid,
                name
            },

            {
                headers: {
                    appId: COMETCHAT_APP_ID,
                    apiKey: COMETCHAT_REST_API_KEY,
                    Accept: "application/json",
                    "Content-Type": "application/json"
                }
            }

        );

        console.log("CometChat User Created");

        return response.data;

    } catch (err) {

        if (err.response) {
            console.log(err.response.data);
            return err.response.data;
        }

        console.log(err.message);

        return {
            success: false,
            error: err.message
        };

    }

}

// ===============================
// CometChat API
// ===============================

app.post("/api/cometchat/create-user", async (req, res) => {

    const { uid, username } = req.body;

    if (!uid || !username) {
        return res.status(400).json({
            success: false,
            message: "uid and username required"
        });
    }

    const result = await createCometChatUser(uid, username);

    res.json(result);

});

// ===============================
// Users Table
// ===============================

db.run(`
CREATE TABLE IF NOT EXISTS users(
id INTEGER PRIMARY KEY AUTOINCREMENT,
uid TEXT UNIQUE,
name TEXT,
username TEXT UNIQUE,
email TEXT,
phone TEXT,
gender TEXT,
role TEXT DEFAULT 'user',
image TEXT DEFAULT '',
bio TEXT DEFAULT 'Welcome to MaKeMe 🎉',
followers INTEGER DEFAULT 0,
following INTEGER DEFAULT 0,
createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
)
`);

// ===============================
// Friend Requests
// ===============================

db.run(`
CREATE TABLE IF NOT EXISTS friend_requests(
id INTEGER PRIMARY KEY AUTOINCREMENT,
senderUid TEXT,
receiverUid TEXT,
status TEXT DEFAULT 'pending',
createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
)
`);

// ===============================
// Friends
// ===============================

db.run(`
CREATE TABLE IF NOT EXISTS friends(
id INTEGER PRIMARY KEY AUTOINCREMENT,
user1 TEXT,
user2 TEXT,
createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
)
`);

// ===============================
// Create Profile
// ===============================

app.post("/create-profile", (req, res) => {

    const {
        uid,
        name,
        username,
        email,
        phone,
        gender,
        role,
        image
    } = req.body;

    db.run(
        `INSERT INTO users
        (uid,name,username,email,phone,gender,role,image)
        VALUES(?,?,?,?,?,?,?,?)`,
        [
            uid,
            name,
            username,
            email,
            phone,
            gender,
            role,
            image
        ],

        function(err){

            if(err){

                return res.json({
                    success:false,
                    error:err.message
                });

            }

            res.json({
                success:true,
                id:this.lastID
            });

        }

    );

});

// ===============================
// Get Profile
// ===============================

app.get("/profile/:username", (req, res) => {

    db.get(
        `SELECT * FROM users WHERE username=?`,
        [req.params.username],

        (err, row) => {

            if (err) {
                return res.json({
                    success: false,
                    error: err.message
                });
            }

            if (!row) {
                return res.json({
                    success: false,
                    message: "User not found"
                });
            }

            res.json({
                success: true,
                user: row
            });

        }

    );

});

// ===============================
// Send Friend Request
// ===============================

app.post("/api/friend-request/send", (req, res) => {

    const { senderUid, receiverUid } = req.body;

    db.run(

        `INSERT INTO friend_requests
        (senderUid,receiverUid,status)
        VALUES(?,?,?)`,

        [
            senderUid,
            receiverUid,
            "pending"
        ],

        function (err) {

            if (err) {

                return res.json({
                    success: false,
                    error: err.message
                });

            }

            res.json({
                success: true,
                requestId: this.lastID
            });

        }

    );

});

// ===============================
// Accept Friend Request
// ===============================

app.post("/api/friend-request/accept", (req, res) => {

    const { requestId } = req.body;

    db.get(

        `SELECT * FROM friend_requests WHERE id=?`,
        [requestId],

        (err, request) => {

            if (!request) {

                return res.json({
                    success: false,
                    message: "Request not found"
                });

            }

            db.run(

                `UPDATE friend_requests
                 SET status='accepted'
                 WHERE id=?`,

                [requestId]

            );

            db.run(

                `INSERT INTO friends(user1,user2)
                 VALUES(?,?)`,

                [
                    request.senderUid,
                    request.receiverUid
                ]

            );

            res.json({
                success: true
            });

        }

    );

});

// ===============================
// Friend List
// ===============================

app.get("/api/friends/:uid", (req, res) => {

    db.all(

        `
        SELECT *
        FROM friends
        WHERE user1=? OR user2=?
        `,

        [
            req.params.uid,
            req.params.uid
        ],

        (err, rows) => {

            if (err) {

                return res.json({
                    success: false,
                    error: err.message
                });

            }

            res.json({
                success: true,
                friends: rows
            });

        }

    );

});

// ====================================
// INTERFAITH REQUEST TABLE
// ====================================

db.run(`
CREATE TABLE IF NOT EXISTS interfaith_requests(

id INTEGER PRIMARY KEY AUTOINCREMENT,

uid TEXT,

username TEXT,

status TEXT DEFAULT 'pending',

createdAt DATETIME DEFAULT CURRENT_TIMESTAMP

)
`);

// ====================================
// SEND REQUEST
// ====================================

app.post("/api/interfaith/request",(req,res)=>{

const{

uid,
username

}=req.body;

db.run(

`INSERT INTO interfaith_requests(uid,username,status)
VALUES(?,?,?)`,

[
uid,
username,
"pending"
],

function(err){

if(err){

return res.json({

success:false,
error:err.message

});

}

res.json({

success:true,
requestId:this.lastID

});

}

);

});

// ====================================
// APPROVE REQUEST
// ====================================

app.post("/api/interfaith/approve",async(req,res)=>{

const{

uid,
username

}=req.body;

db.run(

`UPDATE interfaith_requests
SET status='approved'
WHERE uid=?`,

[uid]

);

const comet=await createCometChatUser(uid,username);

res.json({

success:true,

cometchat:comet

});

});

// ====================================
// REQUEST STATUS
// ====================================

app.get("/api/interfaith/status/:uid",(req,res)=>{

db.get(

`SELECT status
FROM interfaith_requests
WHERE uid=?`,

[
req.params.uid
],

(err,row)=>{

if(!row){

return res.json({

status:"none"

});

}

res.json(row);

}

);

});

// ====================================
// NOTIFICATIONS TABLE
// ====================================

db.run(`
CREATE TABLE IF NOT EXISTS notifications(

id INTEGER PRIMARY KEY AUTOINCREMENT,

uid TEXT,

title TEXT,

body TEXT,

seen INTEGER DEFAULT 0,

createdAt DATETIME DEFAULT CURRENT_TIMESTAMP

)
`);

// ====================================
// SETTINGS TABLE
// ====================================

db.run(`
CREATE TABLE IF NOT EXISTS settings(

id INTEGER PRIMARY KEY AUTOINCREMENT,

uid TEXT UNIQUE,

theme TEXT DEFAULT 'light',

language TEXT DEFAULT 'en',

notifications INTEGER DEFAULT 1

)
`);

// ====================================
// CREATE DEFAULT SETTINGS
// ====================================

app.post("/api/settings/create",(req,res)=>{

const { uid } = req.body;

db.run(

`INSERT OR IGNORE INTO settings(uid)
VALUES(?)`,

[uid],

function(err){

if(err){

return res.json({

success:false,

error:err.message

});

}

res.json({

success:true

});

}

);

});

// ====================================
// GET SETTINGS
// ====================================

app.get("/api/settings/:uid",(req,res)=>{

db.get(

`SELECT * FROM settings
WHERE uid=?`,

[req.params.uid],

(err,row)=>{

if(err){

return res.json({

success:false,

error:err.message

});

}

res.json({

success:true,

settings:row

});

}

);

});
// ==============================
// Generate CometChat Auth Token
// ==============================

app.post("/api/cometchat/token", async (req, res) => {

    const { uid } = req.body;

    try {

        const response = await axios.post(

            `https://${process.env.COMETCHAT_APP_ID}.api-${process.env.COMETCHAT_REGION}.cometchat.io/v3/users/${uid}/auth_tokens`,

            {},

            {
                headers: {
                    appId: process.env.COMETCHAT_APP_ID,
                    apiKey: process.env.COMETCHAT_REST_API_KEY,
                    Accept: "application/json",
                    "Content-Type": "application/json"
                }
            }

        );

        res.json(response.data);

    } catch (err) {

        if (err.response) {

            console.log(err.response.data);

            return res.status(500).json(err.response.data);

        }

        res.status(500).json({
            success: false,
            error: err.message
        });

    }

});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(`🚀 MaKeMe Server Running On Port ${PORT}`);

});