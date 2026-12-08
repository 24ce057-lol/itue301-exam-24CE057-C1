import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { customer, role, logout } = useAuth();
  const navigate = useNavigate();
  const name = customer?.name?.trim() || "SwiftParcel member";
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const roleLabel = { customer: "Customer", agent: "Delivery agent", admin: "Administrator" }[role] || "Member";
  const joined = customer?.createdAt ? new Date(customer.createdAt) : null;
  const joinedLabel = joined && !Number.isNaN(joined.getTime())
    ? joined.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "Not available";

  return (
    <main className="container">
      <p className="eyebrow">YOUR SWIFTPARCEL ACCOUNT</p>
      <h1>My profile</h1>
      <p className="muted subtitle">Your details, your role, and your next delivery.</p>
      <div className="profile-layout">
        <aside className="panel profile-summary">
          <div className="profile-avatar" aria-hidden="true">{initials}</div>
          <h2>{name}</h2>
          <span className="profile-role">{roleLabel}</span>
          <p className="muted">{role === "customer" ? "Your account for booking and following your parcels." : (role === "agent" || role === "admin") ? "Your account for delivery operations. Customer accounts are used to book parcels." : "Your SwiftParcel account details."}</p>
          <button className="cancel-button" onClick={() => { logout(); navigate("/", { replace: true }); }}>Log out</button>
        </aside>
        <section className="panel profile-details" aria-labelledby="profile-details-heading">
          <div className="section-title"><span className="step-number" aria-hidden="true">01</span><h2 id="profile-details-heading">Account details</h2></div>
          <dl className="profile-fields">
            <div><dt>Full name</dt><dd>{name}</dd></div>
            <div><dt>Email address</dt><dd>{customer?.email || "Not provided"}</dd></div>
            <div><dt>Phone number</dt><dd>{customer?.phone || "Not provided"}</dd></div>
            <div><dt>Account role</dt><dd>{roleLabel}</dd></div>
            <div><dt>Member since</dt><dd>{joinedLabel}</dd></div>
          </dl>
          <p className="profile-note">These are the details from your current sign-in. Profile editing is not available yet.</p>
          <div className="profile-actions">
            {role === "customer" && <><Link className="primary" to="/book">Book a parcel <span className="button-arrow" aria-hidden="true">→</span></Link><Link to="/my-parcels">View my parcels</Link></>}
            {(role === "agent" || role === "admin") && <Link className="primary" to="/agent">Open agent panel <span className="button-arrow" aria-hidden="true">→</span></Link>}
          </div>
        </section>
      </div>
    </main>
  );
}
