import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "src/components/EmptyState";
import { CardGridSkeleton } from "src/components/LoadingSkeletons";
import { Heading } from "src/components/ui/typography";
import { User } from "src/components/users/User";
import { fetchUsers } from "src/lib/users/users.service";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const usersPageClass = css.class({
  padding: 4,
});

const usersHeadingClass = css.class({
  marginBottom: 6,
});

const usersGridClass = css.class({
  display: "grid",
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  gap: 4,
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  md: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

export const Route = createFileRoute("/users/")({
  component: UsersContent,
  loader: async () => ({ users: await fetchUsers() }),
  pendingComponent: () => <CardGridSkeleton count={8} />,
  head: () => ({
    meta: seo({
      title: "Contributors · ViteSakuga",
      description: "Browse the contributors who build the ViteSakuga archive.",
    }),
  }),
});

function UsersContent() {
  const { users } = Route.useLoaderData();

  return (
    <div className={usersPageClass}>
      <Heading as="h1" className={usersHeadingClass} size="2xl">
        Contributors
      </Heading>
      {users.length === 0 ? (
        <EmptyState
          description="Contributor profiles will appear after members join."
          title="No contributors yet"
        />
      ) : (
        <div className={usersGridClass}>
          {users.map((user) => (
            <User
              id={user.id}
              image={user.image}
              key={user.id}
              name={user.name}
            />
          ))}
        </div>
      )}
    </div>
  );
}
