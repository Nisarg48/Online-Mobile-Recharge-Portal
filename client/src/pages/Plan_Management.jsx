import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "./PageLayout";
import AdminTabs from "../components/AdminTabs";
import API from "../Utils/api";
import { PROVIDERS } from "../Utils/providers";
import { toast } from "../Utils/toast";
import Swal from "sweetalert2";
import { FaEdit, FaTrash, FaPlus, FaToggleOn, FaToggleOff } from "react-icons/fa";

const Plan_Management = () => {
    const navigate = useNavigate();
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [provider, setProvider] = useState("All");
    const [category, setCategory] = useState("All");
    const [search, setSearch] = useState("");

    const fetchPlans = async () => {
        try {
            const { data } = await API.get("/getRecharge_Plan", { params: { includeInactive: "true" } });
            setPlans(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error fetching plans:", err);
            toast.error("Failed to load plans");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlans();
    }, []);

    const categories = useMemo(() => {
        const source = provider === "All" ? plans : plans.filter((p) => p.platform === provider);
        return ["All", ...new Set(source.map((p) => p.category).filter(Boolean))];
    }, [plans, provider]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return plans.filter((plan) => {
            if (provider !== "All" && plan.platform !== provider) return false;
            if (category !== "All" && plan.category !== category) return false;
            if (!q) return true;
            return [plan.platform, plan.category, String(plan.price), String(plan.validity), plan.calls, plan.sms]
                .filter(Boolean)
                .some((v) => v.toLowerCase().includes(q));
        });
    }, [plans, provider, category, search]);

    const counts = useMemo(() => {
        const byProvider = {};
        for (const p of PROVIDERS) {
            const list = plans.filter((x) => x.platform === p.name);
            byProvider[p.name] = { total: list.length, active: list.filter((x) => x.isActive !== false).length };
        }
        return byProvider;
    }, [plans]);

    const handleDelete = async (plan) => {
        const result = await Swal.fire({
            title: "Delete this plan?",
            text: `${plan.platform} ₹${plan.price} / ${plan.validity} days`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Delete",
        });
        if (!result.isConfirmed) return;
        try {
            await API.delete(`/deleteRecharge_Plan/${plan._id}`);
            setPlans((prev) => prev.filter((p) => p._id !== plan._id));
            toast.success("Plan deleted");
        } catch (err) {
            console.error("Error deleting plan:", err);
            toast.error(err.response?.data?.message || "Failed to delete plan");
        }
    };

    const handleToggle = async (plan) => {
        const next = plan.isActive === false;
        try {
            const { data } = await API.patch(`/updateRecharge_Plan/${plan._id}/status`, { isActive: next });
            setPlans((prev) => prev.map((p) => (p._id === plan._id ? { ...p, isActive: data.isActive } : p)));
            toast.success(next ? "Plan enabled" : "Plan disabled");
        } catch (err) {
            console.error("Error updating plan status:", err);
            toast.error(err.response?.data?.message || "Failed to update status");
        }
    };

    const activeCount = filtered.filter((p) => p.isActive !== false).length;

    return (
        <PageLayout title="Plan Management">
            <AdminTabs />

            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold text-white">Recharge plans</h2>
                    <p className="text-sm text-gray-400">
                        Manage plans by provider. Disabled plans are hidden from customers.
                    </p>
                </div>
                <button
                    onClick={() => navigate(`/NetworkProvider/${provider === "All" ? "Jio" : provider}/add_plan`)}
                    className="flex items-center gap-2 rounded bg-[#50c878] px-4 py-2 text-sm font-medium text-black hover:bg-[#3da861]"
                >
                    <FaPlus size={12} /> Add plan
                </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <button
                    onClick={() => { setProvider("All"); setCategory("All"); }}
                    className={`rounded-xl border p-3 text-left ${provider === "All" ? "border-[#50c878] bg-[#50c878]/10" : "border-[#444444] bg-[#1e1e1e]"}`}
                >
                    <p className="text-xs text-gray-400">All providers</p>
                    <p className="text-lg font-semibold text-white">{plans.length}</p>
                    <p className="text-xs text-gray-500">{plans.filter((p) => p.isActive !== false).length} active</p>
                </button>
                {PROVIDERS.map((p) => (
                    <button
                        key={p.name}
                        onClick={() => { setProvider(p.name); setCategory("All"); }}
                        className={`rounded-xl border p-3 text-left ${provider === p.name ? "border-[#50c878] bg-[#50c878]/10" : "border-[#444444] bg-[#1e1e1e]"}`}
                    >
                        <p className="text-xs text-gray-400">{p.name}</p>
                        <p className="text-lg font-semibold text-white">{counts[p.name]?.total || 0}</p>
                        <p className="text-xs text-gray-500">{counts[p.name]?.active || 0} active</p>
                    </button>
                ))}
            </div>

            <div className="mb-4 flex flex-wrap gap-3">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by price, category, validity..."
                    className="min-w-[220px] flex-1 rounded border border-[#444444] bg-[#1e1e1e] px-3 py-2 text-sm text-white placeholder:text-gray-500"
                />
                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded border border-[#444444] bg-[#1e1e1e] px-3 py-2 text-sm text-white"
                >
                    {categories.map((c) => <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>)}
                </select>
            </div>

            <div className="mb-3 text-sm text-gray-400">
                Showing {filtered.length} plan{filtered.length === 1 ? "" : "s"} ({activeCount} active)
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#444444] bg-[#1e1e1e]">
                <table className="w-full text-sm text-white">
                    <thead>
                        <tr className="border-b border-[#444444] text-left text-gray-400">
                            <th className="px-4 py-3">Provider</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Price</th>
                            <th className="px-4 py-3">Validity</th>
                            <th className="px-4 py-3">Data</th>
                            <th className="px-4 py-3">Calls / SMS</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading plans...</td></tr>
                        ) : filtered.length === 0 ? (
                            <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No plans found.</td></tr>
                        ) : (
                            filtered.map((plan) => {
                                const active = plan.isActive !== false;
                                const dataLabel = plan.data?.dailyLimit
                                    ? `${plan.data.dailyLimit} GB/day`
                                    : plan.data?.totalData
                                        ? `${plan.data.totalData} GB`
                                        : "-";
                                return (
                                    <tr key={plan._id} className="border-b border-[#444444] hover:bg-[#2a2a2a]/50">
                                        <td className="px-4 py-3 font-medium">{plan.platform}</td>
                                        <td className="px-4 py-3 text-gray-300">{plan.category}</td>
                                        <td className="px-4 py-3">₹{plan.price}</td>
                                        <td className="px-4 py-3 text-gray-300">{plan.validity} days</td>
                                        <td className="px-4 py-3 text-gray-300">{dataLabel}</td>
                                        <td className="px-4 py-3 text-gray-400">{plan.calls || "-"} / {plan.sms || "-"}</td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${active ? "bg-[#50c878]/10 text-[#50c878]" : "bg-[#ef4444]/10 text-[#ef4444]"}`}>
                                                {active ? "Active" : "Disabled"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleToggle(plan)}
                                                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs ${active ? "text-[#f59e0b] hover:bg-[#f59e0b]/10" : "text-[#50c878] hover:bg-[#50c878]/10"}`}
                                                    title={active ? "Disable plan" : "Enable plan"}
                                                >
                                                    {active ? <FaToggleOn size={14} /> : <FaToggleOff size={14} />}
                                                    {active ? "Disable" : "Enable"}
                                                </button>
                                                <button
                                                    onClick={() => navigate(`/NetworkProvider/${plan.platform}/edit_plan/${plan._id}`)}
                                                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#60a5fa] hover:bg-[#3b82f6]/10"
                                                >
                                                    <FaEdit size={12} /> Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(plan)}
                                                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#ef4444] hover:bg-[#ef4444]/10"
                                                >
                                                    <FaTrash size={12} /> Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </PageLayout>
    );
};

export default Plan_Management;
