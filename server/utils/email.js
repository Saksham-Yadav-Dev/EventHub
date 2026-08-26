const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
// Function to send booking confirmation email
const sendingBookingEmail = async (userEmail, userName, eventTitle) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: `Booking Confirmation: ${eventTitle}`,
            text: `Hello ${userName}, Your booking for the event "${eventTitle}" has been successfully confirmed.
            Thank you for using our service!
            Best regards, EventHub Team`
        };

        await transporter.sendMail(mailOptions);

        console.log(
            `Booking confirmation email sent to ${userEmail} for event "${eventTitle}"`
        );
    } catch (error) {
        console.error(
            `Error sending booking confirmation email to ${userEmail}:`,
            error.message
        );
    }
};

// Function to send OTP email
const sendOTPEmail = async (email, otp, type) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Your OTP for EventHub',
            text: `Your OTP code is: ${otp}. It will expire in 5 minutes.`
        };

        await transporter.sendMail(mailOptions);

        console.log(`OTP email sent to ${email} for ${type}`);
    } catch (error) {
        console.error(
            `Error sending OTP email to ${email} for ${type}:`,
            error.message
        );
    }
};
module.exports = {
    sendingBookingEmail,
    sendOTPEmail
};

