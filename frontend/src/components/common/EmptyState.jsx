import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <div className="empty-state-icon">
          <Icon size={24} />
        </div>
      ) : null}
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-text">{description}</p>
      {action ? <div style={{ marginTop: '8px' }}>{action}</div> : null}
    </div>
  );
}
