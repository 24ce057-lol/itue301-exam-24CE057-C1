import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import ParcelCard from "../components/ParcelCard";
const statuses = [
  "booked",
  "in-transit",
  "out-for-delivery",
  "delivered",
  "cancelled",
];
export default function MyParcelsPage() {
  const { token, customer, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [retry, setRetry] = useState(0);
  const [actionMessage, setActionMessage] = useState("");
  const pending = useRef(new Set());
  useEffect(() => {
    // Cancel an unfinished fetch when the page unmounts or authentication changes.
    const controller = new AbortController();
    setLoading(true);
    setError("");
    async function load() {
      try {
        const data = await api("/parcels/my", {
          token,
          signal: controller.signal,
        });
        setParcels(data.parcels);
      } catch (err) {
        if (err.name === "AbortError") return;
        if (err.status === 401) {
          logout();
          navigate("/", { replace: true });
        } else setError("Unable to load your parcels. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [token, logout, navigate, retry]);
  async function cancelParcel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel || pending.current.has(trackingId)) return;
    pending.current.add(trackingId);
    setActionMessage(`Cancelling ${trackingId}…`);
    try {
      const data = await api(`/parcels/${parcel._id}/cancel`, {
        token,
        method: "PATCH",
      });
      // Replace just the changed parcel. Do not re-fetch the entire list.
      setParcels((current) =>
        current.map((item) => (item._id === parcel._id ? data.parcel : item)),
      );
      setActionMessage(`Parcel ${trackingId} cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/", { replace: true });
      } else setActionMessage(err.message);
    } finally {
      pending.current.delete(trackingId);
    }
  }
  // Filtering is local: it does not trigger the effect or another API request.
  const filteredParcels = parcels.filter(
    (parcel) => filter === "all" || parcel.status === filter,
  );
  return (
    <main className="container">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR DELIVERY DESK</p>
          <h1>My parcels</h1>
          <p className="muted">
            Hello{customer?.name ? `, ${customer.name}` : ""}. Here’s where
            every journey stands.
          </p>
        </div>
        <Link className="primary" to="/book">
          + Book a parcel
        </Link>
      </div>
      {!loading && !error && (
        <div className="stats">
          <div>
            <span>Total parcels</span>
            <strong>{parcels.length.toString().padStart(2, "0")}</strong>
          </div>
          <div>
            <span>On the move</span>
            <strong>
              {parcels
                .filter((p) =>
                  ["booked", "in-transit", "out-for-delivery"].includes(
                    p.status,
                  ),
                )
                .length.toString()
                .padStart(2, "0")}
            </strong>
          </div>
          <div>
            <span>Delivered</span>
            <strong>
              {parcels
                .filter((p) => p.status === "delivered")
                .length.toString()
                .padStart(2, "0")}
            </strong>
          </div>
        </div>
      )}
      <div className="list-toolbar">
        <h2>
          Your shipments{" "}
          <span className="count">
            {loading ? "…" : filteredParcels.length}
          </span>
        </h2>
        <label className="filter-label">
          Status
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>
      {actionMessage && (
        <p role="status" className="alert">
          {actionMessage}
        </p>
      )}
      {loading ? (
        <div className="empty loading-parcels" role="status">
          <span className="spinner" />
          Loading your parcels…
        </div>
      ) : error ? (
        <div className="empty">
          <p role="alert">{error}</p>
          <button className="primary" onClick={() => setRetry(retry + 1)}>
            Try again
          </button>
        </div>
      ) : filteredParcels.length ? (
        <div className="parcel-grid">
          {filteredParcels.map((parcel, index) => (
            <div
              className="parcel-motion"
              key={parcel._id}
              style={{ "--i": index }}
            >
              <ParcelCard
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={cancelParcel}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <span className="empty-icon">▣</span>
          <h2>
            {parcels.length
              ? "No parcels with this status"
              : "Your next journey starts here"}
          </h2>
          <p>
            {parcels.length
              ? "Choose another status to see more shipments."
              : "Book your first parcel and follow its progress right here."}
          </p>
          {!parcels.length && (
            <Link className="primary" to="/book">
              Book your first parcel →
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
