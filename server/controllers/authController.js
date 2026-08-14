const User=require('../models/User');
const OTP=require('../models/OTP');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const {sendOTPEmail}=require('../utils/email');


const generateToken=(id,role)=>{
    return jwt.sign({id,role},process.env.JWT_SECRET,{expiresIn:'7d'});
}


// Register User
exports.registerUser=async(req,res)=>{
    const {name,email,password}=req.body;
    let userExists=await User.findOne({email});
    if(userExists){
        return res.status(400).json({error:"User already exists"});
    }

    const salt= await bcrypt.genSalt(10);
    const hashedPassword= await bcrypt.hash(password,salt);

    try{
        //check if user already exists
        const user= new User.create({name,email,password: hashedPassword,role:'user',isVerified:false});
        res.status(201).json({message:"User registered successfully"});

        const otp= Math.floor(100000 + Math.random() * 900000).toString();
        console.log(`OTP for ${email}: ${otp}`);

        await OTP.create({email,otp,action:'account_verification'});
        await sendOTPEmail(email,otp, 'account_verification');
        res.status(201).json({message:"OTP sent to email for verification",
            email:user.email
        });
        // user.otp=otp;
    }
    catch(error){
        res.status(400).json({error: error.message});
    }
};

//Login user
exports.loginUser=async(req,res)=>{
    const {email,password}=req.body;
    
    let user=await User.findOne({email});
    if(!user){
        return res.status(400).json({error:"User does not exist"});
    }   
    const isMatch= await bcrypt.compare(password,user.password);
    if(!isMatch){
        return res.status(400).json({error:"Invalid credentials"});
    }
    if(!user.isVerified  && user.role==='user'){
        const otp= Math.floor(100000 + Math.random() * 900000).toString();

        await OTP.deleteMany({email,action:'account_verification'});  //Remove old OTP
        await OTP.create({email,otp,action:'account_verification'});
        await sendOTPEmail(email,otp, 'account_verification');
        return res.status(400).json({error:"Account not verified. OTP sent to email for verification"});
    }

    res.json({
        message:"Login successful",
            _id:user._id,
            name:user.name,
            email:user.email,
            role:user.role,
            token:generateToken(user._id, user.role) // Assuming you have a method to generate JWT token
    })
};

//verify OTP

exports.verifyOtp=async(req,res)=>{
    const {email,otp}=req.body;
    const otpRecord=await OTP.findOne({email,otp,action:'account_verification'});
    if(!otpRecord){
        return res.status(400).json({error:"Invalid OTP"});
    }
    const user=await User.findOneAndUpdate({email},{isVerified:true});
    await OTP.deleteMany({email,action:'account_verification'});
    res.json({message:"Account verified successfully, you can now login",
        _id:user._id,
        name:user.name,
        email:user.email,
        role:user.role,
        token:generateToken(user._id, user.role) // Assuming you have a method to generate JWT token

    });
};

