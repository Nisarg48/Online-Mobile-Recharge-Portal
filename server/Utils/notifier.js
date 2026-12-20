const { sendMail, isConfigured: mailConfigured } = require("./mailer");
const logger = require("./logger");

// Deliver an OTP over the best available channel.
//
// Real SMS delivery is intentionally NOT implemented yet — no free provider has
// been chosen. In development the code is written to the server log so the
// flow can be completed locally; in production it is only delivered via a
// configured channel and never logged.
// Returns the channel used: "email" | "log".
const sendOtp = async ({ mobile_no, email, otp, message }) => {
    if (process.env.NODE_ENV !== "production") {
        logger.info(`[OTP] code for ${mobile_no || email || "unknown"}: ${otp}`);
    }

    if (email && mailConfigured()) {
        const delivered = await sendMail({
            to: email,
            subject: "Your Mobile Recharge Portal OTP",
            text: message,
        });
        if (delivered) return "email";
    }

    return "log";
};

module.exports = { sendOtp };
