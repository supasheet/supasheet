import { Rating } from "#/components/reui/rating"

export function RatingCell({ value }: { value: number | null }) {
  if (!value) {
    return null
  }

  return <Rating rating={value} size="sm" />
}
