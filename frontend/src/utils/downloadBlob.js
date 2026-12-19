export function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Generates a header-only CSV template so no fake applicant data
 * is ever shipped inside the application.
 */
export function downloadCsvTemplate() {
  const headers = [
    'full_name',
    'email',
    'phone',
    'job_role',
    'city',
    'experience_years',
    'skills',
    'status',
  ];
  const blob = new Blob([`${headers.join(',')}\r\n`], {
    type: 'text/csv;charset=utf-8;',
  });
  downloadBlob(blob, 'applicants_template_headers_only.csv');
}
