import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";

import { routes, siteConfig } from "@/shared/config/site";
import { cn } from "@/shared/lib/utils";

interface BrandProps {
  /** The small mark only (collapsed rail); otherwise the full DpNEx logo. */
  compact?: boolean;
  className?: string;
}

export function Brand({ compact = false, className }: BrandProps) {
  return (
    <Link
      href={routes.dashboard}
      aria-label={`${siteConfig.name} home`}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
        className,
      )}
    >
      {/* As in the customer portal: the logo when open, the mark when collapsed. */}
      {compact ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-soft transition-transform group-hover:scale-105">
          <Package className="size-[18px]" strokeWidth={2.2} aria-hidden />
        </span>
      ) : (
        <Image src="/dp-NEx.png" alt={siteConfig.name} width={348} height={122} priority className="h-9 w-auto" />
      )}
    </Link>
  );
}
