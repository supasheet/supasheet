import { useState } from "react"

import { Link } from "@tanstack/react-router"

import { FileTextIcon } from "lucide-react"

import { DynamicIcon } from "#/components/resource/resource-definition-utils"
import { Button } from "#/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card"
import { getFormMeta } from "#/hooks/use-custom-form"
import type { DatabaseSchemas } from "#/lib/database-meta.types"
import type { FormRow } from "#/lib/supabase/data/form"

// Beyond this many forms the list collapses behind a "Show all" toggle, so a
// long list never pushes the resources off screen.
const COLLAPSED_COUNT = 6

/**
 * The schema's forms on the schema overview — the only place they're listed
 * (no list page, no sidebar entry). Renders nothing when there are none.
 */
export function SchemaForms<S extends DatabaseSchemas>({
  schema,
  forms,
}: {
  schema: S
  forms: FormRow<S>[]
}) {
  const [expanded, setExpanded] = useState(false)

  if (forms.length === 0) return null

  const items = forms
    .map((form) => ({ form, meta: getFormMeta(form) }))
    .sort((a, b) =>
      (a.meta.name ?? a.form.name).localeCompare(b.meta.name ?? b.form.name)
    )
  const canCollapse = items.length > COLLAPSED_COUNT
  const visible =
    canCollapse && !expanded ? items.slice(0, COLLAPSED_COUNT) : items

  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Forms
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {visible.map(({ form, meta }) => (
          <Link
            key={form.name}
            to="/$schema/form/$formid"
            params={{ schema, formid: form.name }}
          >
            <Card className="h-full transition-colors hover:bg-accent/50">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex shrink-0 text-muted-foreground">
                    {meta.icon ? (
                      <DynamicIcon iconName={meta.icon} className="size-5" />
                    ) : (
                      <FileTextIcon className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="truncate text-sm">
                      {meta.name ?? form.name}
                    </CardTitle>
                    {meta.description && (
                      <CardDescription className="mt-0.5 line-clamp-2 text-xs">
                        {meta.description}
                      </CardDescription>
                    )}
                  </div>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
      {canCollapse && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 text-muted-foreground"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Show less" : `Show all (${items.length})`}
        </Button>
      )}
    </section>
  )
}
