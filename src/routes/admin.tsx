import { ClientOnly } from "@ark-ui/react";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { Suspense } from "react";
import { AdminTabs } from "src/components/admin/AdminTabs";
import { AdminSkeleton } from "src/components/LoadingSkeletons";
import { Container, Stack } from "src/components/ui/layout";
import { Text } from "src/components/ui/typography";
import { hasPermission } from "src/lib/auth/capabilities";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const adminTitleClass = css.class({
  marginTop: 1,
  fontSize: "3xl",
  fontWeight: "bold",
  letterSpacing: "tight",
});

const adminDescriptionClass = css.class({
  marginTop: 2,
  maxWidth: "2xl",
  fontSize: "sm",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      throw redirect({ to: "/login" });
    }
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "moderation:view",
      })
    ) {
      throw redirect({ to: "/" });
    }
  },
  component: AdminLayout,
  head: () => ({
    meta: seo({
      description: "Staff moderation tools for ViteSakuga.",
      noIndex: true,
      title: "Admin · ViteSakuga",
    }),
  }),
});

/**
 * Routed admin shell: the tab strip links to real sub-routes
 * (/admin/promotions, /admin/reports, …) so each panel is addressable.
 */
function AdminLayout() {
  return (
    <ClientOnly fallback={<AdminLoading />}>
      <Container py={6}>
        <Stack gap={4}>
          <header>
            <Text color="gray.500" fontSize="sm">
              Staff workspace
            </Text>
            <h1 className={adminTitleClass}>Moderation dashboard</h1>
            <p className={adminDescriptionClass}>
              Review community activity, resolve reports, and keep the archive
              healthy.
            </p>
          </header>
          <AdminTabs />
          <Suspense fallback={<AdminLoading />}>
            <Outlet />
          </Suspense>
        </Stack>
      </Container>
    </ClientOnly>
  );
}

function AdminLoading() {
  return <AdminSkeleton />;
}
