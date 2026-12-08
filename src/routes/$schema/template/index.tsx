import { createFileRoute, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"

import { AlertCircleIcon, LayoutTemplateIcon } from "lucide-react"

import { DefaultHeader } from "#/components/layouts/default-header"
import {
  TemplateCard,
  TemplateCardSkeleton,
} from "#/components/template/template-card"
import { Button } from "#/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "#/components/ui/empty"
import { formatTitle } from "#/lib/format"
import { pageTitle } from "#/lib/page-title"
import { templatesQueryOptions } from "#/lib/supabase/data/template"

export const Route = createFileRoute("/$schema/template/")({
  loader: async ({ context, params }) => {
    const templates = await context.queryClient.query({
      ...templatesQueryOptions(params.schema),
      staleTime: "static",
    })
    return { templates }
  },
  head: ({ params }) => ({
    meta: [{ title: pageTitle(`Templates | ${formatTitle(params.schema)}`) }],
  }),
  component: RouteComponent,
  pendingComponent: () => {
    return (
      <div className="w-full flex-1">
        <DefaultHeader breadcrumbs={[{ title: "Template" }]} />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 p-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <TemplateCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  },
  errorComponent: ({ error }: ErrorComponentProps) => {
    const { schema } = Route.useParams()
    const router = useRouter()
    return (
      <div className="w-full flex-1">
        <DefaultHeader breadcrumbs={[{ title: "Template" }]} />
        <div className="flex min-h-[calc(100svh-183px)] items-center justify-center">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <AlertCircleIcon />
              </EmptyMedia>
              <EmptyTitle>Something went wrong</EmptyTitle>
              <EmptyDescription>
                {(error as Error)?.message ?? "An unexpected error occurred."}
              </EmptyDescription>
            </EmptyHeader>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.navigate({ to: `/${schema}` })}
              >
                Go Back
              </Button>
            </div>
          </Empty>
        </div>
      </div>
    )
  },
})

function RouteComponent() {
  const params = Route.useParams()
  const { templates = [] } = Route.useLoaderData()

  if (templates.length === 0) {
    return (
      <div className="w-full flex-1">
        <DefaultHeader breadcrumbs={[{ title: "Template" }]} />
        <div className="flex min-h-[calc(100svh-183px)] items-center justify-center">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LayoutTemplateIcon />
              </EmptyMedia>
              <EmptyTitle>No Templates Found</EmptyTitle>
              <EmptyDescription>
                There are no templates available for this schema yet.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full flex-1">
      <DefaultHeader breadcrumbs={[{ title: "Template" }]} />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 p-4 md:grid-cols-2">
        {templates.map((template) => (
          <TemplateCard
            key={template.view_name}
            schema={params.schema}
            template={template}
          />
        ))}
      </div>
    </div>
  )
}
