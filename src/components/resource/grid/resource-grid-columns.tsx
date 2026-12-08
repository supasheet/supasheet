import type { Column } from "react-data-grid"

import { getColumnMetadata } from "#/lib/columns"
import type {
  ColumnSchema,
  Relationship,
  ResourceSchema,
  TableMetadata,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"

import {
  ResourceColumnHeader,
  type SortDirection,
} from "../resource-column-header"
import {
  getVisibleColumnsSchema,
  RESOURCE_COLUMN_MIN_WIDTH,
  RESOURCE_COLUMN_WIDTH,
} from "../resource-data-columns"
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
  gridField,
  resourceSchema,
  canEdit,
  sort,
  onSortChange,
  onCellChange,
}: {
  gridField: GridField
  resourceSchema: ResourceSchema
  canEdit: boolean
  sort: SortDirection | false
  onSortChange: (direction: SortDirection | null) => void
  onCellChange: (original: ResourceRow, next: ResourceRow) => void
}): Column<ResourceRow> {
  const mode = cellMode(gridField, canEdit)
  const inline = mode === "input" || mode === "popup"

  return {
    key: gridField.name,
    name: gridField.field.name,
    width: RESOURCE_COLUMN_WIDTH,
    minWidth: RESOURCE_COLUMN_MIN_WIDTH,
    resizable: true,
    renderHeaderCell: () => (
      <ResourceColumnHeader
        title={gridField.field.name}
        icon={gridField.field.icon}
        isRelationship={gridField.field.isRelationship}
        sort={sort}
        onSortChange={onSortChange}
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
