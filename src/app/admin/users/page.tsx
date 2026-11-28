"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Button } from "@/components/ui/Button";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { FormField, Input, Select } from "@/components/ui/FormControls";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";
import type { DepartmentListItem, UserListItem } from "@/lib/types";

type RoleOption = { id: number; name: string; slug: string };
type UserRecord = UserListItem & {
  must_change_password: boolean;
  manager: { id: number; name: string } | null;
  roles: RoleOption[];
};
type PositionOption = { id: number; name: string };

function UsersContent() {
  const profile = useCurrentProfile();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentListItem[]>([]);
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [positionId, setPositionId] = useState("");
  const [managerId, setManagerId] = useState("");
  const [roleIds, setRoleIds] = useState<number[]>([]);
  const [temporaryPassword, setTemporaryPassword] = useState("");

  const loadUsers = useCallback(async (targetPage = page) => {
    try {
      const response = await apiFetch<UserRecord[]>(`/users?page=${targetPage}&per_page=20`);
      setUsers(response.data);
      setLastPage(Number(response.meta?.last_page ?? 1));
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<DepartmentListItem[]>("/departments?per_page=100"),
      apiFetch<PositionOption[]>("/positions?per_page=100"),
      apiFetch<RoleOption[]>("/roles"),
    ])
      .then(([departmentResponse, positionResponse, roleResponse]) => {
        if (!active) return;
        setDepartments(departmentResponse.data);
        setPositions(positionResponse.data);
        setRoles(roleResponse.data);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<UserRecord[]>(`/users?page=${page}&per_page=20`)
      .then((response) => {
        if (!active) return;
        setUsers(response.data);
        setLastPage(Number(response.meta?.last_page ?? 1));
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
  }, [page]);

  async function createUser(event: FormEvent): Promise<void> {
    event.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiFetch<UserRecord>("/users", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          department_id: Number(departmentId),
          position_id: positionId ? Number(positionId) : null,
          manager_id: managerId ? Number(managerId) : null,
          role_ids: roleIds,
          temporary_password: temporaryPassword,
        }),
      });
      setName("");
      setEmail("");
      setPositionId("");
      setManagerId("");
      setRoleIds([]);
      setTemporaryPassword("");
      setPage(1);
      await loadUsers(1);
    } catch (caught) {
      setError(caught);
    } finally {
      setCreating(false);
    }
  }

  async function updateStatus(user: UserRecord): Promise<void> {
    const status = user.status === "active" ? "inactive" : "active";
    setBusy(user.id);
    setError(null);
    try {
      await apiFetch<UserRecord>(`/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadUsers();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(null);
    }
  }

  const canView = profile?.permissions.includes("users.view") ?? false;
  const canCreate = profile?.permissions.includes("users.create") ?? false;
  const canAssignRoles = profile?.permissions.includes("roles.update") ?? false;
  const canManageStatus =
    profile?.permissions.includes("users.manage-status") ?? false;
  if (!canView) return <Alert tone="danger">Anda tidak memiliki izin melihat pengguna.</Alert>;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold text-gray-dark">
          Password sementara harus diganti saat login pertama.
        </p>
        <h2 className="font-display text-2xl font-black">Pengguna</h2>
      </div>
      {error ? (
        <Alert tone="danger">
          {isApiError(error) ? error.message : "Operasi pengguna gagal diproses."}
        </Alert>
      ) : null}
      {canCreate && canAssignRoles ? (
        <form
          onSubmit={(event) => void createUser(event)}
          className="grid gap-3 border-2 border-ink bg-surface p-4 sm:grid-cols-2"
        >
          <FormField label="Nama" htmlFor="user-name" required>
            <Input id="user-name" value={name} onChange={(event) => setName(event.target.value)} required />
          </FormField>
          <FormField label="Email" htmlFor="user-email" required>
            <Input id="user-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </FormField>
          <FormField label="Departemen" htmlFor="user-department" required>
            <Select id="user-department" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} required>
              <option value="">Pilih departemen</option>
              {departments.filter((department) => department.status === "active").map((department) => (
                <option key={department.id} value={department.id}>{department.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Posisi" htmlFor="user-position">
            <Select id="user-position" value={positionId} onChange={(event) => setPositionId(event.target.value)}>
              <option value="">Tidak ditentukan</option>
              {positions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Manager" htmlFor="user-manager">
            <Select id="user-manager" value={managerId} onChange={(event) => setManagerId(event.target.value)}>
              <option value="">Tidak ditentukan</option>
              {users.filter((user) => user.status === "active").map((user) => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Password sementara" htmlFor="user-password" required>
            <Input
              id="user-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={temporaryPassword}
              onChange={(event) => setTemporaryPassword(event.target.value)}
              required
            />
          </FormField>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-bold">Role</legend>
            <div className="flex flex-wrap gap-3">
              {roles.map((role) => (
                <label key={role.id} className="inline-flex min-h-10 items-center gap-2 border border-gray px-3">
                  <input
                    type="checkbox"
                    checked={roleIds.includes(role.id)}
                    onChange={(event) => setRoleIds((previous) =>
                      event.target.checked
                        ? [...previous, role.id]
                        : previous.filter((id) => id !== role.id),
                    )}
                  />
                  {role.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={creating || !roleIds.length || !departmentId}>
              {creating ? "Membuat..." : "Buat pengguna"}
            </Button>
          </div>
        </form>
      ) : null}
      {canCreate && !canAssignRoles ? (
        <Alert tone="info">
          Izin roles.update diperlukan untuk membuat pengguna dengan role.
        </Alert>
      ) : null}

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : users.length ? (
        <>
          <div className="grid gap-3">
            {users.map((user) => (
              <article key={user.id} className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-surface p-4">
                <div className="min-w-0">
                  <h3 className="break-words font-bold">{user.name}</h3>
                  <p className="break-all text-sm text-gray-dark">{user.email}</p>
                  <p className="text-xs text-gray-dark">
                    {user.department?.name ?? "Tanpa departemen"} · {user.position?.name ?? "Tanpa posisi"} · {user.roles.map((role) => role.name).join(", ")}
                  </p>
                  {user.must_change_password ? (
                    <p className="mt-1 text-xs font-bold text-status-pending-text">Password sementara belum diganti</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold">{user.status}</span>
                  {canManageStatus ? (
                    <Button
                      variant="secondary"
                      disabled={busy === user.id}
                      onClick={() => void updateStatus(user)}
                    >
                      {busy === user.id ? "Menyimpan..." : user.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          <Pagination
            page={page}
            lastPage={lastPage}
            onChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
          />
        </>
      ) : (
        <EmptyState title="Belum ada pengguna" description="Pengguna aktif dan nonaktif akan tampil di sini." />
      )}
    </div>
  );
}

export default function UsersPage() {
  return (
    <AppShell title="Pengguna">
      <UsersContent />
    </AppShell>
  );
}
