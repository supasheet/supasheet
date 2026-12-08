import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"

import { Button } from "#/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select"

interface ResourcePaginationProps {
  page: number
  perPage: number
  pageCount: number
  onPageChange: (page: number) => void
  onPerPageChange: (perPage: number) => void
  pageSizeOptions?: number[]
}

export function ResourcePagination({
  page,
  perPage,
  pageCount,
  onPageChange,
  onPerPageChange,
  pageSizeOptions = [10, 25, 50, 100],
}: ResourcePaginationProps) {
  const lastPage = Math.max(pageCount, 1)
  const canPrevious = page > 1
  const canNext = page < lastPage

  return (
    <div className="flex items-center justify-between gap-4 px-2">
      <div className="flex items-center gap-2">
        <p className="hidden text-sm font-medium sm:block">Rows per page</p>
        <Select
          value={`${perPage}`}
          onValueChange={(value) => {
            if (value != null) onPerPageChange(Number(value))
          }}
        >
          <SelectTrigger className="h-8 w-[70px]" aria-label="Rows per page">
            <SelectValue placeholder={perPage} />
          </SelectTrigger>
          <SelectContent side="top">
            {pageSizeOptions.map((option) => (
              <SelectItem key={option} value={`${option}`}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-4 lg:gap-8">
        <div className="flex items-center justify-center text-sm font-medium whitespace-nowrap">
          Page {page} of {lastPage}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:flex"
            onClick={() => onPageChange(1)}
            disabled={!canPrevious}
          >
            <span className="sr-only">Go to first page</span>
            <ChevronsLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(page - 1)}
            disabled={!canPrevious}
          >
            <span className="sr-only">Go to previous page</span>
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(page + 1)}
            disabled={!canNext}
          >
            <span className="sr-only">Go to next page</span>
            <ChevronRight />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:flex"
            onClick={() => onPageChange(lastPage)}
            disabled={!canNext}
          >
            <span className="sr-only">Go to last page</span>
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  )
}
