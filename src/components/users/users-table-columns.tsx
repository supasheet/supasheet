import { Link } from "@tanstack/react-router"

import { ArrowUpRightIcon } from "lucide-react"

import { DataTableColumnHeader } from "#/components/data-table/data-table-column-header"
import { getDataTableSelectColumn } from "#/components/data-table/data-table-select-column"
import { getColumnDefMeta } from "#/lib/columns"
import type { DataTableColumnDef } from "#/lib/data-table-types"
import type { ColumnSchema } from "#/lib/database-meta.types"
import type { Database } from "#/lib/database.types"
import { formatDate } from "#/lib/format"

export type User = Database["supasheet"]["Tables"]["users"]["Row"]

export function getUsersTableColumns({
  columnsSchema,
  canViewAll = false,
}: {
  columnsSchema: ColumnSchema<"supasheet">[]
  canViewAll?: boolean
}): DataTableColumnDef<User>[] {
  return [
    getDataTableSelectColumn<User>(),
    {
      id: "detail",
      header: () => null,
      cell: ({ row }) =>
        canViewAll ? (
          <Link
            to="/core/users/$userId"
            params={{ userId: row.original.id }}
            className="inline-flex rounded border p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            <ArrowUpRightIcon className="size-3" />
          </Link>
        ) : null,
      size: 40,
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "id",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="ID" />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.id}
        </span>
      ),
      enableColumnFilter: true,
      meta: getColumnDefMeta(
        null,
        columnsSchema.find((col) => col.name === "id") as ColumnSchema
      ),
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue<string>("name")}</span>
      ),
      enableColumnFilter: true,
      meta: getColumnDefMeta(
        null,
        columnsSchema.find((col) => col.name === "name") as ColumnSchema
      ),
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.getValue("email") ?? "—"}
        </span>
      ),
      enableColumnFilter: true,
      meta: getColumnDefMeta(
        null,
        columnsSchema.find((col) => col.name === "email") as ColumnSchema
      ),
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created At" />
      ),
      cell: ({ row }) => {
        const value = row.getValue<string | null>("created_at")
        if (!value)
          return <span className="text-sm text-muted-foreground">—</span>
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(value, { dateStyle: "medium" })}
          </span>
        )
      },
      enableColumnFilter: true,
      meta: getColumnDefMeta(
        null,
        columnsSchema.find((col) => col.name === "created_at") as ColumnSchema
      ),
    },
    {
      accessorKey: "updated_at",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Updated At" />
      ),
      cell: ({ row }) => {
        const value = row.getValue<string | null>("updated_at")
        if (!value)
          return <span className="text-sm text-muted-foreground">—</span>
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(value, { dateStyle: "medium" })}
          </span>
        )
      },
      enableColumnFilter: true,
      meta: getColumnDefMeta(
        null,
        columnsSchema.find((col) => col.name === "updated_at") as ColumnSchema
      ),
    },
  ]
}
