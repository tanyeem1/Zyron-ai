interface ZyronLogoProps {
  size?: number;
  className?: string;
}

export function ZyronLogo({ size = 24, className = "" }: ZyronLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Clean deep-navy architectural badge */}
      <rect x="2" y="2" width="32" height="32" rx="7" fill="#0F2942" />

      {/* Precision Z monogram */}
      <path
        d="M11 12H25L12.5 24H25"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Muted teal clinical accent mark */}
      <rect x="23" y="9" width="4" height="4" rx="1" fill="#14B8A6" />
    </svg>
  );
}
