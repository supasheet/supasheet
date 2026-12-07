import type { Column as TableColumn } from "@tanstack/react-table"

import type { Column } from "react-data-grid"

import { getColumnMetadata } from "#/lib/columns"
import type { DataTableFeatures } from "#/lib/data-table-features"
import type {
  ColumnSchema,
  Relationship,
  ResourceSchema,
  TableMetadata,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"

import { ResourceColumnHeader } from "../resource-column-header"
import { getVisibleColumnsSchema } from "../resource-data-columns"
import { ResourceRowCell } from "../resource-row-cell"
import {
  type GridField,
  GridCellEditor,
  GridToggleCell,
  type ResourceRow,
  cellMode,
  isToggleField,
} from "./resource-grid-cells"

export function getResourceGridFields(
  resourceSchema: ResourceSchema,
  columnsSchema: ColumnSchema[]
) {
  const tableSchema = isTableSchema(resourceSchema) ? resourceSchema : null
  const tableMeta = JSON.parse(resourceSchema.comment ?? "{}") as TableMetadata
  const relationships = (tableSchema?.relationships ?? []) as Relationship[]

  const fields = new Map<string, GridField>()
  for (const columnSchema of getVisibleColumnsSchema(
    resourceSchema,
    columnsSchema
  )) {
    const name = columnSchema.name ?? columnSchema.id
    fields.set(name, {
      name,
      columnSchema,
      field: getColumnMetadata(tableSchema, columnSchema),
      relationship: relationships.find((r) => r.source_column_name === name),
      joinConfig: tableMeta.query?.join?.find((j) => j.on === name),
      lookup: tableMeta.fields?.lookups?.[name],
    })
  }
  return fields
}

export function getResourceGridColumn({
  column,
  gridField,
  resourceSchema,
  canEdit,
  onCellChange,
}: {
  column: TableColumn<DataTableFeatures, ResourceRow>
  gridField: GridField
  resourceSchema: ResourceSchema
  canEdit: boolean
  onCellChange: (original: ResourceRow, next: ResourceRow) => void
}): Column<ResourceRow> {
  const mode = cellMode(gridField, canEdit)
  const inline = mode === "input" || mode === "popup"

  return {
    key: column.id,
    name: gridField.field.name,
    width: column.getSize(),
    minWidth: column.columnDef.minSize,
    resizable: true,
    renderHeaderCell: () => (
      <ResourceColumnHeader
        column={column}
        title={gridField.field.name}
        isSorted={column.getIsSorted()}
      />
    ),
    editable: inline,
    editorOptions: { commitOnOutsideClick: mode === "input" },
    renderEditCell: inline
      ? (props) => <GridCellEditor {...props} gridField={gridField} />
      : undefined,
    renderCell: ({ row }) =>
      isToggleField(gridField) ? (
        <GridToggleCell
          row={row}
          gridField={gridField}
          editable={mode === "toggle"}
          onChange={(next) => onCellChange(row, next)}
        />
      ) : (
        <ResourceRowCell
          record={row}
          columnSchema={gridField.columnSchema}
          resourceSchema={resourceSchema}
        />
      ),
  }
}
