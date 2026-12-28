/* eslint-disable @next/next/no-img-element -- kleine statische Logos, kein Bildoptimierer nötig */

/** Das Lebenplus-Zeichen „L+“ in Gold auf Schwarz, wie auf lebenplus-community.ch. */
export function BrandMark({ size = 36, round = false, className = "" }: { size?: number; round?: boolean; className?: string }) {
  return (
    <img
      src="/brand/mark.svg"
      alt=""
      width={size}
      height={size}
      className={`shrink-0 shadow-[var(--shadow-sm)] ${round ? "rounded-full" : "rounded-xl"} ${className}`}
    />
  );
}

/** Der goldene Schriftzug „LEBENPLUS“ der Website. */
export function Wordmark({ height = 16, className = "" }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/wordmark.png"
      alt="Lebenplus"
      height={height}
      width={Math.round((height * 584) / 75)}
      className={`lp-wordmark block w-auto ${className}`}
      style={{ height }}
    />
  );
}
