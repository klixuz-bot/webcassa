'use client'

import { useState } from 'react'
import { LoaderCircle, RotateCcw, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatKZT } from '@/lib/pos'
import { usePos } from './pos-provider'

export function UndoLastButton() {
  const { state, undoLast, pending } = usePos()
  const last = state?.last
  return (
    <Button
      variant="outline"
      className="h-11 px-4"
      onClick={() => void undoLast()}
      disabled={!last || pending !== null}
    >
      {pending === 'undo' ? <LoaderCircle className="animate-spin" aria-hidden /> : <Undo2 aria-hidden />}
      {last ? `Undo last sale (#${last.n} · ${formatKZT(last.total)})` : 'No sale to undo'}
    </Button>
  )
}

export function ResetShiftButton() {
  const { resetShift, pending, state } = usePos()
  const [open, setOpen] = useState(false)
  const receipts = state?.sales.length ?? 0

  return (
    <>
      <Button variant="destructive" className="h-11 px-4" onClick={() => setOpen(true)} disabled={pending !== null}>
        <RotateCcw aria-hidden /> Reset shift
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset the shift?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes all {receipts} {receipts === 1 ? 'receipt' : 'receipts'}, sets revenue to{' '}
              {formatKZT(0)} and restores starting stock. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10">Keep shift</AlertDialogCancel>
            <Button
              className="h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={pending === 'reset'}
              onClick={async () => {
                if (await resetShift()) setOpen(false)
              }}
            >
              {pending === 'reset' && <LoaderCircle className="animate-spin" aria-hidden />}
              Reset shift
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
