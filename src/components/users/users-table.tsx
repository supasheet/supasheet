import { useMemo } from "react"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toast } from "sonner"

import { DataTable } from "#/components/data-table/data-table"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilter } from "#/components/data-table/data-table-filter"
import { DataTablePagination } from "#/components/data-table/data-table-pagination"
import { DataTableViewOptions } from "#/components/data-table/data-table-view-options"
import { ClearSelectionButton } from "#/components/shared/clear-selection-button"
import { DeleteSelectedRowsButton } from "#/components/shared/delete-selected-rows-button"
import { useDataTable } from "#/hooks/use-data-table"
import { useDataTableSelection } from "#/hooks/use-data-table-selection"
import { useHasRole } from "#/hooks/use-permissions"
import { DEFAULT_PAGINATION } from "#/lib/data-table-search"
import type { ColumnSchema } from "#/lib/database-meta.types"
import { adminDeleteUserMutationOptions } from "#/lib/supabase/data/admin-auth"

import { getUsersTableColumns } from "./users-table-columns"
import type { User } from "./users-table-columns"

interface UsersTableProps {
  data: User[]
  columnsSchema: ColumnSchema<"supasheet">[]
  pageCount: number
}

export function UsersTable({
  data,
  columnsSchema,
  pageCount,
}: UsersTableProps) {
  const queryClient = useQueryClient()
  const canDelete = useHasRole("x-admin")
  const canViewAll = useHasRole("x-admin")
  const columns = useMemo(
    () => getUsersTableColumns({ columnsSchema, canViewAll }),
    [columnsSchema, canViewAll]
  )
  const { table } = useDataTable({
    columns,
    data,
    pageCount,
    initialState: { pagination: DEFAULT_PAGINATION },
    getRowId: (row) => row.id,
  })
  const selection = useDataTableSelection(table)

  const { mutateAsync: deleteUser } = useMutation(
    adminDeleteUserMutationOptions
  )

  const handleDelete = async (rows: User[]) => {
    try {
      await Promise.all(rows.map((r) => deleteUser(r.id)))
      void queryClient.invalidateQueries({ queryKey: ["supasheet", "users"] })
      void queryClient.invalidateQueries({
        queryKey: ["admin", "auth", "users"],
      })
      toast.success(
        rows.length === 1 ? "User deleted" : `${rows.length} users deleted`
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete users")
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {selection.count > 0 ? (
          <ClearSelectionButton
            count={selection.count}
            onClear={selection.clear}
          />
        ) : (
          <DataTableFilter table={table} />
        )}
        <div className="flex items-center gap-2">
          {selection.count > 0 ? (
            canDelete && (
              <DeleteSelectedRowsButton
                count={selection.count}
                onDelete={async () => {
                  await handleDelete(selection.rows)
                  selection.clear()
                }}
              />
            )
          ) : (
            <DataTableViewOptions table={table} />
          )}
          <DataTableExportButton table={table} filename="users" />
        </div>
      </div>
      <DataTable table={table} className="min-h-0 flex-1" />
      <DataTablePagination table={table} />
    </div>
  )
}
