import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Trash2, UploadCloud } from 'lucide-react';
import { uploadApplicantsCsv } from '../../api/applicantsApi';
import { downloadCsvTemplate } from '../../utils/downloadBlob';
import { formatFileSize } from '../../utils/formatters';
import LoadingSpinner from '../common/LoadingSpinner';
import UploadProgressBanner from './UploadProgressBanner';
import ImportErrorAlert from './ImportErrorAlert';
import ImportSummaryCard from './ImportSummaryCard';

export default function CsvUploadCard({ onImportSuccess, compact = false }) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadState, setUploadState] = useState({ phase: 'uploading', percent: 0 });
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  const validateAndSelectFile = (file) => {
    setError(null);
    setSummary(null);

    if (!file) return;

    const isCsv = file.name.toLowerCase().endsWith('.csv');
    if (!isCsv) {
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setError({
        code: 'INVALID_FILE_TYPE',
        message: 'Only .csv files are supported. Please select a valid CSV file.',
      });
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setError({
        code: 'EMPTY_FILE',
        message: 'The selected CSV file is empty (0 bytes).',
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    const droppedFile = event.dataTransfer.files?.[0];
    validateAndSelectFile(droppedFile);
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) return;

    setUploading(true);
    setError(null);
    setSummary(null);
    setUploadState({ phase: 'uploading', percent: 0 });

    try {
      const response = await uploadApplicantsCsv(selectedFile, (progress) => {
        setUploadState(progress);
      });

      setSummary(response.data);
      setSelectedFile(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
      if (onImportSuccess) {
        onImportSuccess(response.data);
      }
    } catch (err) {
      setError(err);
    } finally {
      setUploading(false);
      setUploadState({ phase: 'uploading', percent: 0 });
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <UploadCloud size={18} color="var(--primary)" />
            Import Applicants CSV
          </h2>
          <p className="card-subtitle">
            Required columns: <strong>full_name</strong>, <strong>email</strong>,{' '}
            <strong>job_role</strong>, <strong>city</strong> (case-insensitive, aliases supported)
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={downloadCsvTemplate}
          title="Downloads a header-only CSV template (no fake data)"
        >
          <Download size={14} />
          Header Template
        </button>
      </div>

      <div className="card-body">
        <div
          className={`dropzone ${dragActive ? 'drag-active' : ''} ${uploading ? 'disabled' : ''}`}
          role="button"
          tabIndex={uploading ? -1 : 0}
          aria-label="Upload CSV file"
          onClick={() => {
            if (!uploading) inputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if (!uploading && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!uploading) setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          style={compact ? { padding: '20px 16px' } : undefined}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
            disabled={uploading}
          />
          <div className="dropzone-icon">
            <FileSpreadsheet size={23} />
          </div>
          <p className="dropzone-title">
            {dragActive
              ? 'Drop your CSV file here'
              : 'Click to browse or drag & drop a CSV file'}
          </p>
          <p className="dropzone-subtitle">
            UTF-8 .csv up to 10 MB • Duplicate emails are automatically removed & counted
          </p>
        </div>

        {selectedFile ? (
          <div className="selected-file-bar">
            <div className="selected-file-info">
              <FileSpreadsheet size={18} color="var(--primary)" />
              <div>
                <div className="selected-file-name">{selectedFile.name}</div>
                <div className="selected-file-size">{formatFileSize(selectedFile.size)}</div>
              </div>
            </div>
            <div className="selected-file-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearSelection}
                disabled={uploading}
              >
                <Trash2 size={14} />
                Remove
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <LoadingSpinner size={14} label="Importing…" />
                ) : (
                  <>
                    <UploadCloud size={15} />
                    Upload & Process
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}

        {uploading ? (
          <UploadProgressBanner
            phase={uploadState.phase}
            percent={uploadState.percent}
            fileName={selectedFile?.name}
          />
        ) : null}

        <ImportErrorAlert error={error} onDismiss={() => setError(null)} />
        <ImportSummaryCard summary={summary} onDismiss={() => setSummary(null)} />
      </div>
    </section>
  );
}
