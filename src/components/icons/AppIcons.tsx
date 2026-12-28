import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Ícono SVG propio del plano s (ejes, polo triángulo rojo y cero círculo naranja — SRS Sec. 2.2) */
export function AcademicModeIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 12h18" />
      <path d="M14 3v18" />
      <polygon points="8,7.5 10.5,11.5 5.5,11.5" fill="var(--ctrl-pole)" stroke="var(--ctrl-pole)" strokeWidth={1} />
      <circle cx="10" cy="15.5" r="2.1" stroke="var(--ctrl-zero)" strokeWidth={1.8} fill="none" />
      <path d="M12.7 10.7l2.6 2.6M15.3 10.7l-2.6 2.6" stroke="var(--ctrl-input-pole)" strokeWidth={1.6} />
    </svg>
  );
}

/** Ícono SVG propio de respuesta temporal amortiguada + consigna (Modo Simulación) */
export function SimulationModeIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 20h18" />
      <path d="M4 4v16" />
      <path d="M4 10h16" stroke="var(--ctrl-input-pole)" strokeDasharray="2.5 2.5" strokeWidth={1.4} />
      <path
        d="M4 20 C 6.5 20, 7.5 6.5, 10 6.5 C 12 6.5, 12.8 12.2, 15 11.4 C 16.8 10.7, 17.8 9.8, 20 10"
        stroke="var(--ctrl-temporal)"
        strokeWidth={2}
      />
    </svg>
  );
}

export function BrandControlIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M7 14c1.5-5 3.5-5 5-1.5s3.5 1.5 5-2.5" stroke="var(--ctrl-gain)" strokeWidth={2} />
      <circle cx="17" cy="10" r="1.4" fill="var(--ctrl-pole)" stroke="none" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function SidebarToggleIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </svg>
  );
}

export function LayersViewIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}
