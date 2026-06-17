// tests/unit/creneauService.test.js
const creneauService = require('../../services/creneauService');

describe('CreneauService — logique métier des créneaux', () => {
  describe('getHeuresBase()', () => {
    it('génère les créneaux de 08:00 à 17:00', () => {
      const heures = creneauService.getHeuresBase();
      expect(heures[0]).toBe('08:00');
      expect(heures[heures.length - 1]).toBe('17:00');
      expect(heures).toHaveLength(10);
    });
  });

  describe('heureToMinutes()', () => {
    it('convertit correctement une heure en minutes', () => {
      expect(creneauService.heureToMinutes('00:00')).toBe(0);
      expect(creneauService.heureToMinutes('08:30')).toBe(510);
      expect(creneauService.heureToMinutes('18:00')).toBe(1080);
    });
  });

  describe('minutesToHeure()', () => {
    it('convertit correctement des minutes en heure', () => {
      expect(creneauService.minutesToHeure(0)).toBe('00:00');
      expect(creneauService.minutesToHeure(510)).toBe('08:30');
      expect(creneauService.minutesToHeure(1080)).toBe('18:00');
    });

    it('est la fonction inverse de heureToMinutes', () => {
      const heure = '14:15';
      expect(creneauService.minutesToHeure(creneauService.heureToMinutes(heure))).toBe(heure);
    });
  });

  describe('validerParametresReservation()', () => {
    const futureDate = '2099-01-01';

    it('accepte une réservation valide', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '08:00',
        heureFin: '10:00',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(true);
    });

    it('refuse une date passée', () => {
      const res = creneauService.validerParametresReservation({
        date: '2000-01-01',
        heureDeb: '08:00',
        heureFin: '10:00',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
    });

    it('refuse si heure de début >= heure de fin', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '10:00',
        heureFin: '08:00',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
    });

    it('refuse si dépassement de la capacité de la salle', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '08:00',
        heureFin: '10:00',
        nbParticipants: 50,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toMatch(/capacité/i);
    });

    it('refuse si heure de fin dépasse 18:00', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '17:00',
        heureFin: '19:00',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
    });

    it('refuse si heure de fin ne tombe pas sur une heure pleine', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '08:00',
        heureFin: '10:30',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toMatch(/heure pleine/i);
    });

    it('refuse si la durée dépasse la durée maximale autorisée', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '08:00',
        heureFin: '13:00', // 5h > 4h
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toMatch(/durée/i);
    });

    it('accepte une réservation à la durée maximale exacte (4h)', () => {
      const res = creneauService.validerParametresReservation({
        date: futureDate,
        heureDeb: '08:00',
        heureFin: '12:00',
        nbParticipants: 5,
        capaciteSalle: 10,
      });
      expect(res.valid).toBe(true);
    });
  });
});
