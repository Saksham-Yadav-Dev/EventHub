const express=require('express');
const dotenv=require('dotenv');
const cors=require('cors');
const mongoose=require('mongoose');
const authRoutes=require('./routes/auth');

dotenv.config();

const app= express();
app.use(cors());
app.use(express.json());

//Routes
app.use('/api/auth',authRoutes);


//connect to database
mongoose.connect(process.env.MONGODB_URI)
    .then(()=>{
    console.log("MongoDB connected");
}).catch((err)=>{
    console.log("Error connecting to MongoDb",err);
});

const PORT=process.env.PORT || 5000;

app.listen(PORT,()=>{
    console.log(`server is running on Port ${PORT}`);
});