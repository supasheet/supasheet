import { XIcon } from "lucide-react"

import { Button } from "#/components/ui/button"

interface ClearSelectionButtonProps {
  count: number
  onClear: () => void
}

export function ClearSelectionButton({
  count,
  onClear,
}: ClearSelectionButtonProps) {
  const noun = count === 1 ? "row" : "rows"
  return (
    <Button
      variant="outline"
      className="tabular-nums"
      aria-label={`Clear selection of ${count} ${noun}`}
      onClick={onClear}
    >
      <XIcon />
      {count} selected
    </Button>
  )
}
