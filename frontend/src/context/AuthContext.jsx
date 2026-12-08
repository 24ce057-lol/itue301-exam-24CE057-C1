import { createContext, useCallback, useContext, useState } from "react";
const AuthContext = createContext(null);
function restoreSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("swiftparcel-auth"));
    return saved?.token && saved?.customer
      ? saved
      : { customer: null, token: null, role: null };
  } catch {
    return { customer: null, token: null, role: null };
  }
}
export function AuthProvider({ children }) {
  const [session, setSession] = useState(restoreSession);
  const login = useCallback(({ customer, token, role }) => {
    const next = {
      customer,
      token,
      role: role || customer?.role || "customer",
    };
    sessionStorage.setItem("swiftparcel-auth", JSON.stringify(next));
    setSession(next);
  }, []);
  const logout = useCallback(() => {
    sessionStorage.removeItem("swiftparcel-auth");
    setSession({ customer: null, token: null, role: null });
  }, []);
  return (
    <AuthContext.Provider value={{ ...session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
