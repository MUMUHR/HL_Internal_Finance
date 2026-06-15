'use client';

/**
 * HLLoader — Custom cross/plus animated loader
 * Based on CSS l16 animation pattern.
 * Supports color variants: 'blue' | 'white' | 'green' | 'amber' | 'purple' | 'slate'
 * Supports size variants: 'xs' | 'sm' | 'md' | 'lg'
 */

type LoaderColor = 'blue' | 'white' | 'green' | 'amber' | 'purple' | 'slate';
type LoaderSize  = 'xs' | 'sm' | 'md' | 'lg';

interface HLLoaderProps {
  color?: LoaderColor;
  size?:  LoaderSize;
  className?: string;
}

const COLOR_MAP: Record<LoaderColor, string> = {
  blue:   '#2563eb',
  white:  '#ffffff',
  green:  '#16a34a',
  amber:  '#b45309',
  purple: '#7c3aed',
  slate:  '#64748b',
};

const SIZE_MAP: Record<LoaderSize, number> = {
  xs: 14,
  sm: 18,
  md: 28,
  lg: 40,
};

export default function HLLoader({ color = 'blue', size = 'md', className = '' }: HLLoaderProps) {
  const px    = SIZE_MAP[size];
  const c     = COLOR_MAP[color];
  const half  = px * 0.25;   // bar thickness = 25% of total
  const corner = px * 0.3875; // corner square size

  const uid = `hl-loader-${color}-${size}`;

  return (
    <>
      <style>{`
        @keyframes hl-l16 {
          33%  { inset: -${half}px; transform: rotate(0deg); }
          66%  { inset: -${half}px; transform: rotate(90deg); }
          100% { inset: 0px;        transform: rotate(90deg); }
        }
        .${uid}-before {
          animation: hl-l16 1.5s infinite cubic-bezier(0.3,1,0,1);
        }
      `}</style>

      <div
        className={className}
        style={{
          width:    px,
          height:   px,
          position: 'relative',
          display:  'inline-block',
          flexShrink: 0,
          background: `
            no-repeat linear-gradient(${c} 0 0) center / 100% ${half}px,
            no-repeat linear-gradient(${c} 0 0) center / ${half}px 100%
          `,
        }}
      >
        <div
          className={`${uid}-before`}
          style={{
            content:  '""',
            position: 'absolute',
            inset:    0,
            background: `
              no-repeat linear-gradient(${c} 0 0) 0   0,
              no-repeat linear-gradient(${c} 0 0) 100% 0,
              no-repeat linear-gradient(${c} 0 0) 0   100%,
              no-repeat linear-gradient(${c} 0 0) 100% 100%
            `,
            backgroundSize: `${corner}px ${corner}px`,
          }}
        />
      </div>
    </>
  );
}
