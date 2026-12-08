import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link className="brand" to={token ? "/my-parcels" : "/"}>
          <span className="brand-icon">↗</span>SwiftParcel
          <span className="brand-dot">.</span>
        </Link>
        <nav aria-label="Main navigation">
          {token ? (
            <>
              <Link
                aria-current={pathname === "/my-parcels" ? "page" : undefined}
                to="/my-parcels"
              >
                My parcels
              </Link>
              <Link
                aria-current={pathname === "/book" ? "page" : undefined}
                to="/book"
              >
                Book a parcel
              </Link>
              {role === "agent" && (
                <Link
                  aria-current={pathname === "/agent" ? "page" : undefined}
                  to="/agent"
                >
                  Agent panel
                </Link>
              )}
              <span className="nav-name">{customer?.name}</span>
              <button
                className="logout"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <span className="nav-caption">
              Every parcel. A promise delivered.
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
