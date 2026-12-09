type BrandMarkProps = {
  size?: number
  className?: string
}

export function BrandMark({ size = 32, className = '' }: BrandMarkProps) {
  return (
    <img
      src="/nexora-mark-v2.svg"
      alt=""
      aria-hidden="true"
      className={`brand-mark ${className}`.trim()}
      width={size}
      height={size}
    />
  )
}
