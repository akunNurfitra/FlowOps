"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/ui/AppShell";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";
import type { NotificationItem } from "@/lib/types";

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function NotificationContent() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const fetchNotifications = useCallback(
    () =>
      Promise.all([
        apiFetch<NotificationItem[]>(`/notifications?page=${page}&per_page=15`),
        apiFetch<{ count: number }>("/notifications/unread-count"),
      ]),
    [page],
  );

  const load = useCallback(async () => {
    try {
      const [listResponse, countResponse] = await fetchNotifications();
      setNotifications(listResponse.data);
      setLastPage(Number(listResponse.meta?.last_page ?? 1));
      setUnreadCount(countResponse.data.count);
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    let active = true;
    fetchNotifications()
      .then(([listResponse, countResponse]) => {
        if (!active) return;
        setNotifications(listResponse.data);
        setLastPage(Number(listResponse.meta?.last_page ?? 1));
        setUnreadCount(countResponse.data.count);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchNotifications]);

  useEffect(() => {
    window.addEventListener("flowops:notifications-updated", load);
    return () => {
      window.removeEventListener("flowops:notifications-updated", load);
    };
  }, [load]);

  async function markRead(id: number): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await apiFetch<NotificationItem>(`/notifications/${id}/read`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("flowops:notifications-updated"));
      }
      await load();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await apiFetch<{ updated: boolean }>("/notifications/read-all", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("flowops:notifications-updated"));
      }
      await load();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-gray-dark">
            {unreadCount} belum dibaca
          </p>
          <h2 className="font-display text-2xl font-black">Notifikasi</h2>
        </div>
        <Button
          variant="secondary"
          disabled={busy || unreadCount === 0}
          onClick={() => void markAllRead()}
        >
          Tandai semua dibaca
        </Button>
      </div>

      {error ? (
        <Alert tone="danger">
          {isApiError(error) ? error.message : "Koneksi ke server gagal. Coba lagi."}
        </Alert>
      ) : null}

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : notifications.length ? (
        <>
          <ul className="grid gap-3">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`border-2 border-ink p-4 ${
                  notification.read_at ? "bg-surface" : "bg-[var(--alert-info)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold">{notification.title}</h3>
                    <p className="mt-1 break-words text-sm">{notification.message}</p>
                    <time className="mt-2 block text-xs text-gray-dark tabular">
                      {formatDate(notification.created_at)}
                    </time>
                  </div>
                  {!notification.read_at ? (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void markRead(notification.id)}
                    >
                      Tandai dibaca
                    </Button>
                  ) : (
                    <span className="text-xs font-bold text-gray-dark">Sudah dibaca</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {notifications.length ? (
            <div className="mt-5">
              <Pagination
                page={page}
                lastPage={lastPage}
                onChange={(nextPage) => {
                  setLoading(true);
                  setError(null);
                  setPage(nextPage);
                }}
              />
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Belum ada notifikasi"
          description="Notifikasi request dan approval akan tampil di sini."
        />
      )}
    </>
  );
}

export default function NotificationsPage() {
  return (
    <AppShell title="Notifikasi">
      <NotificationContent />
    </AppShell>
  );
}
