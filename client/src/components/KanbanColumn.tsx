import { useDroppable } from "@dnd-kit/core";

interface Props {
  id: string;
  title: string;
  emoji: string;
  count: number;
  accentClass: string;
  children: React.ReactNode;
  onAddTask?: () => void;
}

export function KanbanColumn({ id, title, emoji, count, accentClass, children, onAddTask }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl bg-white/60 backdrop-blur-sm border border-stone-200/60 transition ${
        isOver ? "ring-2 ring-amber-300/60 border-amber-300" : ""
      }`}
    >
      <div className="flex items-center gap-2 px-3.5 pt-3.5 pb-2">
        <div className={`h-2 w-2 rounded-full ${accentClass}`} />
        <h3 className="flex-1 text-xs font-semibold text-stone-600">
          <span className="mr-1">{emoji}</span>
          {title}
        </h3>
        <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-stone-400">
          {count}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2 min-h-[100px]">{children}</div>

      {onAddTask && (
        <button
          onClick={onAddTask}
          className="mx-2 mb-2 rounded-lg border border-dashed border-stone-200 py-1.5 text-[11px] font-medium text-stone-400 transition hover:border-stone-300 hover:bg-white hover:text-stone-600"
        >
          + Tarea
        </button>
      )}
    </div>
  );
}
