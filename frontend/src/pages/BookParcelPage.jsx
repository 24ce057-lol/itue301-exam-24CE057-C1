import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [trackingId, setTrackingId] = useState("");
  const [retry, setRetry] = useState(0);
  const [form, setForm] = useState({
    originHubId: "",
    destinationCity: "",
    weightKg: "2",
    serviceType: "standard",
  });
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api("/hubs", { token, signal: controller.signal })
      .then((data) => setHubs(data.hubs))
      .catch((err) => {
        if (err.name === "AbortError") return;
        if (err.status === 401) {
          logout();
          navigate("/", { replace: true });
        } else setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, logout, navigate, retry]);
  const weight = Number(form.weightKg);
  const validWeight =
    form.weightKg !== "" &&
    Number.isFinite(weight) &&
    weight >= 0.1 &&
    weight <= 30;
  // Derived data: changing any form input recalculates this without extra state.
  // This is only an estimate; the API calculates the saved charge independently.
  const estimate = validWeight
    ? Math.round(
        (50 + 20 * weight) * (form.serviceType === "express" ? 1.5 : 1),
      )
    : null;
  const change = (event) => {
    setTrackingId("");
    setForm({ ...form, [event.target.name]: event.target.value });
  };
  async function submit(event) {
    event.preventDefault();
    setError("");
    setTrackingId("");
    if (!validWeight) {
      setError("Weight must be between 0.1 and 30 kg.");
      return;
    }
    if (!form.destinationCity.trim()) {
      setError("Please enter a destination city.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await api("/parcels", {
        token,
        method: "POST",
        body: {
          ...form,
          destinationCity: form.destinationCity.trim(),
          weightKg: weight,
        },
      });
      const id = data.trackingId || data.parcel?.trackingId;
      if (!id)
        throw new Error(
          "Booking response is missing a tracking ID. Check My Parcels before booking again.",
        );
      setTrackingId(id);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/", { replace: true });
      } else setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <main className="container">
      <p className="eyebrow">MAKE YOUR NEXT MOVE</p>
      <h1>Book a parcel</h1>
      <p className="muted subtitle">
        A few details. A new journey. We’ll take it from here.
      </p>
      {error && (
        <div role="alert" className="alert error">
          {error}{" "}
          {hubs.length === 0 && (
            <button onClick={() => setRetry(retry + 1)}>
              Retry loading hubs
            </button>
          )}
        </div>
      )}
      {trackingId && (
        <div role="status" className="alert success">
          Parcel booked successfully! Your tracking ID:{" "}
          <strong>{trackingId}</strong>.{" "}
          <Link to="/my-parcels">View My Parcels →</Link>
        </div>
      )}
      <div className="booking-layout">
        <form className="panel" onSubmit={submit}>
          <div className="section-title">
            <span className="step-number">01</span>
            <h2>Delivery details</h2>
          </div>
          <fieldset disabled={submitting || loading}>
            <label>
              Origin hub
              <select
                name="originHubId"
                required
                value={form.originHubId}
                onChange={change}
              >
                <option value="">
                  {loading ? "Loading hubs…" : "Select your origin hub"}
                </option>
                {hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={!hub.isOperational}
                  >
                    {hub.name}
                    {hub.city ? ` · ${hub.city}` : ""}
                    {!hub.isOperational ? " (Not operational)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Destination city
              <input
                name="destinationCity"
                required
                maxLength={100}
                value={form.destinationCity}
                onChange={change}
                placeholder="Where is your parcel headed?"
              />
            </label>
            <label>
              Parcel weight (kg)
              <input
                name="weightKg"
                type="number"
                min="0.1"
                max="30"
                step="any"
                required
                value={form.weightKg}
                onChange={change}
              />
              <small>Accepted weight: 0.1–30 kg</small>
            </label>
            <label>
              Service type
              <select
                name="serviceType"
                value={form.serviceType}
                onChange={change}
              >
                <option value="standard">Standard delivery</option>
                <option value="express">Express delivery</option>
              </select>
            </label>
            <button
              className="primary full"
              aria-busy={submitting}
              disabled={
                !hubs.some((hub) => hub.isOperational) || Boolean(trackingId)
              }
            >
              {" "}
              {submitting && <span className="spinner" aria-hidden="true" />}
              {submitting ? (
                "Booking your parcel…"
              ) : (
                <>
                  Confirm booking{" "}
                  <span className="button-arrow" aria-hidden="true">
                    →
                  </span>
                </>
              )}
            </button>
          </fieldset>
        </form>
        <aside className="estimate-panel">
          <p className="eyebrow">CLEAR PRICING. NO GUESSWORK.</p>
          <h2>Your delivery estimate</h2>
          <p className="estimate" aria-live="polite">
            <span>Estimated charge:</span>{" "}
            <strong key={estimate} className="estimate-value">
              {estimate === null ? "—" : `₹${estimate}`}
            </strong>
          </p>
          <div className="estimate-row">
            <span>Base charge</span>
            <strong>₹50</strong>
          </div>
          <div className="estimate-row">
            <span>Per kilogram</span>
            <strong>₹20</strong>
          </div>
          <div className="estimate-row">
            <span>Service</span>
            <strong>
              {form.serviceType === "express" ? "Express × 1.5" : "Standard"}
            </strong>
          </div>
          <p className="estimate-note">
            The final charge is calculated by the server when your booking is
            confirmed.
          </p>
          <div className="packing-tip">
            <strong>A little care goes a long way.</strong>
            <p>
              Pack securely and check your destination before confirming your
              booking.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
