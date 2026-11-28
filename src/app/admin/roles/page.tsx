"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Button } from "@/components/ui/Button";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { FormField, Input, Textarea } from "@/components/ui/FormControls";
import { apiFetch, isApiError } from "@/lib/api";

type Permission = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
};

type Role = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  users_count: number;
  permissions: Permission[];
};

function RolesContent() {
  const profile = useCurrentProfile();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selected, setSelected] = useState<Record<number, number[]>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    try {
      const [roleResponse, permissionResponse] = await Promise.all([
        apiFetch<Role[]>("/roles"),
        apiFetch<Permission[]>("/permissions"),
      ]);
      setRoles(roleResponse.data);
      setPermissions(permissionResponse.data);
      setSelected(
        Object.fromEntries(
          roleResponse.data.map((role) => [
            role.id,
            role.permissions.map((permission) => permission.id),
          ]),
        ),
      );
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch<Role[]>("/roles"), apiFetch<Permission[]>("/permissions")])
      .then(([roleResponse, permissionResponse]) => {
        if (!active) return;
        setRoles(roleResponse.data);
        setPermissions(permissionResponse.data);
        setSelected(
          Object.fromEntries(
            roleResponse.data.map((role) => [
              role.id,
              role.permissions.map((permission) => permission.id),
            ]),
          ),
        );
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
  }, []);

  async function createRole(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch<Role>("/roles", {
        method: "POST",
        body: JSON.stringify({ name, slug, description: description || null }),
      });
      setName("");
      setSlug("");
      setDescription("");
      await load();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  async function savePermissions(roleId: number): Promise<void> {
    setSavingId(roleId);
    setError(null);
    try {
      await apiFetch<Role>(`/roles/${roleId}/permissions`, {
        method: "PATCH",
        body: JSON.stringify({ permission_ids: selected[roleId] ?? [] }),
      });
      await load();
    } catch (caught) {
      setError(caught);
    } finally {
      setSavingId(null);
    }
  }

  const canView = profile?.permissions.includes("roles.view") ?? false;
  const canCreate = profile?.permissions.includes("roles.create") ?? false;
  const canManagePermissions =
    profile?.permissions.includes("permissions.manage") ?? false;

  if (!canView) {
    return <Alert tone="danger">Anda tidak memiliki izin melihat role.</Alert>;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold text-gray-dark">
          Hak akses ditentukan di backend; perubahan dicatat pada audit log.
        </p>
        <h2 className="font-display text-2xl font-black">Role & Permission</h2>
      </div>
      {error ? (
        <Alert tone="danger">
          {isApiError(error) ? error.message : "Perubahan role gagal diproses."}
        </Alert>
      ) : null}
      {canCreate ? (
        <form
          onSubmit={(event) => void createRole(event)}
          className="grid gap-3 border-2 border-ink bg-surface p-4 sm:grid-cols-2"
        >
          <FormField label="Nama role" htmlFor="role-name" required>
            <Input id="role-name" value={name} onChange={(event) => setName(event.target.value)} required />
          </FormField>
          <FormField label="Slug" htmlFor="role-slug" required>
            <Input id="role-slug" value={slug} onChange={(event) => setSlug(event.target.value)} required />
          </FormField>
          <FormField label="Deskripsi" htmlFor="role-description">
            <Textarea id="role-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </FormField>
          <div className="flex items-end">
            <Button type="submit" disabled={busy || !name.trim() || !slug.trim()}>
              {busy ? "Menyimpan..." : "Buat role"}
            </Button>
          </div>
        </form>
      ) : null}
      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : roles.length ? (
        <div className="grid gap-4">
          {roles.map((role) => (
            <section key={role.id} className="space-y-4 border-2 border-ink bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-3">
                <div>
                  <h3 className="font-display text-lg font-black">{role.name}</h3>
                  <p className="text-xs text-gray-dark">
                    {role.slug} · {role.users_count} pengguna
                  </p>
                </div>
              </div>
              {canManagePermissions ? (
                <>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {permissions.map((permission) => {
                      const checked = (selected[role.id] ?? []).includes(permission.id);
                      return (
                        <label
                          key={permission.id}
                          className="flex min-h-11 items-start gap-2 border border-gray p-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              setSelected((previous) => ({
                                ...previous,
                                [role.id]: event.target.checked
                                  ? [...(previous[role.id] ?? []), permission.id]
                                  : (previous[role.id] ?? []).filter(
                                      (id) => id !== permission.id,
                                    ),
                              }))
                            }
                          />
                          <span>
                            <span className="block font-bold">{permission.name}</span>
                            <span className="break-all text-xs text-gray-dark">
                              {permission.slug}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <Button
                    variant="secondary"
                    disabled={savingId === role.id}
                    onClick={() => void savePermissions(role.id)}
                  >
                    {savingId === role.id ? "Menyimpan..." : "Simpan permission"}
                  </Button>
                </>
              ) : (
                <p className="text-sm text-gray-dark">
                  {role.permissions.map((permission) => permission.slug).join(", ") || "Tidak ada permission"}
                </p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title="Belum ada role" description="Role yang tersedia akan tampil di sini." />
      )}
    </div>
  );
}

export default function RolesPage() {
  return (
    <AppShell title="Role & Permission">
      <RolesContent />
    </AppShell>
  );
}
