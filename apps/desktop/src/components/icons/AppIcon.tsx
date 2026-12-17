import type { SVGProps } from "react";
import { APP_ICONS, APP_ICON_SIZES, type AppIconName, type AppIconSize } from "./registry";

interface Props extends Omit<SVGProps<SVGSVGElement>, "name" | "width" | "height" | "strokeWidth"> {
  name: AppIconName;
  size?: AppIconSize | number;
  strokeWidth?: number;
  label?: string;
}

export function AppIcon({
  name,
  size = "md",
  strokeWidth = 1.8,
  label,
  className,
  ...props
}: Props) {
  const Icon = APP_ICONS[name];
  const pixelSize = typeof size === "number" ? size : APP_ICON_SIZES[size];
  const ariaHidden = label ? undefined : true;
  return (
    <Icon
      width={pixelSize}
      height={pixelSize}
      strokeWidth={strokeWidth}
      className={className ? `app-icon ${className}` : "app-icon"}
      aria-hidden={ariaHidden}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
      {...props}
    />
  );
}
