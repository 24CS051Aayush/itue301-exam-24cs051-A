import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!response.ok) {
          if (active) setError('Unable to load your parcels. Please try again.');
          return;
        }

        const data = await response.json();
        if (active) {
          setParcels(Array.isArray(data.parcels) ? data.parcels : []);
        }
      } catch {
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setActionError('');
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const response = await fetch(`${API_URL}/parcels/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setActionError(data.message || 'Could not cancel parcel.');
        return;
      }

      setParcels((prev) =>
        prev.map((item) => (item._id === data.parcel._id ? data.parcel : item))
      );
    } catch {
      setActionError('Network error while cancelling parcel.');
    }
  };

  // Derive KPI metrics and filtered list at render time from parcels state
  const totalParcels = parcels.length;
  const activeParcels = parcels.filter(
    (p) => p.status === 'booked' || p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredParcels = parcels.filter((p) => p.status === 'delivered').length;
  const totalSpent = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + Number(p.charge || 0), 0);

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="subtitle">Track status or cancel newly booked shipments.</p>
        </div>

        <label className="filter-control">
          <span>Filter by Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!loading && !error && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Total Parcels</span>
            <span className="kpi-value">{totalParcels}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Active Shipments</span>
            <span className="kpi-value">{activeParcels}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Delivered</span>
            <span className="kpi-value">{deliveredParcels}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Total Spent</span>
            <span className="kpi-value">₹{totalSpent}</span>
          </div>
        </div>
      )}

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && <div className="loading-box">Loading your parcels...</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="empty-state">
          No parcels found{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
