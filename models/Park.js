import mongoose from 'mongoose';

const parkSchema = new mongoose.Schema({
    pid: Number,
    pname: String,
    category: String,
    pcity: String,
    price: String,
    pimage: String,
    description: String
});
const Park = mongoose.model('Park', parkSchema, 'parks');

export default Park;