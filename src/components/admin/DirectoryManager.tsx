"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/FormControls";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";

type DirectoryItem = {
  id: number;
  name: string;
  code?: string;
  level?: number | null;
  status?: string;
};

export function DirectoryManager({
  kind,
}: {
  kind: "departments" | "positions";
}) {
  const isDepartment = kind === "departments";
  const [rows, setRows] = useState<DirectoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [level, setLevel] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async (targetPage = page) => {
    try {
      const response = await apiFetch<DirectoryItem[]>(
        `/${kind}?page=${targetPage}&per_page=20`,
      );
      setRows(response.data);
      setLastPage(Number(response.meta?.last_page ?? 1));
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [kind, page]);

  useEffect(() => {
    let active = true;
    apiFetch<DirectoryItem[]>(`/${kind}?page=${page}&per_page=20`)
      .then((response) => {
        if (!active) return;
        setRows(response.data);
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
  }, [kind, page]);

  async function create(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const body = isDepartment
      ? { name, code }
      : { name, level: level ? Number(level) : null };

    try {
      await apiFetch<DirectoryItem>(`/${kind}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setName("");
      setCode("");
      setLevel("");
      setPage(1);
      await load(1);
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <Alert tone="danger">
          {isApiError(error) ? error.message : "Data gagal dimuat atau disimpan."}
        </Alert>
      ) : null}
      <form
        onSubmit={(event) => void create(event)}
        className="grid gap-3 border-2 border-ink bg-surface p-4 sm:grid-cols-3"
      >
        <FormField label="Nama" htmlFor={`${kind}-name`} required>
          <Input
            id={`${kind}-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </FormField>
        {isDepartment ? (
          <FormField label="Kode" htmlFor="department-code" required>
            <Input
              id="department-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </FormField>
        ) : (
          <FormField label="Level" htmlFor="position-level">
            <Input
              id="position-level"
              type="number"
              min={0}
              max={65535}
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            />
          </FormField>
        )}
        <div className="flex items-end">
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Menyimpan..." : `Tambah ${isDepartment ? "departemen" : "posisi"}`}
          </Button>
        </div>
      </form>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : rows.length ? (
        <>
          <ul className="grid gap-2">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-ink bg-surface p-3"
              >
                <span className="font-bold">{row.name}</span>
                <span className="text-sm text-gray-dark">
                  {row.code ?? (row.level === null || row.level === undefined ? "" : `Level ${row.level}`)}
                  {row.status ? ` · ${row.status}` : ""}
                </span>
              </li>
            ))}
          </ul>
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
        <EmptyState
          title={isDepartment ? "Belum ada departemen" : "Belum ada posisi"}
          description="Data yang tersedia akan tampil di sini."
        />
      )}
    </div>
  );
}
