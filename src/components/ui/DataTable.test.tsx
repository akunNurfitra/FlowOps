import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Feedback";

describe("DataTable", () => {
  it("renders desktop table and mobile card labels", () => {
    render(
      <DataTable
        columns={[
          { key: "title", header: "Permintaan", mobileLabel: "Permintaan", render: (row) => row.title },
        ]}
        rows={[{ id: 104, title: "Laptop" }]}
        empty={<EmptyState title="Kosong" description="Tidak ada data" />}
      />,
    );
    expect(screen.getAllByText("Laptop").length).toBeGreaterThan(0);
  });

  it("renders empty state", () => {
    render(
      <DataTable
        columns={[]}
        rows={[]}
        empty={<EmptyState title="Kosong" description="Tidak ada data" />}
      />,
    );
    expect(screen.getByText("Kosong")).toBeInTheDocument();
  });
});
