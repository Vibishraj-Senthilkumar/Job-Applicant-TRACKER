import React from 'react';

export default function TableSkeleton({ rows = 6, columns = 7 }) {
  const rowIndexes = Array.from({ length: rows }, (_, i) => i);
  const colIndexes = Array.from({ length: columns }, (_, i) => i);

  return (
    <>
      {rowIndexes.map((rowIdx) => (
        <tr key={`skeleton-row-${rowIdx}`} aria-hidden="true">
          {colIndexes.map((colIdx) => (
            <td key={`skeleton-col-${rowIdx}-${colIdx}`}>
              <div
                className="skeleton-box"
                style={{
                  height: colIdx === 0 ? '16px' : '14px',
                  width: colIdx === 0 ? '78%' : colIdx === 1 ? '88%' : '62%',
                }}
              />
              {colIdx === 0 ? (
                <div
                  className="skeleton-box"
                  style={{ height: '10px', width: '48%', marginTop: '6px' }}
                />
              ) : null}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
