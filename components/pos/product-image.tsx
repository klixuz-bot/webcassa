'use client'

import { ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

export function ProductImage({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <span className={cn('flex items-center justify-center bg-muted text-muted-foreground', className)}><ImageIcon className="size-5" aria-hidden /></span>
  return <img src={src} alt={alt} onError={() => setFailed(true)} className={cn('object-cover bg-muted', className)} />
}
