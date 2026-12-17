import type { SVGProps } from "react";

interface Props extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
  title?: string;
  monochrome?: boolean;
}

export function BrandMark({ size = 28, title, monochrome = false, className, ...props }: Props) {
  const gradientId = monochrome ? "zetaMarkMono" : "zetaMarkGradient";
  const foreground = monochrome ? "currentColor" : `url(#${gradientId})`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {!monochrome ? (
        <defs>
          <linearGradient
            id={gradientId}
            x1="12"
            y1="10"
            x2="52"
            y2="54"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
      ) : null}
      <rect x="6" y="6" width="52" height="52" rx="16" fill="#0F172A" />
      <rect
        x="6.75"
        y="6.75"
        width="50.5"
        height="50.5"
        rx="15.25"
        fill="none"
        stroke={foreground}
        strokeWidth="1.5"
      />
      <path
        d="M20 20H44L20 44H44"
        fill="none"
        stroke={foreground}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="2.8" fill={monochrome ? "currentColor" : "#38BDF8"} />
      <circle cx="44" cy="20" r="2.8" fill={monochrome ? "currentColor" : "#818CF8"} />
      <circle cx="20" cy="44" r="2.8" fill={monochrome ? "currentColor" : "#818CF8"} />
      <circle cx="44" cy="44" r="3.4" fill={monochrome ? "currentColor" : "#22D3EE"} />
    </svg>
  );
}
