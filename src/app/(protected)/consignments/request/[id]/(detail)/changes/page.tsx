"use client";

import * as React from "react";

import { ChangeHistory } from "@/shared/components/change-history";

/**
 * The Changes tab (UAT022, UAT023): who changed what, newest first.
 */
export default function ChangesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 15+ hands params in as a promise; `use()` unwraps it during render.
  const { id } = React.use(params);

  // The layout has already rejected an unparseable id before this mounts.
  return <ChangeHistory endpoint={`/corporate/consignmentrequests/${id}/changes`} />;
}
