"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";

import { APP_NAME, ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";
import { cn } from "@/lib/utils";

const navItems: { href: (typeof ROUTES)[keyof typeof ROUTES]; label: string }[] =
  [
    { href: ROUTES.dashboard, label: "Dashboard" },
    { href: ROUTES.resumes, label: "Resumes" },
    { href: ROUTES.jobs, label: "Jobs" },
    { href: ROUTES.contacts, label: "Contacts" },
    { href: ROUTES.templates, label: "Templates" },
    { href: ROUTES.drafts, label: "Drafts" },
    { href: ROUTES.messages, label: "Messages" },
    { href: ROUTES.campaigns, label: "Campaigns" },
    { href: ROUTES.inbox, label: "Inbox" },
    { href: ROUTES.applications, label: "Applications" },
    { href: ROUTES.analytics, label: "Analytics" },
    { href: ROUTES.settings, label: "Settings" },
  ];

function titleFromPath(pathname: string): string {
  const match = navItems.find((n) => n.href === pathname);
  if (match) return match.label;
  if (pathname === ROUTES.dashboard) return "Dashboard";
  if (pathname === ROUTES.analytics) return "Analytics";
  if (pathname.startsWith(`${ROUTES.templates}/`)) return "Templates";
  if (pathname.startsWith(`${ROUTES.drafts}/`)) return "Drafts";
  if (pathname.startsWith(`${ROUTES.messages}/`)) return "Messages";
  if (pathname === ROUTES.inbox) return "Inbox";
  if (pathname.startsWith(`${ROUTES.campaigns}/`)) return "Campaigns";
  if (pathname === "/") return "Home";
  return "App";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-border bg-card transition-transform md:static md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center border-b border-border px-4">
          <Link
            href={ROUTES.dashboard}
            className="truncate font-semibold tracking-tight text-foreground"
          >
            {APP_NAME}
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
          {navItems.map((item) => {
            const active =
              item.href === ROUTES.templates
                ? pathname === ROUTES.templates ||
                  pathname.startsWith(`${ROUTES.templates}/`)
                : item.href === ROUTES.drafts
                  ? pathname === ROUTES.drafts ||
                    pathname.startsWith(`${ROUTES.drafts}/`)
                  : item.href === ROUTES.messages
                    ? pathname === ROUTES.messages ||
                      pathname.startsWith(`${ROUTES.messages}/`)
                    : item.href === ROUTES.inbox
                      ? pathname === ROUTES.inbox
                      : item.href === ROUTES.campaigns
                      ? pathname === ROUTES.campaigns ||
                        pathname.startsWith(`${ROUTES.campaigns}/`)
                      : item.href === ROUTES.applications
                        ? pathname === ROUTES.applications ||
                          pathname.startsWith(`${ROUTES.applications}/`)
                        : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-md px-2 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex flex-1 items-center justify-between gap-4">
            <h1 className="text-lg font-semibold tracking-tight">
              {titleFromPath(pathname)}
            </h1>
            <UserButton />
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
