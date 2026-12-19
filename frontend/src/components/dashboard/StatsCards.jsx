import React from 'react';
import { AlertCircle, CopyCheck, MapPin, Users } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

export default function StatsCards({
  stats,
  loading,
  onFilterDuplicates,
  onFilterInvalidEmails,
  onViewApplicants,
}) {
  const cards = [
    {
      id: 'total',
      label: 'Total Applicants',
      value: stats.totalApplicants,
      meta: `${formatNumber(stats.validEmails)} with valid email`,
      icon: Users,
      color: 'indigo',
      onClick: onViewApplicants,
    },
    {
      id: 'cities',
      label: 'Unique Cities',
      value: stats.totalCities,
      meta: `${formatNumber(stats.totalImports)} CSV import(s) logged`,
      icon: MapPin,
      color: 'sky',
      onClick: null,
    },
    {
      id: 'duplicates',
      label: 'Duplicates Removed',
      value: stats.totalDuplicatesRemoved,
      meta:
        stats.totalDuplicatesRemoved > 0
          ? 'Click to see who was removed'
          : `${formatNumber(stats.totalDuplicatesInFile)} in-file · ${formatNumber(stats.totalDuplicatesInDb)} in DB`,
      icon: CopyCheck,
      color: 'amber',
      onClick: onFilterDuplicates,
    },
    {
      id: 'invalid',
      label: 'Invalid Emails',
      value: stats.invalidEmails,
      meta:
        stats.invalidEmails > 0
          ? 'Click to view users & wrong entries'
          : 'All emails valid',
      icon: AlertCircle,
      color: 'rose',
      onClick: onFilterInvalidEmails,
    },
  ];

  return (
    <section className="stats-grid" aria-label="Applicant statistics">
      {cards.map((card) => {
        const Icon = card.icon;
        const isClickable = Boolean(card.onClick);
        const Wrapper = isClickable ? 'button' : 'div';

        return (
          <Wrapper
            key={card.id}
            type={isClickable ? 'button' : undefined}
            className={`stat-card ${isClickable ? 'clickable' : ''}`}
            onClick={card.onClick || undefined}
          >
            <div className="stat-card-top">
              <span className="stat-label">{card.label}</span>
              <span className={`stat-icon ${card.color}`}>
                <Icon size={18} />
              </span>
            </div>

            {loading ? (
              <>
                <div className="skeleton-box" style={{ height: '30px', width: '48%' }} />
                <div className="skeleton-box" style={{ height: '13px', width: '74%' }} />
              </>
            ) : (
              <>
                <div className="stat-value">{formatNumber(card.value)}</div>
                <div className="stat-meta">{card.meta}</div>
              </>
            )}
          </Wrapper>
        );
      })}
    </section>
  );
}
