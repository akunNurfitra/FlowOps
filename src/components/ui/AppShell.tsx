"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, X } from "lucide-react";
import { apiFetch, connectNotificationStream } from "@/lib/api";
import { useAuthGuard } from "@/lib/auth";
import type { Profile } from "@/lib/types";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { LogoutButton } from "@/components/auth/LogoutButton";

const ProfileContext = createContext<Profile | null>(null);

export function useCurrentProfile() {
  return useContext(ProfileContext);
}

type Props = {
  title: string;
  children: ReactNode;
};

export function AppShell({ title, children }: Props) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-paper p-4">
          <Skeleton className="h-24 w-full max-w-md" />
        </main>
      }
    >
      <ProtectedAppShell title={title}>{children}</ProtectedAppShell>
    </Suspense>
  );
}

function ProtectedAppShell({ title, children }: Props) {
  const { profile, loading, unauthorized, error } = useAuthGuard();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    drawerRef.current?.focus();
  }, [drawerOpen]);

  useEffect(() => {
    if (!profile || profile.must_change_password) return;
    let active = true;

    const refreshUnread = () => {
      apiFetch<{ count: number }>("/notifications/unread-count")
        .then((response) => {
          if (active) setUnreadCount(response.data.count);
        })
        .catch(() => {
          // Non-blocking header badge
        });
    };

    refreshUnread();
    window.addEventListener("flowops:notifications-updated", refreshUnread);
    const stream = connectNotificationStream(() => {
      window.dispatchEvent(new Event("flowops:notifications-updated"));
    });

    return () => {
      active = false;
      stream?.close();
      window.removeEventListener("flowops:notifications-updated", refreshUnread);
    };
  }, [pathname, profile]);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper p-4">
        <Skeleton className="h-24 w-full max-w-md" />
      </main>
    );
  }

  if (unauthorized) return null;

  if (profile?.must_change_password) {
    return (
      <main className="mx-auto grid min-h-screen w-full max-w-xl content-center gap-4 bg-paper p-4">
        <Alert tone="info">
          Password sementara harus diganti sebelum menggunakan FlowOps.
        </Alert>
        <Link
          href="/change-password"
          className="inline-flex min-h-11 items-center justify-center border-2 border-ink bg-blue px-4 font-bold text-white"
        >
          Ganti password
        </Link>
        <LogoutButton />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto grid min-h-screen w-full max-w-xl content-center gap-4 bg-paper p-4">
        <Alert tone="danger">
          Sesi tidak dapat diverifikasi. Periksa koneksi backend lalu muat ulang
          halaman.
          {error instanceof Error ? ` ${error.message}` : ""}
        </Alert>
      </main>
    );
  }

  const navItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      permission: "dashboard.view",
    },
    {
      href: "/approvals",
      label: "Kotak Persetujuan",
      permission: "approvals.inbox.view",
    },
    {
      href: "/requests",
      label: "Permintaan Saya",
      permission: "requests.view-own",
    },
    {
      href: "/requests/new",
      label: "Buat Permintaan",
      permission: "requests.create",
    },
    {
      href: "/notifications",
      label: "Notifikasi",
    },
    {
      href: "/admin/request-types",
      label: "Jenis Permintaan",
      permission: "request-types.view",
    },
    {
      href: "/admin/workflows",
      label: "Workflow",
      permission: "workflows.view",
    },
    {
      href: "/admin/audit-logs",
      label: "Audit Log",
      permission: "audit.view",
    },
    {
      href: "/admin/requests",
      label: "Semua Permintaan",
      permission: "requests.view-all-metadata",
    },
    {
      href: "/admin/users",
      label: "Pengguna",
      permission: "users.view",
    },
    {
      href: "/admin/roles",
      label: "Role & Permission",
      permission: "roles.view",
    },
    {
      href: "/admin/departments",
      label: "Departemen",
      permission: "departments.view",
    },
    {
      href: "/admin/positions",
      label: "Posisi",
      permission: "positions.view",
    },
    {
      href: "/admin/automation",
      label: "Otomasi",
      permissions: [
        "automation.view",
        "automation.manage",
        "automation.executions.view",
      ],
    },
  ].filter(
    (item) =>
      (!item.permission || profile.permissions.includes(item.permission)) &&
      (!("permissions" in item) ||
        (item.permissions ?? []).some((permission) =>
          profile.permissions.includes(permission),
        )),
  );

  const nav = (
    <nav aria-label="Navigasi utama" className="grid gap-1">
      {navItems.map((item) => {
        const active =
          pathname === item.href ||
          (item.href === "/requests" && /^\/requests\/\d+$/.test(pathname));
        return (
          <Link
            key={item.href}
            className={`border-2 px-3 py-3 text-sm font-bold ${
              active
                ? "border-lime bg-lime text-ink"
                : "border-transparent hover:border-white"
            }`}
            href={item.href}
            onClick={() => setDrawerOpen(false)}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <ProfileContext.Provider value={profile}>
      <div className="min-h-screen bg-paper">
        <aside
          className={`fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r-2 border-ink bg-sidebar p-4 text-sidebar-text md:flex md:flex-col ${
            collapsed ? "md:w-[82px]" : ""
          }`}
          aria-label="Sidebar"
        >
          <div className="mb-6 flex items-center justify-between">
            <Link
              href={navItems[0]?.href || "/"}
              className="font-display text-xl font-black text-white"
              aria-label="FlowOps beranda"
            >
              {collapsed ? "FO" : "FLOWOPS"}
            </Link>
            <button
              type="button"
              className="grid size-9 place-items-center border-2 border-white"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              aria-expanded={!collapsed}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
          {collapsed ? null : nav}
          <div className="mt-auto border-t border-white/30 pt-4">
            {collapsed ? (
              <span className="text-xs">FO</span>
            ) : (
              <span className="text-xs">Sesi aman</span>
            )}
            <LogoutButton className="mt-3" iconOnly={collapsed} />
          </div>
        </aside>

        {drawerOpen ? (
          <div
            className="fixed inset-0 z-40 bg-ink/60 md:hidden"
            onMouseDown={(event) => {
              if (event.currentTarget === event.target) setDrawerOpen(false);
            }}
          >
            <div
              ref={drawerRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi"
              className="h-full w-[280px] max-w-[82vw] border-r-2 border-ink bg-sidebar p-4 text-sidebar-text"
            >
              <div className="mb-6 flex items-center justify-between">
                <span className="font-display text-xl font-black">FLOWOPS</span>
                <button
                  type="button"
                  aria-label="Tutup navigasi"
                  className="grid size-10 place-items-center border-2 border-white"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              {nav}
              <LogoutButton className="mt-4 border-t border-white/30 pt-4" />
            </div>
          </div>
        ) : null}

        <div className={`md:ml-[260px] ${collapsed ? "md:!ml-[82px]" : ""}`}>
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-2 border-ink bg-surface px-4 md:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Buka navigasi"
                className="grid size-10 place-items-center border-2 border-ink md:hidden"
                onClick={() => setDrawerOpen(true)}
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <h1 className="font-display text-lg font-black sm:text-xl">
                {title}
              </h1>
            </div>
            <Link
              href="/notifications"
              aria-label={
                unreadCount > 0
                  ? `Buka notifikasi (${unreadCount} belum dibaca)`
                  : "Buka notifikasi"
              }
              className="relative grid size-10 place-items-center border-2 border-ink"
            >
              <Bell className="size-5" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -right-2 -top-2 min-w-5 border-2 border-ink bg-lime px-1 text-center text-[11px] font-black leading-4 text-ink tabular">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </Link>
          </header>
          <main className="mx-auto w-full max-w-[1280px] p-4 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </ProfileContext.Provider>
  );
}
