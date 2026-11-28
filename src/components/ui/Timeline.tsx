import { CheckCircle2, Circle, RotateCcw } from "lucide-react";

export type TimelineItem = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  cycle: number;
  tone?: "done" | "current" | "revision";
};

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="space-y-0" aria-label="Timeline request">
      {items.map((item, index) => (
        <li className="grid grid-cols-[28px_1fr] gap-3" key={item.id}>
          <div className="relative flex justify-center">
            {index < items.length - 1 ? (
              <span className="absolute bottom-0 top-7 w-0.5 bg-ink" />
            ) : null}
            {item.tone === "revision" ? (
              <RotateCcw
                className="z-10 size-6 rounded-full border-2 border-ink bg-status-revision p-1"
                aria-hidden="true"
              />
            ) : item.tone === "done" ? (
              <CheckCircle2
                className="z-10 size-6 rounded-full border-2 border-ink bg-green p-1 text-white"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="z-10 size-6 rounded-full border-2 border-ink bg-surface p-1"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="pb-6">
            <p className="text-xs font-bold text-gray-dark">Cycle {item.cycle}</p>
            <h3 className="font-display text-base font-black">{item.title}</h3>
            <p className="mt-1 text-sm">{item.detail}</p>
            <time className="mt-1 block text-xs text-gray-dark tabular">
              {item.timestamp}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
