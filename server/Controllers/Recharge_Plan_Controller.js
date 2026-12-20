const Recharge_Plan = require("../Models/Recharge_Plan");
const logger = require('../Utils/logger');

// Get Recharge_Plan
const getRecharge_Plan = async (req, res) => {
    try {
        const filter = {};
        // Public listing hides disabled plans; admins can request everything.
        const includeInactive = req.query.includeInactive === "true";
        if (!includeInactive) {
            filter.isActive = { $ne: false };
        }
        const recharge_Plan = await Recharge_Plan.find(filter).sort({ platform: 1, price: 1 });
        res.status(200).json(recharge_Plan);
    } catch (error) {
        logger.error("Error in getRecharge_Plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}

// Get Recharge_Plan by id
const getRecharge_PlanById = async (req, res) => {
    try {
        const id = req.params.id;
        const recharge_Plan = await Recharge_Plan.findById(id);
        res.status(200).json(recharge_Plan);
    } catch (error) {
        logger.error("Error in getRecharge_PlanById:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}

// Post Recharge_Plan
const addRecharge_Plan = async (req, res) => {
    try {
        if(req.user.role === 'admin')
        {
            const newRecharge_Plan = new Recharge_Plan(req.body);
            await newRecharge_Plan.save();
            res.status(201).json({ message: "Recharge Plan Added Successfully" });
        }
        else
        {
            res.status(403).json({ error: "Admin access required" });
        }
    } catch (error) {
        logger.error("Error in addRecharge_Plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

// Update Recharge_Plan
const updateRecharge_Plan = async (req, res) => {
    try {
        if(req.user.role === 'admin')
        {
            const id = req.params.id;
            const updatedRecharge_Plan = await Recharge_Plan.findByIdAndUpdate(id, req.body, { new: true });
            res.status(200).json(updatedRecharge_Plan);
        }
        else
        {
            res.status(403).json({ error: "Admin access required" });
        }
    } catch (error) {
        logger.error("Error in updateRecharge_Plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};  

// Delete Recharge_Plan
const deleteRecharge_Plan = async (req, res) => {
    try {
        if(req.user.role === 'admin')
        {
            const id = req.params.id;
            await Recharge_Plan.findByIdAndDelete(id);
            res.status(200).json({ message: "Recharge Plan Deleted Successfully" });
        }
        else
        {
            res.status(403).json({ error: "Admin access required" });
        }
    } catch (error) {
        logger.error("Error in deleteRecharge_Plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

const setPlanStatus = async (req, res) => {
    try {
        const plan = await Recharge_Plan.findByIdAndUpdate(
            req.params.id,
            { isActive: req.body.isActive },
            { new: true }
        );
        if (!plan) return res.status(404).json({ error: "Plan not found" });
        res.status(200).json(plan);
    } catch (error) {
        logger.error("Error in setPlanStatus:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

module.exports = { 
    getRecharge_Plan,
    getRecharge_PlanById,
    addRecharge_Plan,
    updateRecharge_Plan,
    deleteRecharge_Plan,
    setPlanStatus,
};
