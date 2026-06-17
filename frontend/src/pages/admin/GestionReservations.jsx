import React, { useEffect, useState } from 'react';
import { reservationsApi } from '../../api/reservationsApi';
import { sallesApi } from '../../api/sallesApi';
import { StatutBadge } from '../../components/ui/StatutBadge';
import { ModalConfirmation } from '../../components/ui/ModalConfirmation';
import { Loader } from '../../components/ui/Loader';
import { AlertMessage } from '../../components/ui/AlertMessage';
import { formatDisplayDate, getTodayISO, toISODate } from '../../utils/formatDate';
import './GestionReservations.css';

// Retourne la date d'hier au format YYYY-MM-DD (limite des "anciennes" reservations)
const getHierISO = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
};

export function GestionReservations() {
  const [reservations, setReservations] = useState([]);
  const [salles, setSalles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filters, setFilters] = useState({ statut: '', date: '', salle_id: '' });
  const [vue, setVue] = useState('actuelles'); // 'actuelles' | 'anciennes'
  const [refuseId, setRefuseId] = useState(null);
  const [motifRefus, setMotifRefus] = useState('');
  const [annulerId, setAnnulerId] = useState(null);
  const [motifAnnulation, setMotifAnnulation] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (filters.statut) params.statut = filters.statut;
      if (filters.salle_id) params.salle_id = filters.salle_id;
      if (filters.date) {
        // Filtre par date exacte : prioritaire sur la vue actuelle/ancienne
        params.date = filters.date;
      } else if (vue === 'anciennes') {
        // Anciennes reservations : dates passees (semaines passees)
        params.date_fin = getHierISO();
      } else {
        // Reservations actuelles et a venir : a partir d'aujourd'hui
        params.date_debut = getTodayISO();
      }

      const [resRes, sallesRes] = await Promise.all([
        reservationsApi.getAll(params),
        sallesApi.getAll()
      ]);
      setReservations(resRes.data.data?.data || []);
      setSalles(sallesRes.data.data || []);
    } catch (err) {
      setError('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters, vue]);

  // Rafraîchir quand l'utilisateur revient sur l'onglet (données potentiellement modifiées).
  useEffect(() => {
    const onFocus = () => fetchData();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [filters, vue]);

  // Fermer les modales avec la touche Echap (accessibilité clavier).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setRefuseId(null);
        setMotifRefus('');
        setAnnulerId(null);
        setMotifAnnulation('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dispatchReservationUpdated = () => {
    window.dispatchEvent(new Event('reservation:updated'));
  };

  const handleValider = async (id) => {
    try {
      await reservationsApi.valider(id);
      setSuccess('Reservation validee');
      fetchData();
      dispatchReservationUpdated();
    } catch (err) {
      setError('Erreur lors de la validation');
    }
  };

  const handleRefuser = async () => {
    if (!refuseId || !motifRefus || motifRefus.length < 10) {
      setError('Le motif doit contenir au moins 10 caracteres');
      return;
    }
    try {
      await reservationsApi.refuser(refuseId, motifRefus);
      setSuccess('Reservation refusee');
      setRefuseId(null);
      setMotifRefus('');
      fetchData();
      dispatchReservationUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du refus');
    }
  };

  const handleExport = async (format) => {
    try {
      const params = {};
      if (filters.statut) params.statut = filters.statut;
      if (filters.salle_id) params.salle_id = filters.salle_id;
      if (filters.date) {
        params.date = filters.date;
      } else if (vue === 'anciennes') {
        params.date_fin = getHierISO();
      } else {
        params.date_debut = getTodayISO();
      }

      const res = await reservationsApi.exportFichier(format, params);
      const ext = format === 'excel' ? 'xlsx' : 'pdf';
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reservations.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Erreur lors de l\'export');
    }
  };

  const handleAnnuler = async () => {
    if (!annulerId || !motifAnnulation || motifAnnulation.length < 10) {
      setError('Le motif doit contenir au moins 10 caracteres');
      return;
    }
    try {
      await reservationsApi.annuler(annulerId, motifAnnulation);
      setSuccess('Reservation annulee');
      setAnnulerId(null);
      setMotifAnnulation('');
      fetchData();
      dispatchReservationUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'annulation');
    }
  };

  if (loading && reservations.length === 0) return React.createElement(Loader);

  return React.createElement('div', { className: 'gestion-reservations-page page-fade-in' },
    React.createElement('h1', { className: 'page-title' }, 'Gestion des Reservations'),
    success && React.createElement(AlertMessage, { type: 'success', message: success, onClose: () => setSuccess('') }),
    error && React.createElement(AlertMessage, { type: 'error', message: error, onClose: () => setError('') }),
    React.createElement('div', { className: 'vue-tabs' },
      React.createElement('button', {
        className: `vue-tab ${vue === 'actuelles' ? 'vue-tab-active' : ''}`,
        onClick: () => setVue('actuelles')
      }, 'Réservations actuelles'),
      React.createElement('button', {
        className: `vue-tab ${vue === 'anciennes' ? 'vue-tab-active' : ''}`,
        onClick: () => setVue('anciennes')
      }, 'Anciennes réservations')
    ),
    React.createElement('div', { className: 'filters-bar' },
      React.createElement('select', {
        value: filters.statut,
        onChange: e => setFilters({ ...filters, statut: e.target.value })
      },
        React.createElement('option', { value: '' }, 'Tous les statuts'),
        React.createElement('option', { value: 'en_attente' }, 'En attente'),
        React.createElement('option', { value: 'validee' }, 'Validee'),
        React.createElement('option', { value: 'refusee' }, 'Refusee'),
        React.createElement('option', { value: 'annulee' }, 'Annulee')
      ),
      React.createElement('input', {
        type: 'date',
        value: filters.date,
        onChange: e => setFilters({ ...filters, date: e.target.value })
      }),
      React.createElement('select', {
        value: filters.salle_id,
        onChange: e => setFilters({ ...filters, salle_id: e.target.value })
      },
        React.createElement('option', { value: '' }, 'Toutes les salles'),
        salles.map(s => React.createElement('option', { key: s.id, value: s.id }, s.nom))
      ),
      React.createElement('div', { className: 'export-buttons' },
        React.createElement('button', { className: 'btn-export', onClick: () => handleExport('excel') }, '⬇ Excel'),
        React.createElement('button', { className: 'btn-export', onClick: () => handleExport('pdf') }, '⬇ PDF')
      )
    ),
    React.createElement('div', { className: 'table-wrapper' },
      React.createElement('table', { className: 'data-table' },
        React.createElement('thead', null,
          React.createElement('tr', null,
            React.createElement('th', null, 'Utilisateur'),
            React.createElement('th', null, 'Salle'),
            React.createElement('th', null, 'Date'),
            React.createElement('th', null, 'Horaire'),
            React.createElement('th', null, 'Objet'),
            React.createElement('th', null, 'Participants'),
            React.createElement('th', null, 'Statut'),
            React.createElement('th', null, 'Motif'),
            React.createElement('th', null, 'Actions')
          )
        ),
        React.createElement('tbody', null,
          reservations.map(r => React.createElement('tr', { key: r.id },
            React.createElement('td', null, r.utilisateur_prenom + ' ' + r.utilisateur_nom),
            React.createElement('td', null, r.salle_nom),
            React.createElement('td', null, formatDisplayDate(r.date)),
            React.createElement('td', null, r.heure_debut + ' - ' + r.heure_fin),
            React.createElement('td', null, r.objet),
            React.createElement('td', null, r.nb_participants),
            React.createElement('td', null, React.createElement(StatutBadge, { statut: r.statut })),
            React.createElement('td', null, r.motif_refus || r.motif_annulation || '-'),
            React.createElement('td', null,
              r.statut === 'en_attente' && React.createElement(React.Fragment, null,
                React.createElement('button', { className: 'btn-validate', onClick: () => handleValider(r.id) }, 'Valider'),
                React.createElement('button', { className: 'btn-reject', onClick: () => setRefuseId(r.id) }, 'Refuser')
              ),
              r.statut === 'validee' && React.createElement('button', { className: 'btn-reject', onClick: () => setAnnulerId(r.id) }, 'Annuler')
            )
          ))
        )
      )
    ),
    refuseId && React.createElement('div', { className: 'modal-overlay', onClick: () => { setRefuseId(null); setMotifRefus(''); } },
      React.createElement('div', { className: 'modal', onClick: e => e.stopPropagation(), role: 'dialog', 'aria-modal': true, 'aria-label': 'Motif du refus' },
        React.createElement('h3', null, 'Motif du refus'),
        React.createElement('textarea', {
          value: motifRefus,
          onChange: e => setMotifRefus(e.target.value),
          rows: 4,
          placeholder: 'Indiquez le motif du refus (minimum 10 caracteres)...'
        }),
        React.createElement('div', { className: 'modal-actions' },
          React.createElement('button', { className: 'btn-secondary', onClick: () => { setRefuseId(null); setMotifRefus(''); } }, 'Annuler'),
          React.createElement('button', { className: 'btn-primary', onClick: handleRefuser, disabled: motifRefus.length < 10 }, 'Confirmer le refus')
        )
      )
    ),
    annulerId && React.createElement('div', { className: 'modal-overlay', onClick: () => { setAnnulerId(null); setMotifAnnulation(''); } },
      React.createElement('div', { className: 'modal', onClick: e => e.stopPropagation(), role: 'dialog', 'aria-modal': true, 'aria-label': 'Motif de l\'annulation' },
        React.createElement('h3', null, 'Motif de l\'annulation'),
        React.createElement('textarea', {
          value: motifAnnulation,
          onChange: e => setMotifAnnulation(e.target.value),
          rows: 4,
          placeholder: 'Indiquez le motif de l\'annulation (minimum 10 caracteres)...'
        }),
        React.createElement('div', { className: 'modal-actions' },
          React.createElement('button', { className: 'btn-secondary', onClick: () => { setAnnulerId(null); setMotifAnnulation(''); } }, 'Annuler'),
          React.createElement('button', { className: 'btn-primary', onClick: handleAnnuler, disabled: motifAnnulation.length < 10 }, 'Confirmer l\'annulation')
        )
      )
    )
  );
}
