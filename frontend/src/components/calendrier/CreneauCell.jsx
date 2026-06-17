import React from 'react';

export function CreneauCell({ heure, statut, selected, enPlage, onClick }) {
  const statutClasses = {
    libre: 'creneau-libre',
    occupe: 'creneau-occupe',
    attente: 'creneau-attente',
    tampon: 'creneau-tampon'
  };

  const statutTooltips = {
    libre: 'Créneau disponible',
    occupe: 'Salle occupée (réservation validée)',
    attente: 'Réservé (en attente de validation)',
    tampon: 'Marge de 30 min requise'
  };

  const isClickable = statut === 'libre' || selected;

  const handleClick = () => {
    if (isClickable) onClick(heure);
  };

  const handleKeyDown = (e) => {
    if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick(heure);
    }
  };

  const tooltip = statutTooltips[statut] || '';

  return (
    <div
      className={`creneau-cell ${statutClasses[statut] || ''} ${selected ? 'creneau-selected' : ''} ${enPlage ? 'creneau-plage' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={isClickable ? 0 : -1}
      aria-pressed={selected || undefined}
      aria-disabled={!isClickable || undefined}
      aria-label={`Créneau ${heure} — ${tooltip}`}
      title={tooltip}
    >
      <span className="creneau-heure">{heure}</span>
    </div>
  );
}
