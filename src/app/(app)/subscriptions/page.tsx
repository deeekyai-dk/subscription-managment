"use client";

import { Card, EmptyState, PageHeader } from "@/components/app/ui";
import { Icon } from "@/components/icons";

export default function Page() {
  return (
    <>
      <PageHeader title="Subscriptions" subtitle="This screen is being built next." />
      <Card>
        <EmptyState icon={<Icon.Clock size={22} />} title="Coming soon" text="This page is part of the next build stage." />
      </Card>
    </>
  );
}
