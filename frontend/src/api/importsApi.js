import apiClient from './client';

export async function fetchImportHistory(params = {}) {
  const response = await apiClient.get('/imports', { params });
  return response.data;
}
