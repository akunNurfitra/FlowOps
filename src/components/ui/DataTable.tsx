import type { ReactNode } from "react";

export type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  mobileLabel?: string;
};

export function DataTable<T extends { id: string | number }>({
  columns,
  rows,
  empty,
}: {
  columns: Column<T>[];
  rows: T[];
  empty: ReactNode;
}) {
  if (!rows.length) return <>{empty}</>;

  return (
    <>
      <div className="hidden overflow-x-auto border-2 border-ink md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-3 py-3 font-bold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t-2 border-ink odd:bg-surface even:bg-paper">
                {columns.map((column) => (
                  <td key={column.key} className="px-3 py-3 align-top">
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <article
            key={row.id}
            className="border-2 border-ink bg-surface p-4"
          >
            {columns.map((column) => (
              <div
                key={column.key}
                className="grid grid-cols-[minmax(92px,_40%)_1fr] gap-3 border-b border-[var(--table-border)] py-2 last:border-b-0"
              >
                <dt className="text-xs font-bold text-gray-dark">
                  {column.mobileLabel || column.header}
                </dt>
                <dd className="min-w-0 text-sm">{column.render(row)}</dd>
              </div>
            ))}
          </article>
        ))}
      </div>
    </>
  );
}
