import React from 'react';

const ranges = [['1', '1m'], ['D', '1D'], ['W', '1W'], ['M', '1M'], ['Y', '1Y']];

export default function TimeLine({ range, onChange }) {
  return (
    <div className="history-ranges" role="group" aria-label="Chart range">
      {ranges.map(([value, label]) => (
        <button key={value} type="button" aria-pressed={range === value} onClick={() => onChange(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}
