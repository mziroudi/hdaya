'use client'

import React, { useState } from 'react'
import { motion, type HTMLMotionProps } from 'motion/react'
import { cn } from '@/lib/utils'
import { GlassFilterDef } from './glass-filter'

type BlurIntensity = 'sm' | 'md' | 'lg' | 'xl'
type ShadowIntensity = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'
type GlowIntensity = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface LiquidGlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: React.ReactNode
  className?: string
  draggable?: boolean
  expandable?: boolean
  width?: string
  height?: string
  expandedWidth?: string
  expandedHeight?: string
  blurIntensity?: BlurIntensity
  shadowIntensity?: ShadowIntensity
  borderRadius?: string
  glowIntensity?: GlowIntensity
  /** Render the shared SVG filter (default false — set true on the root card only). */
  withFilterDef?: boolean
}

const blurClasses: Record<BlurIntensity, string> = {
  sm: 'backdrop-blur-sm',
  md: 'backdrop-blur-md',
  lg: 'backdrop-blur-lg',
  xl: 'backdrop-blur-xl',
}

const shadowStyles: Record<ShadowIntensity, string> = {
  none: 'inset 0 0 0 0 rgba(255, 255, 255, 0)',
  xs: 'inset 1px 1px 1px 0 rgba(255, 255, 255, 0.3), inset -1px -1px 1px 0 rgba(255, 255, 255, 0.3)',
  sm: 'inset 2px 2px 2px 0 rgba(255, 255, 255, 0.35), inset -2px -2px 2px 0 rgba(255, 255, 255, 0.35)',
  md: 'inset 3px 3px 3px 0 rgba(255, 255, 255, 0.45), inset -3px -3px 3px 0 rgba(255, 255, 255, 0.45)',
  lg: 'inset 4px 4px 4px 0 rgba(255, 255, 255, 0.5), inset -4px -4px 4px 0 rgba(255, 255, 255, 0.5)',
  xl: 'inset 6px 6px 6px 0 rgba(255, 255, 255, 0.55), inset -6px -6px 6px 0 rgba(255, 255, 255, 0.55)',
}

const glowStyles: Record<GlowIntensity, string> = {
  none: '0 4px 4px rgba(0, 0, 0, 0.05), 0 0 12px rgba(0, 0, 0, 0.05)',
  xs: '0 4px 4px rgba(0, 0, 0, 0.15), 0 0 12px rgba(0, 0, 0, 0.08), 0 0 16px rgba(56, 189, 248, 0.04)',
  sm: '0 4px 4px rgba(0, 0, 0, 0.15), 0 0 12px rgba(0, 0, 0, 0.08), 0 0 24px rgba(56, 189, 248, 0.08)',
  md: '0 4px 4px rgba(0, 0, 0, 0.15), 0 0 12px rgba(0, 0, 0, 0.08), 0 0 32px rgba(56, 189, 248, 0.12)',
  lg: '0 4px 4px rgba(0, 0, 0, 0.15), 0 0 12px rgba(0, 0, 0, 0.08), 0 0 40px rgba(56, 189, 248, 0.16)',
  xl: '0 4px 4px rgba(0, 0, 0, 0.15), 0 0 12px rgba(0, 0, 0, 0.08), 0 0 48px rgba(56, 189, 248, 0.2)',
}

export function LiquidGlassCard({
  children,
  className,
  draggable = false,
  expandable = false,
  width,
  height,
  expandedWidth,
  expandedHeight,
  blurIntensity = 'xl',
  borderRadius = '20px',
  glowIntensity = 'sm',
  shadowIntensity = 'md',
  withFilterDef = false,
  style,
  ...props
}: LiquidGlassCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const handleToggleExpansion = (e: React.MouseEvent) => {
    if (!expandable) return
    if ((e.target as HTMLElement).closest('a, button, input, select, textarea')) return
    setIsExpanded((v) => !v)
  }

  const containerVariants = expandable
    ? {
        collapsed: {
          width: width || 'auto',
          height: height || 'auto',
          transition: { duration: 0.4, ease: [0.5, 1.5, 0.5, 1] as const },
        },
        expanded: {
          width: expandedWidth || 'auto',
          height: expandedHeight || 'auto',
          transition: { duration: 0.4, ease: [0.5, 1.5, 0.5, 1] as const },
        },
      }
    : undefined

  return (
    <>
      {withFilterDef && <GlassFilterDef />}
      <motion.div
        className={cn(
          'relative overflow-hidden',
          draggable && 'cursor-grab active:cursor-grabbing',
          expandable && 'cursor-pointer',
          className,
        )}
        style={{
          borderRadius,
          ...(width && !expandable ? { width } : {}),
          ...(height && !expandable ? { height } : {}),
          ...style,
        }}
        variants={containerVariants}
        animate={expandable ? (isExpanded ? 'expanded' : 'collapsed') : undefined}
        onClick={expandable ? handleToggleExpansion : undefined}
        drag={draggable || undefined}
        dragConstraints={draggable ? { left: 0, right: 0, top: 0, bottom: 0 } : undefined}
        dragElastic={draggable ? 0.3 : undefined}
        dragTransition={
          draggable ? { bounceStiffness: 300, bounceDamping: 10, power: 0.3 } : undefined
        }
        whileDrag={draggable ? { scale: 1.02 } : undefined}
        whileHover={expandable || draggable ? { scale: 1.005 } : undefined}
        whileTap={expandable || draggable ? { scale: 0.995 } : undefined}
        {...props}
      >
        <motion.div
          className={cn('absolute inset-0 z-0', blurClasses[blurIntensity])}
          style={{ borderRadius, filter: 'url(#glass-blur)' }}
          aria-hidden
        />
        <motion.div
          className="absolute inset-0 z-10"
          style={{ borderRadius, boxShadow: glowStyles[glowIntensity] }}
          aria-hidden
        />
        <motion.div
          className="absolute inset-0 z-20"
          style={{ borderRadius, boxShadow: shadowStyles[shadowIntensity] }}
          aria-hidden
        />
        <div className="relative z-30">{children}</div>
      </motion.div>
    </>
  )
}
