type IconProps = {
  name: string
  filled?: boolean
  className?: string
  size?: number
}

export function Icon({ name, filled = false, className = '', size = 16 }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 20`,
      }}
      aria-hidden
    >
      {name}
    </span>
  )
}
