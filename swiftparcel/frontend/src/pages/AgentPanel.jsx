import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [parcelIdInput, setParcelIdInput] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const fetchHubs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load hubs');
      setHubs(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHubs();
  }, []);

  const handleToggleHub = async (hubId) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to toggle hub');
      setHubs((prev) => prev.map((h) => (h._id === hubId ? data.data : h)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    if (!parcelIdInput.trim()) return;

    try {
      const res = await fetch(
        `${API_URL}/api/v1/parcels/${parcelIdInput.trim()}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        }
      );
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Status update failed');
      setStatusMessage(
        `Parcel ${data.data.trackingId} moved to "${data.data.status}".`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h1>Agent Operations Panel</h1>

      {error && <div className="alert-error">{error}</div>}
      {statusMessage && <div className="alert-success">{statusMessage}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginTop: 0 }}>Parcel Status Updates</h2>
        <p style={{ color: '#475569' }}>
          Advance parcel status step-by-step along the delivery flow (booked →
          in-transit → out-for-delivery → delivered).
        </p>
        <form onSubmit={handleAdvanceStatus} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={parcelIdInput}
            onChange={(e) => setParcelIdInput(e.target.value)}
            placeholder="Enter Parcel MongoDB _id"
            style={{
              flex: '1 1 260px',
              padding: '0.55rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
            }}
          />
          <button type="submit" className="btn btn-primary">
            Advance Next Status
          </button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Hub Operational Status (Cache Invalidated on Toggle)</h2>
        {loading ? (
          <p>Loading hubs...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {hubs.map((hub) => (
              <div
                key={hub._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              >
                <div>
                  <strong>{hub.name}</strong> ({hub.city}, {hub.pincode})
                  <div style={{ fontSize: '0.85rem', color: hub.isOperational ? '#16a34a' : '#dc2626' }}>
                    {hub.isOperational ? 'Operational' : 'Not Operational'}
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn ${hub.isOperational ? 'btn-danger' : 'btn-primary'}`}
                  onClick={() => handleToggleHub(hub._id)}
                >
                  {hub.isOperational ? 'Disable Hub' : 'Enable Hub'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
