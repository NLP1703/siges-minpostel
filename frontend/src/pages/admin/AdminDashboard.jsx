import React, { useEffect, useState } from 'react';
import { dashboardApi } from '../../api/dashboardApi';
import { reservationsApi } from '../../api/reservationsApi';
import { useReservations } from '../../hooks/useReservations';
import { CalendrierSemaine } from '../../components/calendrier/CalendrierSemaine';
import { Loader } from '../../components/ui/Loader';
import { AlertMessage } from '../../components/ui/AlertMessage';
import { StatCard } from '../../components/stats/StatCard';
import './AdminDashboard.css';

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const { reservations, loading: resLoading, refetch } = useReservations({ limit: 100 }); // Toutes les réservations pour calendrier

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const statsRes = await dashboardApi.getStats();
        setStats(statsRes.data.data);
      } catch (err) {
        setError('Erreur chargement stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleDateChange = (date) => {
    setSelectedDate(date);
  };

  const handleCreneauClick = (date, heure) => {
    console.log('Creneau cliqué:', date, heure);
    // Optionnel : ouvrir modal réservation ou détails
  };

  if (loading || resLoading) return <Loader />;

  return (
    <div className="admin-dashboard-page page-fade-in">
      <h1 className="page-title">Dashboard Administrateur</h1>

      {actionMsg && <AlertMessage type="success" message={actionMsg} onClose={() => setActionMsg('')} />}
      {error && <AlertMessage type="error" message={error} onClose={() => setError('')} />}

      {/* KPI Cards conservées en haut */}
      <div className="kpi-grid">
        <StatCard title="Réservations aujourd'hui" value={stats?.reservations_aujourd_hui || 0} color="#007A5E" />
        <StatCard title="En attente" value={stats?.en_attente || 0} color="#FFA500" />
        <StatCard title="Validées ce mois" value={stats?.validees_ce_mois || 0} color="#28A745" />
        <StatCard title="Refusées ce mois" value={stats?.refusees_ce_mois || 0} color="#DC3545" />
      </div>

      {/* Calendrier à la place des graphiques */}
      <div className="calendar-section">
        <h2>Planning Hebdomadaire</h2>
        <div className="calendar-container">
          <CalendrierSemaine 
            reservations={reservations}
            onCreneauClick={handleCreneauClick}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
          />
        </div>
      </div>
    </div>
  );
}

