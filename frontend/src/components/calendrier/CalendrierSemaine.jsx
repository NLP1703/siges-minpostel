import React from 'react';
import { CreneauCell } from './CreneauCell';
import './CalendrierSemaine.css';

const HEURES = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];

export function CalendrierSemaine({ 
  reservations = [], 
  onCreneauClick,
  selectedDate = null,
  onDateChange 
}) {
  // Generate dates for the week
  const getWeekDates = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    
    return JOURS.map((_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return {
        jour: JOURS[index],
        date: date.toISOString().split('T')[0],
        numero: date.getDate()
      };
    });
  };

  const weekDates = getWeekDates();

  // Convertit "HH:MM" en minutes depuis minuit
  const heureToMinutes = (h) => {
    const [hh, mm] = (h || '').toString().substring(0, 5).split(':').map(Number);
    return (hh * 60) + (mm || 0);
  };

  // Get status for a specific cell
  // Règle métier appliquée :
  // - uniquement les réservations VALIDÉES bloquent
  // - marge tampon 30 minutes avant/après => "tampon"
  const getCreneauStatus = (jourIndex, heure) => {
    const date = weekDates[jourIndex].date;
    const heureCellMin = heureToMinutes(heure);
    const marge = 30;

    // Filtrer les réservations de la journée et validées
    const resValidees = (reservations || []).filter(r => {
      const rStatut = (r.statut || '').toString();
      // Le calendrier affiche uniquement les réservations validées
      if (rStatut !== 'validee') return false;


      // Normaliser la date (MySQL retourne parfois un objet Date)
      let resDate = r.date || r.date_reservation;
      if (resDate instanceof Date) {
        resDate = resDate.toISOString().split('T')[0];
      } else if (typeof resDate === 'string' && resDate.includes('T')) {
        resDate = resDate.split('T')[0];
      }

      return resDate === date;
    });

    // Déterminer si la cellule tombe dans une zone occupée ou tampon
    for (const r of resValidees) {
      const debut = (r.heure_debut || '').toString().substring(0, 5);
      const fin = (r.heure_fin || '').toString().substring(0, 5);
      // Robustesse : ne traiter que les bonnes heures
      if (!debut || !fin) continue;

      if (!debut || !fin) continue;

      const debutMin = heureToMinutes(debut);
      const finMin = heureToMinutes(fin);

      // Zone occupée : [début, fin)
      if (heureCellMin >= debutMin && heureCellMin < finMin) {
        return 'occupe';
      }

      // Zone tampon : [début - 30, fin + 30] hors zone occupée
      const tamponDebut = debutMin - marge;
      const tamponFin = finMin + marge;
      if (heureCellMin >= tamponDebut && heureCellMin < tamponFin) {
        return 'tampon';
      }
    }

    return 'libre';
  };

  return (
    <div className="calendrier-semaine">
      <div className="calendrier-header">
        <div className="calendrier-corner"></div>
        {JOURS.map((jour, index) => (
          <div 
            key={jour} 
            className={`calendrier-day-header ${selectedDate === weekDates[index].date ? 'selected' : ''}`}
            onClick={() => onDateChange && onDateChange(weekDates[index].date)}
          >
            <span className="day-name">{jour}</span>
            <span className="day-number">{weekDates[index].numero}</span>
          </div>
        ))}
      </div>
      
      <div className="calendrier-body">
        {HEURES.map((heure) => (
          <div key={heure} className="calendrier-row">
            <div className="calendrier-time">{heure}</div>
            {JOURS.map((_, jourIndex) => {
              const status = getCreneauStatus(jourIndex, heure);
              return (
                <div key={`${jourIndex}-${heure}`} className="calendrier-cell">
                  <CreneauCell 
                    heure={heure}
                    statut={status}
                    onClick={(h) => onCreneauClick && onCreneauClick(weekDates[jourIndex].date, h)}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}