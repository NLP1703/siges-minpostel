// tests/unit/creneauServiceDisponibilite.test.js
// Teste la logique de disponibilité et la marge tampon de 30 min,
// en simulant la base de données (aucune connexion MySQL réelle requise).

const mockExecute = jest.fn();
const mockRelease = jest.fn();

jest.mock('../../config/db', () => ({
  getConnection: jest.fn().mockResolvedValue({
    execute: (...args) => mockExecute(...args),
    release: mockRelease,
  }),
}));

const creneauService = require('../../services/creneauService');

// Helper : configure les réservations existantes renvoyées par la "BD".
const mockReservations = (rows) => {
  mockExecute.mockResolvedValue([rows]);
};

describe('CreneauService.verifierDisponibilite() — marge tampon 30 min', () => {
  beforeEach(() => {
    mockExecute.mockReset();
    mockRelease.mockReset();
  });

  it('est disponible quand aucune réservation existante', async () => {
    mockReservations([]);
    const res = await creneauService.verifierDisponibilite(1, '2099-01-01', '10:00', '11:00');
    expect(res.disponible).toBe(true);
  });

  it('refuse un chevauchement direct', async () => {
    mockReservations([{ id: 5, heure_debut: '10:00', heure_fin: '11:00', objet: 'X', utilisateur_id: 2 }]);
    const res = await creneauService.verifierDisponibilite(1, '2099-01-01', '10:30', '11:30');
    expect(res.disponible).toBe(false);
    expect(res.conflit.reservation_id).toBe(5);
  });

  it('refuse un créneau contigu sans respecter la marge de 30 min', async () => {
    // Existante 10:00-11:00 ; nouvelle 09:00-10:00 (0 min d\'écart < 30 min)
    mockReservations([{ id: 5, heure_debut: '10:00', heure_fin: '11:00', objet: 'X', utilisateur_id: 2 }]);
    const res = await creneauService.verifierDisponibilite(1, '2099-01-01', '09:00', '10:00');
    expect(res.disponible).toBe(false);
  });

  it('accepte un créneau respectant exactement la marge de 30 min avant', async () => {
    // Existante 10:00-11:00 ; nouvelle 08:30-09:30 (30 min avant 10:00)
    mockReservations([{ id: 5, heure_debut: '10:00', heure_fin: '11:00', objet: 'X', utilisateur_id: 2 }]);
    const res = await creneauService.verifierDisponibilite(1, '2099-01-01', '08:30', '09:30');
    expect(res.disponible).toBe(true);
  });

  it('ignore la réservation en cours de modification (excludeReservationId)', async () => {
    mockReservations([{ id: 5, heure_debut: '10:00', heure_fin: '11:00', objet: 'X', utilisateur_id: 2 }]);
    const res = await creneauService.verifierDisponibilite(1, '2099-01-01', '10:00', '11:00', 5);
    expect(res.disponible).toBe(true);
  });

  it('libère la connexion DB après usage', async () => {
    mockReservations([]);
    await creneauService.verifierDisponibilite(1, '2099-01-01', '10:00', '11:00');
    expect(mockRelease).toHaveBeenCalled();
  });
});

describe('CreneauService.getCreneauxDisponibles() — statuts libre/occupe/tampon', () => {
  beforeEach(() => {
    mockExecute.mockReset();
    mockRelease.mockReset();
  });

  it('classe correctement occupe et tampon autour d\'une réservation', async () => {
    // Existante 10:00-11:00
    mockReservations([{ heure_debut: '10:00', heure_fin: '11:00' }]);
    const { creneaux } = await creneauService.getCreneauxDisponibles(1, '2099-01-01');

    const at = (h) => creneaux.find((c) => c.heure === h);
    expect(at('08:00').statut).toBe('libre');
    expect(at('10:00').statut).toBe('occupe');
    expect(at('11:00').statut).toBe('tampon'); // 30 min de tampon après la fin
  });

  it('expose un résumé cohérent', async () => {
    mockReservations([{ heure_debut: '10:00', heure_fin: '11:00' }]);
    const { resume } = await creneauService.getCreneauxDisponibles(1, '2099-01-01');
    expect(resume.total).toBe(10);
    expect(resume.occupes).toBe(1);
    expect(resume.tampons).toBeGreaterThanOrEqual(1);
  });
});
