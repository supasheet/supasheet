import { DownloadIcon } from "lucide-react"

import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import { EXPORT_FORMATS, exportRows } from "#/lib/export"

interface ResourceExportProps {
  rows: Record<string, unknown>[]
  fields: { id: string; label: string }[]
  filename: string
}

export function ResourceExport({
  rows,
  fields,
  filename,
}: ResourceExportProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" aria-label="Export" />}
      >
        <DownloadIcon />
        <span className="hidden sm:inline">Export</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {EXPORT_FORMATS.map(({ format, label }) => (
          <DropdownMenuItem
            key={format}
            disabled={rows.length === 0}
            onClick={() =>
              exportRows({
                format,
                filename,
                headers: fields.map((field) => field.label),
                rows: rows.map((row) => fields.map((field) => row[field.id])),
              })
            }
          >
            Export as {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
