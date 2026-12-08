// A presentational component: props come in, callbacks go out; no API calls here.
const statusColors = {
  booked: { background: "var(--booked-bg)", color: "var(--booked-text)" },
  "in-transit": {
    background: "var(--transit-bg)",
    color: "var(--transit-text)",
  },
  "out-for-delivery": {
    background: "var(--delivery-bg)",
    color: "var(--delivery-text)",
  },
  delivered: {
    background: "var(--delivered-bg)",
    color: "var(--delivered-text)",
  },
  cancelled: {
    background: "var(--cancelled-bg)",
    color: "var(--cancelled-text)",
  },
};
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  return (
    <article className="parcel-card" data-status={status}>
      <div className="card-top">
        <span className="parcel-icon" aria-hidden="true">
          ▣
        </span>
        <span key={status} className="status" style={statusColors[status]}>
          ● {status}
        </span>
      </div>
      <p className="eyebrow">TRACKING ID</p>
      <h2 className="tracking">{trackingId}</h2>
      <div className="destination">
        <span aria-hidden="true">↗</span>
        <div>
          <small>Delivering to</small>
          <h3>{destinationCity}</h3>
        </div>
      </div>
      <div className="parcel-details">
        <div>
          <small>Weight</small>
          <strong>{weightKg} kg</strong>
        </div>
        <div>
          <small>Service</small>
          <strong>
            {serviceType === "express" ? (
              <span className="express">EXPRESS</span>
            ) : (
              serviceType
            )}
          </strong>
        </div>
        <div>
          <small>Charge</small>
          <strong>₹{charge}</strong>
        </div>
      </div>
      <div className="card-footer">
        {status === "booked" ? (
          <>
            <small>Ready for the next mile</small>
            <button
              className="cancel-button"
              onClick={() => onCancel(trackingId)}
            >
              Cancel
            </button>
          </>
        ) : (
          <small>
            {status === "delivered"
              ? "Delivered with care"
              : status === "cancelled"
                ? "This booking was cancelled"
                : "Your parcel is on its way"}
          </small>
        )}
      </div>
    </article>
  );
}
