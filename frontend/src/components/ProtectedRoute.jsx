import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function ProtectedRoute({ children, agentOnly = false, customerOnly = false }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (agentOnly && role !== "agent" && role !== "admin")
    return <Navigate to="/my-parcels" replace />;
  if (customerOnly && role !== "customer")
    return (role === "agent" || role === "admin") ? <Navigate to="/agent" replace /> : (
      <main className="container"><p className="alert" role="alert">Parcel booking and My Parcels require a customer account. Please log out and sign in as a customer.</p></main>
    );
  return children;
}
