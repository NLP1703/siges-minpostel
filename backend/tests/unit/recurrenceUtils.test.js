// tests/unit/recurrenceUtils.test.js
const { genererDatesRecurrentes, MAX_OCCURRENCES } = require('../../utils/recurrenceUtils');

describe('recurrenceUtils.genererDatesRecurrentes()', () => {
  it('génère des occurrences hebdomadaires (pas de 7 jours)', () => {
    const dates = genererDatesRecurrentes('2026-06-01', 'hebdomadaire', 3);
    expect(dates).toEqual(['2026-06-01', '2026-06-08', '2026-06-15']);
  });

  it('génère des occurrences quotidiennes (pas de 1 jour)', () => {
    const dates = genererDatesRecurrentes('2026-06-01', 'quotidienne', 3);
    expect(dates).toEqual(['2026-06-01', '2026-06-02', '2026-06-03']);
  });

  it('génère des occurrences mensuelles (pas de 1 mois)', () => {
    const dates = genererDatesRecurrentes('2026-01-15', 'mensuelle', 3);
    expect(dates).toEqual(['2026-01-15', '2026-02-15', '2026-03-15']);
  });

  it('inclut toujours la date de départ comme première occurrence', () => {
    const dates = genererDatesRecurrentes('2026-06-01', 'hebdomadaire', 1);
    expect(dates).toEqual(['2026-06-01']);
  });

  it('gère le passage de mois pour une récurrence hebdomadaire', () => {
    const dates = genererDatesRecurrentes('2026-06-25', 'hebdomadaire', 2);
    expect(dates).toEqual(['2026-06-25', '2026-07-02']);
  });

  it('rejette un type de récurrence invalide', () => {
    expect(() => genererDatesRecurrentes('2026-06-01', 'annuelle', 3)).toThrow(/invalide/i);
  });

  it('rejette un nombre d\'occurrences hors bornes', () => {
    expect(() => genererDatesRecurrentes('2026-06-01', 'hebdomadaire', 0)).toThrow();
    expect(() => genererDatesRecurrentes('2026-06-01', 'hebdomadaire', MAX_OCCURRENCES + 1)).toThrow();
  });
});
