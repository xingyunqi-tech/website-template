/** 品牌标志「四箱成星」：四只箱子围出一颗四角星，右上那只被吊起 */
export function LogoMark({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      className={className}
      fill="none"
      height={size}
      viewBox="0 0 66 66"
      width={size}
    >
      <path
        d="M8 6H30V19A13 13 0 0 1 17 32H4V10A4 4 0 0 1 8 6Z"
        fill="#FF7A1A"
      />
      <path
        d="M4 34H17A13 13 0 0 1 30 47V60H8A4 4 0 0 1 4 56Z"
        fill="#FF7A1A"
      />
      <path
        d="M45 34H58V56A4 4 0 0 1 54 60H32V47A13 13 0 0 1 45 34Z"
        fill="#FF7A1A"
      />
      <path
        d="M32 6H54A4 4 0 0 1 58 10V32H45A13 13 0 0 1 32 19Z"
        data-lift
        fill="#FFB273"
        transform="translate(4 -4)"
      />
    </svg>
  );
}
