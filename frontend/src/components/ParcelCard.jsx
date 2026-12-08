const STATUS_COLOURS = {
  booked: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd', label: 'blue' },
  'in-transit': { bg: '#ffedd5', text: '#c2410c', border: '#fdba74', label: 'orange' },
  'out-for-delivery': { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe', label: 'purple' },
  delivered: { bg: '#dcfce7', text: '#15803d', border: '#86efac', label: 'green' },
  cancelled: { bg: '#f3f4f6', text: '#4b5563', border: '#d1d5db', label: 'grey' },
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
  const badgeStyle = STATUS_COLOURS[status] || STATUS_COLOURS.cancelled;

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-tracking-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span
            className="status-pill"
            style={{
              backgroundColor: badgeStyle.bg,
              color: badgeStyle.text,
              borderColor: badgeStyle.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="parcel-detail-tile">
          <span className="detail-label">Destination City</span>
          <p className="detail-value">{destinationCity}</p>
        </div>
        <div className="parcel-detail-tile">
          <span className="detail-label">Weight</span>
          <p className="detail-value">{weightKg} kg</p>
        </div>
        <div className="parcel-detail-tile">
          <span className="detail-label">Service Type</span>
          <p className="detail-value capitalize">{serviceType}</p>
        </div>
        <div className="parcel-detail-tile">
          <span className="detail-label">Charge</span>
          <p className="detail-value">₹{charge}</p>
        </div>
      </div>

      {status === 'booked' && typeof onCancel === 'function' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
