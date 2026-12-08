import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { calculateCharge } from '../utils/calculateCharge';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  // Derived during render from weightKg and serviceType state
  const estimatedCharge = calculateCharge(weightKg, serviceType);

  useEffect(() => {
    let active = true;
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to load hubs');
        }
        if (active) {
          const hubList = data.data || [];
          setHubs(hubList);
          const firstOperational = hubList.find((h) => h.isOperational) || hubList[0];
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoadingHubs(false);
      }
    };

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.errors ? data.errors.join(', ') : data.message || 'Booking failed'
        );
      }

      setBookedParcel(data.data);
      setDestinationCity('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Book a Parcel</h1>

        {error && <div className="alert-error">{error}</div>}

        {bookedParcel && (
          <div className="alert-success">
            Parcel booked successfully! Tracking ID:{' '}
            <strong>{bookedParcel.trackingId}</strong> (Charged: ₹{bookedParcel.charge})
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={loadingHubs}
              required
            >
              {loadingHubs && <option value="">Loading hubs...</option>}
              {!loadingHubs && hubs.length === 0 && (
                <option value="">No hubs available</option>
              )}
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {hub.isOperational ? '' : ' [Not Operational]'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              required
              placeholder="e.g. Hyderabad"
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Weight (kg) (0.1 – 30)</label>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express (1.5x)</option>
            </select>
          </div>

          <div className="estimate-box">
            Estimated charge: ₹{estimatedCharge > 0 ? estimatedCharge : '—'}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting || loadingHubs}
          >
            {submitting ? 'Booking Parcel...' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </div>
  );
}
