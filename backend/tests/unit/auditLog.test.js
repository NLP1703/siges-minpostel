// tests/unit/auditLog.test.js
// Teste le modèle AuditLog et le service d'audit (non bloquant),
// en simulant la base de données.

const mockExecute = jest.fn();
const mockRelease = jest.fn();

jest.mock('../../config/db', () => ({
  getConnection: jest.fn().mockResolvedValue({
    execute: (...args) => mockExecute(...args),
    release: mockRelease,
  }),
}));

const AuditLogModel = require('../../models/AuditLog');
const auditService = require('../../services/auditService');

describe('AuditLogModel.creer()', () => {
  beforeEach(() => {
    mockExecute.mockReset();
    mockRelease.mockReset();
  });

  it('insère une entrée et retourne son id', async () => {
    mockExecute.mockResolvedValue([{ insertId: 42 }]);

    const id = await AuditLogModel.creer({
      utilisateurId: 7,
      action: 'validation',
      entite: 'reservation',
      entiteId: 3,
      details: { motif: 'ok' },
    });

    expect(id).toBe(42);
    expect(mockExecute).toHaveBeenCalledTimes(1);
    const [, params] = mockExecute.mock.calls[0];
    expect(params[0]).toBe(7);
    expect(params[1]).toBe('validation');
    expect(params[2]).toBe('reservation');
    expect(params[3]).toBe(3);
    expect(params[4]).toBe(JSON.stringify({ motif: 'ok' })); // details sérialisés en JSON
  });

  it('applique les valeurs par défaut (auteur/entité/détails null)', async () => {
    mockExecute.mockResolvedValue([{ insertId: 1 }]);

    await AuditLogModel.creer({ action: 'suppression', entite: 'reservation' });

    const [, params] = mockExecute.mock.calls[0];
    expect(params[0]).toBeNull();    // utilisateurId
    expect(params[3]).toBeNull();    // entiteId
    expect(params[4]).toBeNull();    // details
  });

  it('libère la connexion DB après usage', async () => {
    mockExecute.mockResolvedValue([{ insertId: 1 }]);
    await AuditLogModel.creer({ action: 'creation', entite: 'reservation' });
    expect(mockRelease).toHaveBeenCalled();
  });
});

describe('auditService.enregistrer() — non bloquant', () => {
  beforeEach(() => {
    mockExecute.mockReset();
    mockRelease.mockReset();
  });

  it('ne propage pas les erreurs de la base', async () => {
    mockExecute.mockRejectedValue(new Error('DB down'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      auditService.enregistrer({ action: 'validation', entite: 'reservation', entiteId: 1 })
    ).resolves.toBeUndefined();

    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
