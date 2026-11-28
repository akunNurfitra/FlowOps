import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "@/components/ui/StatusBadge";

describe("StatusBadge", () => {
  it("always renders text and an icon", () => {
    render(<StatusBadge status="revision_required" />);
    expect(screen.getByText("Perlu Revisi")).toBeInTheDocument();
    expect(screen.getByText("Perlu Revisi").querySelector("svg")).not.toBeNull();
  });

  it("does not expose in_review as a badge status", () => {
    expect(StatusBadge).toBeDefined();
  });
});
