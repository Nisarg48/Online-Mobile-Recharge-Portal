const crypto = require("crypto");
const User = require("../Models/User");
const bcrypt = require("bcrypt");
const { sendMail } = require("../Utils/mailer");
const { recordAudit } = require("../Utils/audit");
const logger = require('../Utils/logger');

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Get All Users List (Admin)
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find();
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get User Data For Profile Page
const getUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        res.status(200).json(user);
    } catch (error) {
        logger.error("GetUser Controller Error:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Update User Profile
const updateUser = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Only update the fields the client actually sent, so partial edits
        // (e.g. filling in an address) don't wipe other profile data.
        const allowed = ["name", "email", "mobile_no", "alternate_mobile", "address", "avatar", "region", "city"];
        const clearable = ["alternate_mobile", "address", "avatar", "region", "city"];
        const $set = {};
        const $unset = {};

        for (const field of allowed) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;
            const value = req.body[field];
            if (value === "" || value === null) {
                if (clearable.includes(field)) $unset[field] = 1;
            } else {
                $set[field] = value;
            }
        }

        const update = {};
        if (Object.keys($set).length) update.$set = $set;
        if (Object.keys($unset).length) update.$unset = $unset;

        const updatedUser = await User.findByIdAndUpdate(userId, update, {
            new: true,
            runValidators: true,
        });

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(updatedUser);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Email or mobile number already in use" });
        }
        logger.error("UpdateUser Controller Error:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Toggle Auto Recharge
const toggleAutoRecharge = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { autoRechargeEnabled } = req.body;

        const update = { autoRechargeEnabled };
        if (autoRechargeEnabled) {
            // Re-enabling is a fresh start: clear the retry counter that may
            // have disabled the feature previously.
            update.autoRechargeFailures = 0;
            update.autoRechargeLastStatus = null;
        }

        const updatedUser = await User.findByIdAndUpdate(userId, update, {
            new: true,
        });

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(updatedUser);
    } catch (error) {
        logger.error("Toggle Auto Recharge Error:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Request a password reset (public). Always returns a generic response to
// avoid revealing whether an email is registered.
const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;
        const genericResponse = {
            message: "If an account with that email exists, a reset code has been sent.",
        };

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(200).json(genericResponse);
        }

        const resetToken = crypto.randomBytes(32).toString("hex");
        user.passwordResetToken = hashToken(resetToken);
        user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        await sendMail({
            to: user.email,
            subject: "Password Reset Code - RechargeHub",
            text: `Your password reset code is: ${resetToken}\n\nIt expires in 15 minutes. If you did not request this, ignore this email.`,
        });

        return res.status(200).json(genericResponse);
    } catch (error) {
        logger.error("Request Password Reset Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

// Reset password with the emailed code (public)
const resetPassword = async (req, res) => {
    try {
        const { email, token, newPassword } = req.body;

        const user = await User.findOne({ email })
            .select("+passwordResetToken +passwordResetExpires");

        const invalid = !user
            || !user.passwordResetToken
            || !user.passwordResetExpires
            || user.passwordResetExpires < new Date()
            || user.passwordResetToken !== hashToken(token);

        if (invalid) {
            return res.status(400).json({ message: "Invalid or expired reset code" });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        // Invalidate existing sessions after a password reset.
        user.refreshTokenHash = undefined;
        user.refreshTokenExpiresAt = undefined;
        await user.save();

        return res.status(200).json({ message: "Password reset successfully" });
    } catch (error) {
        logger.error("Reset Password Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

// Change password while logged in (requires current password)
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user.userId).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.refreshTokenHash = undefined;
        user.refreshTokenExpiresAt = undefined;
        await user.save();

        return res.status(200).json({ message: "Password changed successfully" });
    } catch (error) {
        logger.error("Change Password Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

// Logout: invalidate the stored refresh token so it can never be reused
const logout = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.user.userId, {
            $unset: { refreshTokenHash: 1, refreshTokenExpiresAt: 1 },
        });
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        logger.error("Logout Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

// Delete User (Admin)
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (String(req.user.userId) === String(id)) {
            return res.status(400).json({ message: "You cannot delete your own account" });
        }

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.role === "admin") {
            const admins = await User.countDocuments({ role: "admin" });
            if (admins <= 1) {
                return res.status(409).json({ message: "Cannot delete the last admin account" });
            }
        }

        await User.findByIdAndDelete(id);
        await recordAudit(req, {
            action: "user.delete",
            target_type: "user",
            target_id: id,
            details: `Deleted ${user.email}`,
        });
        res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        logger.error("Delete user error:", error);
        res.status(500).json({ message: "Error deleting user" });
    }
};

// Change User Role (Admin)
const changeUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (String(req.user.userId) === String(id)) {
            return res.status(400).json({ message: "You cannot change your own role" });
        }

        const target = await User.findById(id);
        if (!target) {
            return res.status(404).json({ message: "User not found" });
        }

        if (target.role === "admin" && role !== "admin") {
            const admins = await User.countDocuments({ role: "admin" });
            if (admins <= 1) {
                return res.status(409).json({ message: "Cannot demote the last admin account" });
            }
        }

        const previousRole = target.role;
        target.role = role;
        await target.save();

        if (previousRole !== role) {
            await recordAudit(req, {
                action: "user.role",
                target_type: "user",
                target_id: id,
                details: `${previousRole} → ${role} for ${target.email}`,
            });
        }

        res.status(200).json(target);
    } catch (error) {
        logger.error("Change user role error:", error);
        res.status(500).json({ message: "Error updating role" });
    }
};

// Enable/Disable User (Admin)
const toggleUserStatus = async (req, res) => {
    try {
        const { id } = req.params;

        if (String(req.user.userId) === String(id)) {
            return res.status(400).json({ message: "You cannot change your own account status" });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.isActive && user.role === "admin") {
            const activeAdmins = await User.countDocuments({ role: "admin", isActive: true });
            if (activeAdmins <= 1) {
                return res.status(409).json({ message: "Cannot disable the last active admin" });
            }
        }

        user.isActive = !user.isActive;
        await user.save();

        await recordAudit(req, {
            action: "user.status",
            target_type: "user",
            target_id: id,
            details: `${user.isActive ? "Enabled" : "Disabled"} ${user.email}`,
        });

        res.status(200).json(user);
    } catch (error) {
        logger.error("Toggle user status error:", error);
        res.status(500).json({ message: "Error toggling user status" });
    }
};

// Update Last Login on User Login
const updateLastLogin = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        user.lastLogin = new Date();
        await user.save();

        res.status(200).json({ message: "Login successful", lastLogin: user.lastLogin });
    } catch (error) {
        res.status(500).json({ message: "Login failed" });
    }
};

module.exports = {
    getAllUsers,
    getUser,
    updateUser,
    requestPasswordReset,
    resetPassword,
    changePassword,
    logout,
    deleteUser,
    changeUserRole,
    toggleUserStatus,
    updateLastLogin,
    toggleAutoRecharge,
};
