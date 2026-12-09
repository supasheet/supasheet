import {
  Link,
  createFileRoute,
  notFound,
  redirect,
} from "@tanstack/react-router"

import { FileXIcon } from "lucide-react"

import { DefaultHeader } from "#/components/layouts/default-header"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "#/components/ui/empty"
import { hasResourcePermission } from "#/hooks/use-permissions"
import type { TableMetadata } from "#/lib/database-meta.types"
import { formatTitle } from "#/lib/format"
import { resolvePrimaryViewTarget } from "#/lib/resource-view"

// The resource root has no page of its own: it sends the user to the
// resource's primary view (singleton form, configured primary_view, or grid).
// Links and custom forms are listed on the schema overview instead.
export const Route = createFileRoute("/$schema/resource/$resource/")({
  beforeLoad: ({ context, params: { schema, resource } }) => {
    const hasPermission = hasResourcePermission(context.permissions, {
      schema,
      resource,
      action: "select",
    })
    const hasPrivilege = context.privileges?.includes("select")
    const canSelect = context.authUser
      ? hasPermission && hasPrivilege
      : hasPrivilege
    if (!canSelect) throw notFound()

    const meta = JSON.parse(
      context.resourceSchema?.comment ?? "{}"
    ) as TableMetadata
    if (meta.singleton) {
      throw redirect({
        to: "/$schema/resource/$resource/single",
        params: { schema, resource },
      })
    }

    throw redirect(resolvePrimaryViewTarget(schema, resource, meta))
  },
  notFoundComponent: () => {
    const { schema, resource } = Route.useParams()
    return (
      <>
        <DefaultHeader breadcrumbs={[{ title: formatTitle(resource) }]} />
        <div className="flex flex-1 items-center justify-center p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileXIcon />
              </EmptyMedia>
              <EmptyTitle>Resource not found</EmptyTitle>
              <EmptyDescription>
                <Link to="/$schema" params={{ schema }}>
                  Back to {formatTitle(schema)}
                </Link>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </>
    )
  },
})
