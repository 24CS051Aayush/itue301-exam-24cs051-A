import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;

    let active = true;
    async function loadAgentData() {
      setLoading(true);
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();

        if (active) {
          setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
          setHubs(Array.isArray(hubsData.hubs) ? hubsData.hubs : []);
        }
      } catch {
        if (active) setFeedback('Unable to load agent operations data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const advanceParcelStatus = async (parcelId) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_URL}/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data.message || 'Status update failed.');
        return;
      }
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setFeedback(`Updated ${data.parcel.trackingId} to "${data.parcel.status}".`);
    } catch {
      setFeedback('Network error updating parcel status.');
    }
  };

  const toggleHub = async (hubId) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_URL}/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data.message || 'Failed to update hub.');
        return;
      }
      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setFeedback(`Toggled ${data.hub.name} operational status.`);
    } catch {
      setFeedback('Network error updating hub.');
    }
  };

  const totalParcels = parcels.length;
  const pendingParcels = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;
  const operationalHubs = hubs.filter((h) => h.isOperational).length;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Panel — Delivery &amp; Hub Operations</h1>
          <p className="subtitle">
            Advance parcel delivery stages sequentially and manage hub availability.
          </p>
        </div>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {loading && <div className="loading-box">Loading agent workspace...</div>}

      {!loading && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Total Parcels</span>
              <span className="kpi-value">{totalParcels}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Pending Deliveries</span>
              <span className="kpi-value">{pendingParcels}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Operational Hubs</span>
              <span className="kpi-value">
                {operationalHubs} / {hubs.length}
              </span>
            </div>
          </div>

          <div className="agent-sections">
          <div className="card">
            <h2>Parcel Status Updates</h2>
            {parcels.length === 0 ? (
              <p className="subtitle">No parcels queued for status updates yet.</p>
            ) : (
              <div className="agent-list">
                {parcels.map((parcel) => {
                  const idx = STATUS_FLOW.indexOf(parcel.status);
                  const nextStatus =
                    idx >= 0 && idx < STATUS_FLOW.length - 1
                      ? STATUS_FLOW[idx + 1]
                      : null;

                  return (
                    <div key={parcel._id} className="agent-row">
                      <div>
                        <strong>{parcel.trackingId}</strong> — {parcel.destinationCity} (
                        {parcel.status})
                      </div>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => advanceParcelStatus(parcel._id)}
                        >
                          Move to {nextStatus}
                        </button>
                      ) : (
                        <span className="muted-tag">Final state</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h2>Hub Operational Controls</h2>
            <div className="agent-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="agent-row">
                  <div>
                    <strong>{hub.name}</strong> ({hub.city}) —{' '}
                    <span>{hub.isOperational ? 'Operational' : 'Offline'}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => toggleHub(hub._id)}
                  >
                    Toggle Status
                  </button>
                </div>
              ))}
            </div>
          </div>
          </div>
        </>
      )}
    </section>
  );
}
