import React from 'react';

export default function StatusBadge({ status, type = 'success' }) {
  const styles = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
    danger: 'bg-red-50 text-red-700 border-red-200/80',
    info: 'bg-blue-50 text-blue-700 border-blue-200/80',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const badgeStyle = styles[type] || styles.info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          type === 'success'
            ? 'bg-emerald-500'
            : type === 'warning'
            ? 'bg-amber-500'
            : type === 'danger'
            ? 'bg-red-500'
            : 'bg-blue-500'
        }`}
      />
      {status}
    </span>
  );
}
