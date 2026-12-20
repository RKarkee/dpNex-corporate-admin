"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { routes, siteConfig } from "@/shared/config/site";

import { AttentionMenu } from "../notifications/_components/attention-menu";
import { NotificationBell } from "../notifications/_components/notification-bell";
import { useSidebarStore } from "../_store/sidebar-store";
import { CreditHeaderWidget } from "./credit-header-widget";
import { UserMenu } from "./user-menu";

/**
 * The DpNEx logo, the same artwork as the website and customer portal
 * (`public/dp-NEx.png`, 348×122). Keep these dimensions in step with the file,
 * or Next reserves the wrong box and the header shifts as the image decodes.
 */
const LOGO = { src: "/dp-NEx.png", width: 348, height: 122 } as const;

export function Header() {
  const setMobileOpen = useSidebarStore((s) => s.setMobileOpen);

  return (
    <header className="sticky top-0 z-20 flex h-16 min-w-0 items-center gap-1.5 overflow-x-clip border-b border-border bg-card/85 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
      {/* Mobile: opens the drawer. Hidden on desktop, where the rail is fixed. */}
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>

      {/* No desktop collapse toggle here — the rail owns it, on its own border. */}

      <Link
        href={routes.dashboard}
        aria-label={`${siteConfig.name} home`}
        className="flex min-w-0 shrink items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <Image
          src={LOGO.src}
          alt={siteConfig.name}
          width={LOGO.width}
          height={LOGO.height}
          // `priority` — it is above the fold on every page, so it should not
          // wait behind lazy-loaded content.
          priority
          // Height-locked, width auto: the intrinsic ratio is preserved without
          // hardcoding a width that the real logo may not share.
          // Smaller on phones so the header fits 375px (QA FE-124).
          className="h-6 w-auto sm:h-9"
        />
      </Link>

      {/*
        Two controls, two questions: the checklist is what is still OPEN, the
        bell is what HAPPENED. They sit together because they are read together,
        and they stay separate because one badge cannot mean both.
      */}
      <div className="ml-auto flex min-w-0 shrink-0 items-center gap-0.5 sm:gap-2">
        <CreditHeaderWidget />
        <AttentionMenu />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
