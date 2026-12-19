export default function ProgressBar({ value = 0, color = '#1D63F0', height = 8, label }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
      style={{
        width: '100%',
        height: `${height}px`,
        borderRadius: '9999px',
        backgroundColor: 'var(--bg-muted)',
        overflow: 'hidden',
      }}
    >
      <div
        className="progress-bar__fill"
        style={{
          width: `${safeValue}%`,
          height: '100%',
          borderRadius: '9999px',
          backgroundColor: color,
          transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}
