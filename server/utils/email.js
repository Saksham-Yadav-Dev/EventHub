const nodemailer=require('nodemailer');
const dotenv=require('dotenv');
const { sendingBookingEmail } = require('../utils/email');
const { sendOTPEmail } = require('../utils/email');
dotenv.config();

const transporter=nodemailer.createTransport({
    service:'gmail',
    auth:{
        user:process.env.EMAIL_USER,
        pass:process.env.EMAIL_PASS
    }
});

// Function to send booking confirmation email
exports.sendingBookingEmail=async(userEmail,UserName,eventTittle)=>{
    try{
        const mailOptions={
            from:process.env.EMAIL_USER, // sender address
            to:userEmail,
            subject:`Booking Confirmation: ${ eventTittle}`,
            text:`Hello ${UserName},\n\nYour booking for the event "${eventTittle}" has been successfully confirmed.\n\nThank you for using our service!\n\nBest regards,\nEventHub Team`
        };
        await transporter.sendMail(mailOptions);// Send the email
        console.log(`Booking confirmation email sent to ${userEmail} for event "${eventTittle}"`);
    }
    catch(error){
        console.error(`Error sending booking confirmation email to ${userEmail} for event "${eventTittle}":`,error);
    }
};

// Function to send OTP email
exports.sendOTPEmail=async(email, otp, type)=>{
    try{
    const mailOptions={
        from:process.env.EMAIL_USER,
        to:email,
        subject:'Your OTP for EventHub',
        text:`Your OTP code is: ${otp}. It will expire in 5 minutes.`
    };

    await transporter.sendMail(mailOptions);
    console.log(`OTP email sent to ${email} for ${type}`);
}
    catch(error){
        console.error(`Error sending OTP email to ${email} for ${type}:`,error);
    }

};
module.exports={sendingBookingEmail,sendOTPEmail};

