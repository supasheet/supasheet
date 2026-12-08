import { Rating } from "#/components/reui/rating"
import { ButtonGroup } from "#/components/ui/button-group"
import type { FieldProps } from "#/types/fields"

import { useFieldContext } from "../form-hook"
import { FieldOptionDropdown } from "./field-option-dropdown"

export function RatingField({ columnMetadata }: FieldProps) {
  const field = useFieldContext<unknown>()
  return (
    <ButtonGroup className="w-full">
      <ButtonGroup className="w-full">
        <Rating
          rating={Number(field.state.value) || 0}
          editable
          onRatingChange={(value) => field.handleChange(value)}
        />
      </ButtonGroup>
      <FieldOptionDropdown
        columnMetadata={columnMetadata}
        setValue={(value) => field.handleChange(value)}
      />
    </ButtonGroup>
  )
}
