import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function ProtectedRoute({ children, agentOnly = false }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (agentOnly && role !== "agent")
    return <Navigate to="/my-parcels" replace />;
  return children;
}
