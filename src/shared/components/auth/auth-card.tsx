import * as React from "react";
import { Package } from "lucide-react";

import { siteConfig } from "@/shared/config/site";

/**
 * The frame of every signed-out / gated screen other than login (forgot
 * password, verify email, forced password change). The `(auth)` layout
 * provides the page background.
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="w-full max-w-md rounded-2xl bg-card p-8 text-card-foreground shadow-soft sm:p-10">
      <div className="mb-6 flex items-center justify-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Package className="size-[18px]" strokeWidth={2.2} />
        </span>
        <span className="text-lg font-bold tracking-tight text-foreground">{siteConfig.name}</span>
      </div>
      <h1 className="text-center text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      {description ? (
        <p className="mt-1.5 mb-6 text-center text-sm text-muted-foreground">{description}</p>
      ) : (
        <div className="mb-6" />
      )}
      {children}
      {footer ? <div className="mt-6 text-center">{footer}</div> : null}
    </div>
  );
}
