interface NexoLogoProps {
  size?: number;
  className?: string;
}

/**
 * Isotipo oficial de Nexo: dos círculos entrelazados en terracota (#B54429) y
 * verde salvia (#387565) con intersección luminosa en marfil cálido, pensado
 * para mantener alto contraste en cabecera, login, favicon y modo oscuro.
 */
export function NexoLogo({ size = 28, className = '' }: NexoLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Nexo"
      className={`shrink-0 ${className}`}
    >
      <circle cx="24" cy="32" r="16" className="fill-terracotta dark:fill-terracotta-light" />
      <circle cx="40" cy="32" r="16" className="fill-sage dark:fill-sage-light" />
      <path
        d="M32 18.1a16 16 0 0 1 0 27.8 16 16 0 0 1 0-27.8Z"
        className="fill-white dark:fill-night-surface"
      />
    </svg>
  );
}
