import { Link } from "@tanstack/react-router"

import { LayoutTemplateIcon } from "lucide-react"

import { ApplyTemplateDialog } from "#/components/template/apply-template-dialog"
import { Badge } from "#/components/ui/badge"
import { Button } from "#/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card"
import { Skeleton } from "#/components/ui/skeleton"
import type { DatabaseSchemas } from "#/lib/database-meta.types"
import { formatTitle } from "#/lib/format"
import type { TemplateSchema } from "#/lib/supabase/data/template"

interface TemplateCardProps {
  schema: DatabaseSchemas
  template: TemplateSchema<DatabaseSchemas>
}

export function TemplateCard({ schema, template }: TemplateCardProps) {
  return (
    <div className="relative">
      <Link
        to="/$schema/template/$template"
        params={{ schema, template: template.view_name }}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <LayoutTemplateIcon className="h-5 w-5" />
              <CardTitle>{template.name}</CardTitle>
              {template.target_table && (
                <Badge variant="secondary">
                  {formatTitle(template.target_table)}
                </Badge>
              )}
            </div>
            {template.description && (
              <CardDescription>{template.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              View: {template.view_name}
            </div>
          </CardContent>
        </Card>
      </Link>
      <div
        className="absolute right-4 bottom-4"
        onClick={(e) => e.stopPropagation()}
      >
        <ApplyTemplateDialog
          schema={schema}
          templateName={template.view_name}
          defaultTargetTable={template.target_table}
          trigger={
            <Button size="sm" variant="outline">
              Apply
            </Button>
          }
        />
      </div>
    </div>
  )
}

export function TemplateCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-2 flex items-center gap-3">
        <Skeleton className="size-5 rounded" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <Skeleton className="h-4 w-48" />
    </div>
  )
}
