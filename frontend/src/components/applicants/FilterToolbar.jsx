import React from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';

export default function FilterToolbar({
  searchInput,
  city,
  emailStatus,
  cities = [],
  citiesLoading = false,
  isRefreshing = false,
  exporting = false,
  totalFiltered = 0,
  hasActiveFilters = false,
  onSearchChange,
  onCityChange,
  onEmailStatusChange,
  onClearFilters,
  onExportCsv,
}) {
  return (
    <div className="toolbar">
      <div className="toolbar-filters">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            className="text-input"
            placeholder="Search by applicant name or job role…"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search applicants by name or job role"
          />
        </div>

        <select
          className="select-input"
          value={city}
          onChange={(e) => onCityChange(e.target.value)}
          disabled={citiesLoading}
          aria-label="Filter by city"
        >
          <option value="all">{citiesLoading ? 'Loading cities…' : 'All Cities'}</option>
          {cities.map((cityName) => (
            <option key={cityName} value={cityName}>
              {cityName}
            </option>
          ))}
        </select>

        <select
          className="select-input"
          value={emailStatus}
          onChange={(e) => onEmailStatusChange(e.target.value)}
          aria-label="Filter by email validity"
        >
          <option value="all">All Emails</option>
          <option value="valid">Valid Emails Only</option>
          <option value="invalid">Invalid Emails Only</option>
        </select>

        {hasActiveFilters ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClearFilters}
          >
            <RotateCcw size={14} />
            Clear
          </button>
        ) : null}
      </div>

      <div className="toolbar-actions">
        {isRefreshing ? (
          <span className="fetching-chip">
            <LoadingSpinner size={12} label="Updating…" />
          </span>
        ) : null}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onExportCsv}
          disabled={exporting || (totalFiltered === 0 && emailStatus !== 'invalid')}
          title={
            totalFiltered === 0 && emailStatus !== 'invalid'
              ? 'No matching valid candidates to export'
              : 'Export only candidates with valid email addresses (respecting search & city filters)'
          }
        >
          {exporting ? (
            <LoadingSpinner size={14} label="Exporting…" />
          ) : (
            <>
              <Download size={14} />
              Export Valid CSV
            </>
          )}
        </button>
      </div>
    </div>
  );
}
