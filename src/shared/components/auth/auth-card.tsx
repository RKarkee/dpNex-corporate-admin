import * as React from "react";
import Image from "next/image";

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
      <div className="mb-6 flex justify-center">
        <Image src="/dp-NEx.png" alt={siteConfig.name} width={348} height={122} priority className="h-12 w-auto" />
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
