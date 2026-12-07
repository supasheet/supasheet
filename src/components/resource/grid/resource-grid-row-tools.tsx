import { ArrowUpRightIcon } from "lucide-react"
import type { Column } from "react-data-grid"

import {
  DataTableSelectCell,
  DataTableSelectHeader,
} from "#/components/data-table/data-table-select-column"
import { DetailRecordTrigger } from "#/components/resource/sheet/detail-record-trigger"
import type { DataTableInstance } from "#/lib/data-table-types"
import type { PrimaryKey } from "#/lib/database-meta.types"

import type { ResourceRow } from "./resource-grid-cells"

const CHECKBOX_WIDTH = 16
const BUTTON_WIDTH = 20
const GAP = 8
const CELL_CHROME = 8 * 2 + 1
const WIDTH = CHECKBOX_WIDTH + GAP + BUTTON_WIDTH + CELL_CHROME

export function getResourceGridRowToolsColumn({
  table,
  primaryKeys,
  getRowId,
}: {
  table: DataTableInstance<ResourceRow>
  primaryKeys: PrimaryKey[]
  getRowId: (row: ResourceRow) => string
}): Column<ResourceRow> | null {
  if (primaryKeys.length === 0) return null
  const primaryKeyNames = primaryKeys.map((k) => k.name)

  return {
    key: "__row",
    name: "",
    width: WIDTH,
    minWidth: WIDTH,
    frozen: true,
    resizable: false,
    renderHeaderCell: () => (
      <div className="flex h-full items-center">
        <DataTableSelectHeader table={table} />
      </div>
    ),
    renderCell: ({ row }) => (
      <div className="flex h-full items-center gap-2">
        <DataTableSelectCell row={table.getRow(getRowId(row), true)} />
        <DetailRecordTrigger
          pk={Object.fromEntries(
            primaryKeyNames.map((name) => [name, row[name]])
          )}
          primaryKeyNames={primaryKeyNames}
          size="icon-xs"
          variant="outline"
          className="size-5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 [&_svg]:size-3"
        >
          <ArrowUpRightIcon />
        </DetailRecordTrigger>
      </div>
    ),
  }
}
