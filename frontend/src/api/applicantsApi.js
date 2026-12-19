import apiClient, { normalizeApiError } from './client';

export async function checkApiHealth() {
  const response = await apiClient.get('/health');
  return response.data;
}

export async function fetchApplicants(params, signal) {
  const response = await apiClient.get('/applicants', { params, signal });
  return response.data;
}

export async function fetchRemovedDuplicates(params, signal) {
  const response = await apiClient.get('/applicants/duplicates', { params, signal });
  return response.data;
}

export async function fetchInvalidEmailRecords(params, signal) {
  const response = await apiClient.get('/applicants/invalid-emails', { params, signal });
  return response.data;
}

export async function fetchDashboardStats() {
  const response = await apiClient.get('/applicants/stats');
  return response.data;
}

export async function fetchCities() {
  const response = await apiClient.get('/applicants/cities');
  return response.data;
}

/**
 * Uploads a CSV file with live upload progress callbacks.
 * `onProgress` receives { phase: 'uploading' | 'processing', percent: number }.
 */
export async function uploadApplicantsCsv(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/applicants/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (!onProgress) return;
      const total = progressEvent.total || file.size || 1;
      const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / total));
      onProgress({
        phase: percent >= 100 ? 'processing' : 'uploading',
        percent,
      });
    },
  });

  return response.data;
}

/**
 * Exports filtered valid candidates as a CSV Blob.
 * Safely decodes JSON error bodies even when Axios returns error responses as a Blob.
 */
export async function exportApplicantsCsv(params) {
  const baseURL = apiClient.defaults.baseURL;
  let response;

  try {
    response = await apiClient.get('/applicants/export', {
      params,
      responseType: 'blob',
      transformResponse: [(data) => data],
    });
  } catch (err) {
    if (err?.details instanceof Blob) {
      const text = await err.details.text();
      try {
        const parsed = JSON.parse(text);
        throw {
          status: err.status,
          code: parsed?.error?.code || 'EXPORT_ERROR',
          message: parsed?.error?.message || 'Failed to export CSV.',
          details: parsed?.error?.details || null,
        };
      } catch (parseErr) {
        if (parseErr?.code) throw parseErr;
      }
    }
    throw err;
  }

  const contentType = String(response.headers['content-type'] || '');
  if (contentType.includes('application/json')) {
    const text = await response.data.text();
    try {
      const parsed = JSON.parse(text);
      throw {
        status: response.status,
        code: parsed?.error?.code || 'EXPORT_ERROR',
        message: parsed?.error?.message || 'Failed to export CSV.',
        details: parsed?.error?.details || null,
      };
    } catch (parseErr) {
      if (parseErr?.code) throw parseErr;
      throw normalizeApiError(new Error(`Export failed (${baseURL}).`));
    }
  }

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match
    ? match[1]
    : `valid_applicants_export_${new Date().toISOString().slice(0, 10)}.csv`;
  const rowCount = Number(response.headers['x-export-row-count'] ?? 0);

  return { blob: response.data, filename, rowCount };
}

export async function deleteApplicant(id) {
  const response = await apiClient.delete(`/applicants/${id}`);
  return response.data;
}
