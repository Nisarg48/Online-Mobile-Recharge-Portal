const nodemailer = require("nodemailer");
const logger = require("./logger");

let transporter = null;

const isConfigured = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

const getTransporter = () => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }
    return transporter;
};

// Sends an email when SMTP is configured; otherwise logs the content so
// developers can still complete flows (e.g. password reset) locally.
const sendMail = async ({ to, subject, text }) => {
    if (!isConfigured()) {
        logger.info(`[mailer] EMAIL not configured. Intended email to ${to}: "${subject}"`);
        return false;
    }
    try {
        await getTransporter().sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            text,
        });
        return true;
    } catch (err) {
        logger.error("[mailer] Failed to send email:", err.message);
        logger.info(`[mailer] Fallback: email to ${to} could not be delivered.`);
        return false;
    }
};

module.exports = { sendMail, isConfigured };
