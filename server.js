import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Park from './models/Park.js';
import Admin from './models/Admin.js';
import User from './models/User.js';
import Bookings from './models/Bookings.js';
import connection from './config/connection.js';


const app = express();
app.use(express.json());
app.use(cors());

// Fix __dirname for ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// === minimal change: use absolute uploads path inside backend ===
const uploadDir = path.join(__dirname, 'uploads');

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Serve uploaded images
app.use('/uploads', express.static(uploadDir));



// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // === minimal change: use the same absolute uploads path ===
        cb(null, uploadDir)
    },

    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage });



// -------------------- Park Routes --------------------

// Get parks sorted by pid
app.get('/parks', async (req, res) => {

    try {
        const parks = await Park.find({}, { '_id': 0, '__v': 0 }).sort({ pid: 1 });

        res.json(parks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch parks' });
    }
});

//searching thaase

app.get('/search/:search', async (req, res) => {
    try {
        const parks = await Park.find({
            $or: [
                { pname: { $regex: req.params.search, $options: 'i' } },
                { category: { $regex: req.params.search, $options: 'i' } },
                { pcity: { $regex: req.params.search, $options: 'i' } },
                { price: Number(req.params.search) },
                { description: { $regex: req.params.search, $options: 'i' } }
            ]
        }, { '_id': 0, '__v': 0 }).sort({ pid: 1 });
        res.json(parks);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch parks' });
    }
})

// sorted parks

app.get('/sort/:sortval', async (req, res) => {
    try {
        let parks;
        if (req.params.sortval === 'lth') {
            parks = await Park.find({}, { '_id': 0, '__v': 0 }).sort({ price: 1 });
        } else if (req.params.sortval === 'htl') {
            parks = await Park.find({}, { '_id': 0, '__v': 0 }).sort({ price: -1 });
        } else {
            parks = await Park.find({}, { '_id': 0, '__v': 0 }).sort({ pid: 1 });
        }
        res.json(parks);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch parks' });
    }

})
// Add new park
app.post('/addpark', upload.single('parkImage'), async (req, res) => {
    try {
        const { parkId, parkName, parkCategory, pcity, parkPrice, description } = req.body;
        const pid = Number(parkId);
        const pimage = req.file ? req.file.filename : null;

        const newpark = new Park({ pid, pname: parkName, category: parkCategory, pcity, price: parkPrice, description, pimage });


        await newpark.save();
        const parks = await Park.find({}, { '_id': 0, '__v': 0 }).sort({ pid: 1 });
        res.json({ message: 'Park saved successfully', parks });
    } catch (err) {
        console.error('Error adding park:', err);
        res.status(500).json({ error: 'Failed to add park' });
    }
});


app.put('/updatepark/:pid', upload.single('parkImage'), async (req, res) => {
    try {
        const { parkName, parkCategory, pcity, parkPrice, description } = req.body;
        const pid = Number(req.params.pid);
        const pimage = req.file ? req.file.filename : null;
        const park = await Park.findOne({ pid });

        if (!park) {
            return res.status(404).json({ error: 'Park not found' });
        }
        park.pname = parkName || park.pname;
        park.category = parkCategory || park.category;

        park.pcity = pcity || park.pcity;
        park.price = parkPrice || park.price;
        park.description = description || park.description;
        if (pimage) {
            park.pimage = pimage;
        }

        await park.save();
        res.json({ message: 'Park updated successfully', park });
    } catch (err) {
        console.error('Error updating park:', err);
        res.status(500).json({ error: 'Failed to update park' });
    }
});


// Delete park
app.delete('/deletepark/:pid', async (req, res) => {
    try {
        await Park.deleteOne({ pid: req.params.pid });
        res.json({ message: 'Park deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

// -------------------- Admin Routes --------------------

// Get admins
app.get('/admins', async (req, res) => {
    try {
        const admins = await Admin.find({}, { '_id': 0, '__v': 0 });
        res.json(admins);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch admins' });
    }
});

// Add admin
app.post('/addadmin', async (req, res) => {
    try {
        const { unm, password } = req.body;
        const admin = new Admin({ unm, password });
        await admin.save();
        res.json({ message: 'Admin added successfully', admin });
    } catch (err) {
        res.status(500).json({ error: 'Failed to add admin' });
    }
});

// Delete admin
app.delete('/deleteadmin/:unm', async (req, res) => {
    try {
        await Admin.deleteOne({ unm: req.params.unm });
        res.json({ message: 'Admin deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete admin' });
    }
});

// -------------------- User Routes --------------------


// Register
app.post("/register", async (req, res) => {
    try {
        const { username, password, fullname, email, phone, city } = req.body;
        const existingUser = await User.findOne({ username });
        if (existingUser) return res.json({ message: "Username already exists" });

        const newUser = new User({ username, password, fullname, email, phone, city });
        await newUser.save();

        res.json({ message: "Registration successful", messsage: "success" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

app.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, { '_id': 0, '__v': 0 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
})
app.get('/user/:username', async (req, res) => {
    try {
        const { username } = req.params;
        const user = await User.find({ username: username }, { '_id': 0, '__v': 0 });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
})

// User login
app.post("/loginUser", async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username, password });
        if (user) {
            res.json({ success: true, message: "User login successful" });
        } else {
            res.json({ success: false, message: "Invalid credentials" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.post('/cng', async (req, res) => {
    const { username, old, neww } = req.body;
    try {
        const user = await User.findOne({ username, password: old });
        if (user) {
            user.password = neww;
            await user.save();
            res.json({ success: true, message: "Password changed successfully!" });
        } else {
            res.json({ success: false, message: "Wrong Password Entered!" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "Server error" });
    }
})

app.post('/edit', async (req, res) => {
    const { username, name, email, phone, city } = req.body;
    // console.log(req.body);
    try {
        const user = await User.findOne({ username });
        if (user) {
            user.fullname = name;
            user.email = email;
            user.phone = phone;
            user.city = city;
            await user.save();
            res.json({ success: true, message: "Profile updated successfully!" });
        } else {
            res.json({ success: false, message: "User not found!" });
        }
    } catch (err) {
        res.json({ success: false, message: "Server error" });
    }
})

// Admin login (fixed)
app.post("/loginAdmin", async (req, res) => {
    const { username, password } = req.body;
    try {
        const admin = await Admin.findOne({ unm: username, password });
        if (admin) {
            res.json({ success: true, message: "Admin login successful" });
        } else {
            res.json({ success: false, message: "Invalid credentials" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.post("/book", async (req, res) => {
    try {
        const { username, pid, addons, persons, date, bill } = req.body;


        const newBooking = new Bookings({ username, pid, addons, persons, date, bill });
        await newBooking.save();

        res.json(true);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
})
app.post('/editbook',async (req,res)=>{
    try {
        const {pid, addons, persons, date, bill,uid } = req.body;

        const bookings = await Bookings.findOne({ _id: uid });
        // bookings.username = username;
        bookings.pid = pid;
        bookings.addons = addons;
        bookings.persons = persons;
        bookings.date = date;
        bookings.bill = bill;
        await bookings.save();
        res.json({message:"Booking updated"});
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
})

app.get("/bookings/:username", async (req, res) => {
    try {
        const bookings = await Bookings.aggregate([
            {$match: {username: req.params.username}},
            {
                $lookup: {
                    from: "parks",
                    localField: "pid",
                    foreignField: "pid",
                    as: "park"
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "username",
                    foreignField: "username",
                    as: "user"
                }
            },
            {
                $unwind: "$park"
            },
            {
                $unwind: "$user"
            }
            
        ])
        
        
        res.json(bookings);
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error" });
    }
})

app.delete('/cancel/:_id',async (req,res)=>{
    try {
        await Bookings.deleteOne({ _id: req.params._id });
        res.json({ message: 'Booking deleted' });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error" });
    }
})
// app.get('/recipt',async (req,res)=>{
//     try {
//         const booking = await Bookings.find({_id: req.body._id}, { '_id': 0, '__v': 0 });
//         // const park = await Park.find({pid: booking[0].pid}, { '_id': 0, '__v': 0 });
//         // const userdet = await User.find({username: booking[0].username}, { '_id': 0, '__v': 0 });
//         res.json(booking);
//     } catch (err) {
//         res.status(500).json({ error: 'Failed to fetch bookings' });
//     }
// })


app.get('/bookpark/:pid', async (req, res) => {
    try {
        const { pid } = req.params;
        const park = await Park.findOne({ pid });
        res.json(park);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});


// -------------------- Server --------------------
// === minimal change: dynamic port support ===
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
