import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./Layout";
import Login from "./pages/Login";
import Signup from "./pages/SignUp";
import ForgotPassword from "./pages/Forgot_Password";
import ChangePassword from "./pages/Change_Password";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import Regions from "./pages/Regions";
import Admin_Transactions from "./pages/Admin_Transactions";
import Admin_Audit from "./pages/Admin_Audit";
import Coupon_Management from "./pages/Coupon_Management";
import Feedback_Management from "./pages/Feedback_Management";
import Plan_Management from "./pages/Plan_Management";
import NetworkProvider from "./pages/NetworkProvider";
import Transaction from "./pages/Transaction";
import Buy_Plan from "./components/Buy_Plan";
import Provider from "./pages/Provider";
import Help from "./pages/Help";
import Terms from "./pages/terms_condition";
import Receipt from "./components/Receipt";
import Add_Recharge_Plan from "./pages/Add_Recharge_Plan";
import Edit_Recharge_Plan from "./pages/Edit_Recharge_Plan";
import Payment_Details from "./pages/Payment_Details";
import OTP_Verification from "./pages/OTP_Verification";
import User_Management from "./pages/User_Management";
import QueryPage from './pages/Query_Page';
import { ProtectedRoute, AdminRoute } from "./components/RouteGuards";

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/NetworkProvider" element={<NetworkProvider />} />
          <Route path="/NetworkProvider/:provider" element={<Provider />} />
          <Route path="/Transaction" element={<ProtectedRoute><Transaction /></ProtectedRoute>} />
          <Route path="/User_Management" element={<AdminRoute><User_Management /></AdminRoute>} />
          <Route path="/admin/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/admin/regions" element={<AdminRoute><Regions /></AdminRoute>} />
          <Route path="/admin/transactions" element={<AdminRoute><Admin_Transactions /></AdminRoute>} />
          <Route path="/admin/plans" element={<AdminRoute><Plan_Management /></AdminRoute>} />
          <Route path="/admin/audit" element={<AdminRoute><Admin_Audit /></AdminRoute>} />
          <Route path="/admin/coupons" element={<AdminRoute><Coupon_Management /></AdminRoute>} />
          <Route path="/admin/feedback" element={<AdminRoute><Feedback_Management /></AdminRoute>} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/Help" element={<Help />} />
          <Route path="/query" element={<AdminRoute><QueryPage /></AdminRoute>} />
        </Route>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/Profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
        <Route path="/NetworkProvider/:provider/buy" element={<ProtectedRoute><Buy_Plan /></ProtectedRoute>} />
        <Route path="/NetworkProvider/:provider/add_plan" element={<AdminRoute><Add_Recharge_Plan /></AdminRoute>} />
        <Route path="/NetworkProvider/:provider/edit_plan/:planId" element={<AdminRoute><Edit_Recharge_Plan /></AdminRoute>} />
        <Route path="/receipt" element={<ProtectedRoute><Receipt /></ProtectedRoute>} />
        <Route path="/payment-details" element={<ProtectedRoute><Payment_Details /></ProtectedRoute>} />
        <Route path="/otp-verification" element={<ProtectedRoute><OTP_Verification /></ProtectedRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
