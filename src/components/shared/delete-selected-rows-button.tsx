import { useState } from "react"

import { Trash2Icon } from "lucide-react"

import { ConfirmDeleteDialog } from "#/components/shared/confirm-delete-dialog"
import { Button } from "#/components/ui/button"

interface DeleteSelectedRowsButtonProps {
  count: number
  onDelete: () => void | Promise<void>
}

export function DeleteSelectedRowsButton({
  count,
  onDelete,
}: DeleteSelectedRowsButtonProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function confirm() {
    setPending(true)
    try {
      await onDelete()
    } finally {
      setPending(false)
      setOpen(false)
    }
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <Trash2Icon />
        <span className="hidden sm:inline">Delete</span>
      </Button>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={confirm}
        pending={pending}
        title={`Delete ${count} ${count === 1 ? "row" : "rows"}?`}
      />
    </>
  )
}
