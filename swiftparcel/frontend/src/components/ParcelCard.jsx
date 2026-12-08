const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#64748b',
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
  const badgeColor = STATUS_COLOR_MAP[status] || '#64748b';

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="tracking-id">{trackingId}</span>
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
        </div>
        <span className="badge" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <p className="parcel-meta">
        <strong>Destination:</strong> {destinationCity}
      </p>
      <p className="parcel-meta">
        <strong>Weight:</strong> {weightKg} kg
      </p>
      <p className="parcel-meta">
        <strong>Service:</strong> {serviceType}
      </p>
      <p className="parcel-meta">
        <strong>Charge:</strong> ₹{charge}
      </p>

      {status === 'booked' && onCancel && (
        <button
          type="button"
          className="btn btn-danger"
          style={{ marginTop: '0.5rem' }}
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
