import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function StaticSvg({
  className,
  children,
  ...props
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

/** Pure Server Component equivalent of lucide-react `Leaf`. */
export function StaticLeafIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M11 20a10 10 0 0010-10 25.9 25.9 0 00-1.04-7.281 1 1 0 00-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0011 20" />
      <path d="M2 21a5 5 0 012.911-4.544C7.613 15.212 8.351 15.24 11 13" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Pill`. */
export function StaticPillIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
      <path d="m8.5 8.5 7 7" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `ArrowRight`. */
export function StaticArrowRightIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `ArrowLeft`. */
export function StaticArrowLeftIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `ExternalLink`. */
export function StaticExternalLinkIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `AlertOctagon`. */
export function StaticAlertOctagonIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M12 16h.01" />
      <path d="M12 8v4" />
      <path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `AlertTriangle`. */
export function StaticAlertTriangleIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Info`. */
export function StaticInfoIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `ShieldCheck`. */
export function StaticShieldCheckIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Shield`. */
export function StaticShieldIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Stethoscope`. */
export function StaticStethoscopeIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M11 2v2" />
      <path d="M5 2v2" />
      <path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
      <path d="M8 15a6 6 0 0 0 12 0v-3" />
      <circle cx="20" cy="10" r="2" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Calculator`. */
export function StaticCalculatorIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <line x1="8" x2="16" y1="6" y2="6" />
      <line x1="16" x2="16" y1="14" y2="18" />
      <path d="M16 10h.01" />
      <path d="M12 10h.01" />
      <path d="M8 10h.01" />
      <path d="M12 14h.01" />
      <path d="M8 14h.01" />
      <path d="M12 18h.01" />
      <path d="M8 18h.01" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `FlaskConical`. */
export function StaticFlaskConicalIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2" />
      <path d="M6.453 15h11.094" />
      <path d="M8.5 2h7" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `Beaker`. */
export function StaticBeakerIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <path d="M4.5 3h15" />
      <path d="M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3" />
      <path d="M6 14h12" />
    </StaticSvg>
  );
}

/** Pure Server Component equivalent of lucide-react `HelpCircle`. */
export function StaticHelpCircleIcon(props: IconProps) {
  return (
    <StaticSvg {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5" />
      <path d="M12 17h.01" />
    </StaticSvg>
  );
}
