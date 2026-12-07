import { useState } from "react"

import { Subscribe } from "@tanstack/react-table"
import type { RowData } from "@tanstack/react-table"

import { Trash2Icon, XIcon } from "lucide-react"

import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "#/components/ui/alert-dialog"
import { Button } from "#/components/ui/button"
import type { DataTableInstance } from "#/lib/data-table-types"
import { getVisibleSelectedRows } from "#/lib/data-table-utils"

interface DataTableSelectionBarProps<TData extends RowData> {
  table: DataTableInstance<TData>
  filename?: string
  onDelete?: (rows: TData[]) => void | Promise<void>
}

export function DataTableSelectionBar<TData extends RowData>(
  props: DataTableSelectionBarProps<TData>
) {
  return (
    <Subscribe source={props.table.atoms.rowSelection}>
      {() => <SelectionBarContent {...props} />}
    </Subscribe>
  )
}

function SelectionBarContent<TData extends RowData>({
  table,
  filename,
  onDelete,
}: DataTableSelectionBarProps<TData>) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const rows = getVisibleSelectedRows(table)
  const count = rows.length
  const noun = count === 1 ? "row" : "rows"

  async function handleConfirm() {
    await onDelete?.(rows.map((row) => row.original))
    table.resetRowSelection()
    setConfirmOpen(false)
  }

  return (
    <div className="flex flex-1 items-center justify-between gap-2">
      <Button
        variant="outline"
        aria-label={`Clear selection of ${count} ${noun}`}
        className="tabular-nums"
        onClick={() => table.resetRowSelection()}
      >
        <XIcon />
        {count} selected
      </Button>
      <div className="flex items-center gap-2">
        <DataTableExportButton table={table} filename={filename} />
        {onDelete && (
          <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2Icon />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {count} {noun}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleConfirm}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
