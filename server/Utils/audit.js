const AdminAuditLog = require("../Models/AdminAuditLog");
const User = require("../Models/User");
const logger = require('./logger');

// Best-effort audit write: a logging failure must never fail the admin action
// that already succeeded. The request object is passed so we can capture who
// performed the action without trusting the client.
const recordAudit = async (req, { action, targetType, targetId, target_type, target_id, details }) => {
    try {
        let actorName = req.user?.name || "";
        if (!actorName && req.user?.userId) {
            const actor = await User.findById(req.user.userId).select("name");
            actorName = actor?.name || "";
        }
        await AdminAuditLog.create({
            actor_id: req.user?.userId,
            actor_name: actorName,
            action,
            target_type: targetType || target_type || "",
            target_id: String(targetId || target_id || ""),
            details: details || "",
        });
    } catch (error) {
        logger.error("Audit log error:", error.message);
    }
};

module.exports = { recordAudit };
