'use client'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'
import { useState } from 'react'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  onConfirm: () => Promise<void>
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Delete', onConfirm }: ConfirmDialogProps) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    await onConfirm()
    setLoading(false)
    onOpenChange(false)
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="" size="sm">
      <div className="flex flex-col items-center text-center pt-2">
        <div className="w-12 h-12 rounded-full bg-danger-50 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5 text-danger-500" />
        </div>
        <h3 className="text-base font-semibold text-ink-900">{title}</h3>
        <p className="text-sm text-ink-500 mt-1.5">{description}</p>

        <div className="flex gap-3 w-full mt-6">
          <Button variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={loading} className="flex-1 justify-center">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
