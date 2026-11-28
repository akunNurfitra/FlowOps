import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function Pagination({
  page,
  lastPage,
  onChange,
}: {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between">
      <Button
        variant="secondary"
        aria-label="Halaman sebelumnya"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        icon={<ChevronLeft className="size-4" aria-hidden="true" />}
      >
        Sebelumnya
      </Button>
      <span className="text-sm font-bold tabular">
        {page} / {lastPage}
      </span>
      <Button
        variant="secondary"
        aria-label="Halaman berikutnya"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        icon={<ChevronRight className="size-4" aria-hidden="true" />}
      >
        Berikutnya
      </Button>
    </nav>
  );
}
