const nodemailer = require('nodemailer')

async function sendPasswordResetOtp(email, otp) {
    const mailHost = process.env.MAIL_HOST || 'smtp.gmail.com'
    const mailPort = Number(process.env.MAIL_PORT || 465)
    const { MAIL_USER, MAIL_PASSWORD } = process.env
    if (!MAIL_USER || !MAIL_PASSWORD) {
        const error = new Error('Password reset email is temporarily unavailable. Please try again later.')
        error.status = 503
        error.code = 'EMAIL_NOT_CONFIGURED'
        throw error
    }

    const transporter = nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: mailPort === 465,
        auth: { user: MAIL_USER, pass: MAIL_PASSWORD },
    })

    try {
        await transporter.sendMail({
            from: process.env.MAIL_FROM || MAIL_USER,
            to: email,
            subject: 'Your SocioHub password reset code',
            text: `Your SocioHub password reset code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
        })
    } catch {
        const error = new Error('Password reset email could not be sent right now. Please try again later.')
        error.status = 503
        throw error
    }
}

module.exports = { sendPasswordResetOtp }