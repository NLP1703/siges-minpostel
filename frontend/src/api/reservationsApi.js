import api from './axiosConfig';

export const reservationsApi = {
  getAll: (filters = {}) => api.get('/reservations', { params: filters }),
  create: (data) => api.post('/reservations', data),
  createRecurrentes: (data) => api.post('/reservations/recurrentes', data),
  update: (id, data) => api.put(`/reservations/${id}`, data),
  valider: (id) => api.put(`/reservations/${id}/valider`),
  refuser: (id, motif_refus) => api.put(`/reservations/${id}/refuser`, { motif_refus }),
  annuler: (id, motif_annulation) => api.put(`/reservations/${id}/annuler`, { motif_annulation }),
  delete: (id) => api.delete(`/reservations/${id}`),
  exportFichier: (format, filters = {}) =>
    api.get(`/reservations/export/${format}`, { params: filters, responseType: 'blob' })
};

