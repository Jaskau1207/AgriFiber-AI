const API_BASE = import.meta.env.VITE_API_BASE_URL || (['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'http://127.0.0.1:8000' : window.location.origin);

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.detail === 'string'
      ? body.detail
      : Array.isArray(body.detail)
        ? body.detail.map(item => `${(item.loc || []).slice(1).join('.') || 'Input'}: ${item.msg}`).join('; ')
        : body.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body;
}

export const api = {
  health: () => request('/api/health'),
  metadata: () => request('/api/metadata'),
  residues: (params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/api/residues${query.size ? `?${query}` : ''}`);
  },
  residueDetail: (crop, plantPart) => {
    const query = new URLSearchParams({ crop, plant_part: plantPart });
    return request(`/api/residues/detail?${query}`);
  },
  residuePurposes: (crop, plantPart) => {
    const query = new URLSearchParams({ crop, plant_part: plantPart });
    return request(`/api/residues/purposes?${query}`);
  },
  materialSellers: (params = {}) => {
    const query = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
    return request(`/api/marketplace/material-sellers${query.toString() ? `?${query}` : ''}`);
  },
  predict: (payload) => request('/api/predict', { method: 'POST', body: JSON.stringify(payload) }),
  purposeRecommendations: (purpose, top_n = 5, season = 'Any season') => request('/api/recommendations', { method: 'POST', body: JSON.stringify({ purpose, top_n, season }) }),
  register: (payload) => request('/api/marketplace/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/marketplace/login', { method: 'POST', body: JSON.stringify(payload) }),
  createListing: (payload) => request('/api/marketplace/listings', { method: 'POST', body: JSON.stringify(payload) }),
  marketplaceListings: () => request('/api/marketplace/listings'),
  marketplaceSellers: () => request('/api/marketplace/sellers'),
  placeBid: (payload) => request('/api/marketplace/bids', { method: 'POST', body: JSON.stringify(payload) }),
  compare: (materials) => request('/api/compare', { method: 'POST', body: JSON.stringify({ materials }) }),
  modelEvaluation: () => request('/api/model-evaluation'),
  sources: (params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/api/sources${query.size ? `?${query}` : ''}`);
  },
  recommend: (payload) => request('/api/recommend', { method: 'POST', body: JSON.stringify(payload) }),
};
