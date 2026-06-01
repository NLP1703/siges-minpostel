// tests/unit/errorHandler.test.js
const { ApiError, handleError } = require('../../utils/errorHandler');

// Mock minimal d'un objet réponse Express.
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('errorHandler', () => {
  describe('ApiError', () => {
    it('crée une erreur avec statusCode et message', () => {
      const err = new ApiError('Introuvable', 404);
      expect(err).toBeInstanceOf(Error);
      expect(err.statusCode).toBe(404);
      expect(err.message).toBe('Introuvable');
    });
  });

  describe('handleError', () => {
    it('renvoie le statut et le message d\'une ApiError', () => {
      const res = mockRes();
      handleError(res, new ApiError('Email déjà utilisé', 409));
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: 'Email déjà utilisé' })
      );
    });

    it('transforme une erreur SQL ER_DUP_ENTRY en 409', () => {
      const res = mockRes();
      handleError(res, { code: 'ER_DUP_ENTRY', message: 'Duplicate entry' });
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'DUPLICATE_ENTRY' })
      );
    });

    it('renvoie 500 pour une erreur inattendue', () => {
      const res = mockRes();
      handleError(res, new Error('Boom'));
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: 'Erreur serveur interne' })
      );
    });
  });
});
