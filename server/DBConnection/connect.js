const mongoos = require("mongoose");
const logger = require('../Utils/logger');

const connectDB = async (url) => {
    try {
        const conn = await mongoos.connect(url);
        logger.info(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        logger.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;