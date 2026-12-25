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
        auth: { user: MAIL_USER, pass: MAIL_PASSWORD.replace(/\s/g, '') },
    })

    try {
        await transporter.sendMail({
            from: process.env.MAIL_FROM || MAIL_USER,
            to: email,
            subject: 'Your SocioHub password reset code',
            text: `Your SocioHub password reset code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
        })
    } catch (error) {
        console.error('Password reset email delivery failed', {
            message: error.message,
            code: error.code,
            command: error.command,
            syscall: error.syscall,
            address: error.address,
            port: error.port,
            responseCode: error.responseCode,
            cause: error.cause && {
                message: error.cause.message,
                code: error.cause.code,
                syscall: error.cause.syscall,
                address: error.cause.address,
                port: error.cause.port,
            },
        })
        const emailError = new Error('Password reset email could not be sent right now. Please try again later.')
        emailError.status = 503
        emailError.smtpCode = error.code
        emailError.smtpCommand = error.command
        emailError.smtpResponseCode = error.responseCode
        emailError.smtpMessage = error.message
        emailError.smtpAddress = error.address
        emailError.smtpPort = error.port
        throw emailError
    }
}

module.exports = { sendPasswordResetOtp }
