import mongoose from "mongoose";

const MONGO_URL = "mongodb+srv://aditya:ak%40109@thrill-trips.qt6sjqq.mongodb.net/thrill-trips?retryWrites=true&w=majority&appName=thrill-trips";

mongoose.connect(MONGO_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log("MongoDB Connected → thrill-trips"))
.catch(err => console.error("MongoDB Error:", err));

export default mongoose;
