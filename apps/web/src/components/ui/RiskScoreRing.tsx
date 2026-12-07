interface RiskScoreRingProps {
  score: number;
  caption?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function RiskScoreRing({ score, caption, size = 'md' }: RiskScoreRingProps) {
  const tone =
    score >= 80
      ? 'text-success'
      : score >= 60
        ? 'text-warning'
        : 'text-light-primary';

  const dims =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
        ? 'w-32 h-32'
        : 'w-20 h-20';

  const valueText =
    size === 'lg'
      ? 'font-headline text-headline-lg text-light-primary tabular-nums'
      : 'font-mono text-mono-md tabular-nums';

  return (
    <div
      className={`${dims} rounded-full bg-light-surface neu-inset flex flex-col items-center justify-center text-center shrink-0`}
    >
      <span className={`${valueText} ${tone}`}>
        {score}
        {size === 'lg' ? '' : '%'}
      </span>
      {caption ? (
        <span className="font-label text-label-sm text-light-on-surface-variant">
          {caption}
        </span>
      ) : null}
    </div>
  );
}

