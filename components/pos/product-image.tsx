'use client'

import { ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ProductImage({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  if (!src) return <span className={cn('flex items-center justify-center bg-muted text-muted-foreground', className)}><ImageIcon className="size-5" aria-hidden /></span>
  return <img src={src} alt={alt} className={cn('object-cover bg-muted', className)} />
}
