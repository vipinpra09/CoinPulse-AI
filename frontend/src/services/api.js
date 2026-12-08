import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
});

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}

export async function fetchMarketOverview() {
  const { data } = await apiClient.get('/market/overview');
  return data;
}

export async function fetchMarketListings(params = {}) {
  const { data } = await apiClient.get('/market/listings', { params });
  return data;
}

export async function fetchMarketSentiment() {
  const { data } = await apiClient.get('/market/sentiment');
  return data;
}

export async function fetchAssetDetail(symbol) {
  const { data } = await apiClient.get(`/crypto/${encodeURIComponent(symbol)}`);
  return data;
}

export async function fetchAssetQuotes(symbol) {
  const { data } = await apiClient.get(`/crypto/${encodeURIComponent(symbol)}/quotes`);
  return data;
}

export async function fetchAnomalies(params = {}) {
  const { data } = await apiClient.get('/anomalies', { params });
  return data;
}

export async function runAnomalyAnalysis(payload = {}) {
  const { data } = await apiClient.post('/anomalies/analyze', payload);
  return data;
}

export async function askPulseAI(payload) {
  const { data } = await apiClient.post('/ai/research', payload);
  return data;
}

export async function fetchCmcLogs() {
  const { data } = await apiClient.get('/cmc/logs');
  return data;
}
