import type * as React from "react"

import { ChevronDown, ChevronUp, ChevronsUpDown, X } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import type { ColumnSortItem } from "#/lib/data-table-types"
import { formatTitle } from "#/lib/format"
import { cn } from "#/lib/utils"

export type SortDirection = "asc" | "desc"

interface ResourceColumnHeaderProps {
  title: string
  icon?: React.ReactNode
  isRelationship?: boolean
  sort?: SortDirection | false
  onSortChange?: (direction: SortDirection | null) => void
  className?: string
}

export function ResourceColumnHeader({
  title,
  icon,
  isRelationship,
  sort = false,
  onSortChange,
  className,
}: ResourceColumnHeaderProps) {
  const label = formatTitle(
    isRelationship && title.endsWith("_id") ? title.slice(0, -3) : title
  )

  if (!onSortChange) {
    return (
      <div className={cn("flex items-center gap-2 truncate", className)}>
        {icon && <span>{icon}</span>}
        {label}
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2 truncate [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
          className
        )}
      >
        {icon && <span>{icon}</span>}
        <span className="truncate">{label}</span>
        {sort === "desc" ? (
          <ChevronDown />
        ) : sort === "asc" ? (
          <ChevronUp />
        ) : (
          <ChevronsUpDown />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-28">
        <DropdownMenuCheckboxItem
          checked={sort === "asc"}
          onClick={() => onSortChange("asc")}
        >
          <ChevronUp />
          Asc
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={sort === "desc"}
          onClick={() => onSortChange("desc")}
        >
          <ChevronDown />
          Desc
        </DropdownMenuCheckboxItem>
        {sort && (
          <DropdownMenuItem onClick={() => onSortChange(null)}>
            <X />
            Reset
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function getSortDirection(
  sorting: ColumnSortItem[],
  id: string
): SortDirection | false {
  const sort = sorting.find((item) => item.id === id)
  return sort ? (sort.desc ? "desc" : "asc") : false
}

export function toSorting(
  id: string,
  direction: SortDirection | null
): ColumnSortItem[] {
  return direction ? [{ id, desc: direction === "desc" }] : []
}
