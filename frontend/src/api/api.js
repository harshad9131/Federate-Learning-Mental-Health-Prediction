/**
 * API client for MindSense — Mental Health Risk Prediction backend.
 * Includes prediction, batch, history, federated training, and model info endpoints.
 */

const BASE = import.meta.env.VITE_API_URL || '/api';

const request = async (path, options = {}) => {
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = new Error(res.statusText);
    err.status = res.status;
    err.body = await res.text();
    try { err.json = JSON.parse(err.body); } catch (_) { }
    throw err;
  }
  return res.json();
};

export const api = {
  health: () => request('/health'),

  // ─── Prediction ───
  predict: (body) => request('/predict', { method: 'POST', body: JSON.stringify(body) }),

  // Batch prediction (FormData with CSV file)
  batchPredict: async (formData) => {
    const url = `${BASE}/predict/batch`;
    const res = await fetch(url, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = new Error(res.statusText);
      err.status = res.status;
      err.body = await res.text();
      throw err;
    }
    return res.json();
  },

  // Prediction history
  getHistory: (limit = 50) => request(`/predict/history?limit=${limit}`),
  clearHistory: () => request('/predict/history', { method: 'DELETE' }),

  // ─── Federated Learning ───
  startTraining: (config) => request('/federated/train', {
    method: 'POST',
    body: JSON.stringify(config),
  }),
  getTrainingStatus: () => request('/federated/status'),

  // ─── Federated Clients ───
  getClients: () => request('/clients'),

  // ─── Model Info ───
  getModelInfo: () => request('/model/info'),
};

export default api;
