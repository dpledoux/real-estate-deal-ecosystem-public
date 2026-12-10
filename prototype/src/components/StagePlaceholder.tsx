interface StagePlaceholderProps {
  name: string;
}

export function StagePlaceholder({ name }: StagePlaceholderProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 'var(--spacing-md)',
        color: 'var(--color-text-dim)',
      }}
    >
      <div
        style={{
          fontSize: '48px',
          lineHeight: 1,
        }}
      >
        —
      </div>
      <div
        style={{
          fontSize: '20px',
          fontWeight: '600',
          color: 'var(--color-text-muted)',
        }}
      >
        {name}
      </div>
      <div style={{ fontSize: '14px' }}>
        This stage will be built in P10.1+
      </div>
    </div>
  );
}
