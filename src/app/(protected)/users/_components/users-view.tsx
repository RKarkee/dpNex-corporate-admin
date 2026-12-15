"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";

import { metaQuery } from "@/shared/api/services/meta.service";
import { displayName, type User } from "@/shared/auth/types";
import { EmptyState } from "@/shared/components/empty-state";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { ConfirmDialog } from "@/shared/components/ui/confirm-dialog";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Pagination } from "@/shared/components/ui/pagination";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

import { useDeleteUser } from "../_hooks/use-delete-user";
import { useUsers, type UserFilters } from "../_hooks/use-users";
import { UsersErrorState } from "./users-error-state";
import { UsersStats } from "./users-stats";
import { UsersTable, UsersTableSkeleton } from "./users-table";

// "All" is a real option (not a placeholder) so the filter can be cleared.
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DISABLED", label: "Disabled" },
] as const;

/** API: 1–100, default 15. */
const PER_PAGE_OPTIONS = [15, 25, 50, 100] as const;

/**
 * The directory: stat cards, the table, and the four states it can be in.
 *
 * Page number is local state rather than a URL param — nothing links into a
 * specific page yet, and a query string would need parsing and clamping for no
 * benefit. Move it to the URL the moment a row becomes deep-linkable.
 */
export function UsersView() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<UserFilters["status"]>("");
  const [userType, setUserType] = React.useState("");
  const [perPage, setPerPage] = React.useState<number>(15);

  // User types come from `/meta` → `user_type`, as the API docs say.
  const { data: meta } = useQuery(metaQuery);
  const userTypeOptions = meta?.controls?.user_type?.values ?? [];
  const [pendingDelete, setPendingDelete] = React.useState<User | null>(null);

  // Searched on the server (name or email), so a user on any page is found.
  // Debounced so typing sends one request, not one per key.
  const term = useDebouncedValue(search.trim(), 350);
  const filtering = term !== "" || status !== "" || userType !== "";

  const { data, isPending, isError, error, isFetching, refetch } = useUsers(
    page,
    { search: term, status, userType },
    perPage,
  );
  const deleteUser = useDeleteUser();
  const visible = data?.items ?? [];

  // The dialog owns the confirmation; this only performs it. Declared before
  // the early returns so the hook order stays stable across every state.
  const handleConfirmDelete = React.useCallback(async () => {
    if (!pendingDelete) return;

    await deleteUser.mutateAsync(pendingDelete.id);

    // Removing the only row on a trailing page would otherwise leave the user
    // staring at an empty table. Decided here, where the row count is known,
    // rather than reacting to the refetched `meta` one render later.
    if (data?.items.length === 1 && page > 1) setPage(page - 1);
  }, [pendingDelete, deleteUser, data?.items.length, page]);

  if (isPending) return <UsersTableSkeleton />;

  if (isError) {
    return <UsersErrorState error={error} onRetry={() => void refetch()} />;
  }

  // Only when the directory itself is empty. A search that matches nothing is
  // not the same situation, and "Add your first team member" would be a lie —
  // that case gets a "no match" row inside the table instead.
  if (data.items.length === 0 && !filtering) {
    return (
      <EmptyState
        icon={Users}
        title="No users yet"
        description="Add your first team member and they will appear here."
        action={
          <Button asChild>
            <Link href="/users/create">
              <Plus className="size-4" />
              Add user
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <UsersStats />

      {/* One shell around search, table and pagination — the same layout the
          roles list uses. */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                maxLength={60}
                placeholder="Search name or email…"
                aria-label="Search users by name or email"
                className="h-10 pl-9"
              />
            </div>
            <NativeSelect
              aria-label="Filter by status"
              className="h-10 w-full sm:w-44"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as UserFilters["status"]);
                setPage(1);
              }}
            />
            {userTypeOptions.length > 0 ? (
              <NativeSelect
                aria-label="Filter by user type"
                className="h-10 w-full sm:w-44"
                options={[
                  { value: "", label: "All user types" },
                  ...userTypeOptions.map((o) => ({ value: String(o.key), label: o.label })),
                ]}
                value={userType}
                onChange={(event) => {
                  setUserType(event.target.value);
                  setPage(1);
                }}
              />
            ) : null}
            <NativeSelect
              aria-label="Rows per page"
              className="h-10 w-full sm:ml-auto sm:w-36"
              options={PER_PAGE_OPTIONS.map((size) => ({
                value: String(size),
                label: `${size} per page`,
              }))}
              value={String(perPage)}
              onChange={(event) => {
                setPerPage(Number(event.target.value));
                setPage(1);
              }}
            />
          </div>

          {/* Dimmed rather than swapped for a skeleton: on a page change the old
              rows are still meaningful, and replacing them makes the page flicker. */}
          <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
            <UsersTable
              users={visible}
              onDelete={setPendingDelete}
              deletingId={deleteUser.isPending ? deleteUser.variables : null}
            />
          </div>

          {/* The same control the roles table uses, so "Showing 1–4 of 4" and
              the page numbers read identically across the app. It renders the
              count even on a single page, which the old users-only control
              hid. While filtering, the server's `meta` describes the unfiltered
              page, so the count is rebuilt from what is actually on screen. */}
          <div className="border-t border-border px-4">
            <Pagination
              meta={data.meta}
              onPageChange={setPage}
              disabled={isFetching}
            />
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete this user?"
        description={
          pendingDelete ? (
            <>
              <span className="font-medium text-foreground">
                {displayName(pendingDelete)}
              </span>{" "}
              will lose access to DpNEx immediately, along with the roles
              assigned to them. This cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Delete user"
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
