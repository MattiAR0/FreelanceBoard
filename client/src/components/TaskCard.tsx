import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "./KanbanBoard";

const LABEL_STYLES: Record<string, { bg: string; dot: string }> = {
  BUG: { bg: "bg-red-50", dot: "bg-red-400" },
  FEATURE: { bg: "bg-violet-50", dot: "bg-violet-400" },
  IMPROVEMENT: { bg: "bg-sky-50", dot: "bg-sky-400" },
  URGENT: { bg: "bg-orange-50", dot: "bg-orange-400" },
  DESIGN: { bg: "bg-pink-50", dot: "bg-pink-400" },
};

const LABEL_NAMES: Record<string, string> = {
  BUG: "Bug",
  FEATURE: "Feature",
  IMPROVEMENT: "Mejora",
  URGENT: "Urgente",
  DESIGN: "Diseño",
};

interface Props {
  task: Task;
  isOverlay?: boolean;
  onTaskClick?: () => void;
}

export function TaskCard({ task, isOverlay, onTaskClick }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const labelStyle = task.label ? LABEL_STYLES[task.label] : null;
  const attachments = task.attachments || [];
  const firstThumb = attachments.length > 0 ? attachments[0] : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`group/card relative cursor-grab select-none rounded-lg border bg-white transition overflow-hidden ${
        isDragging
          ? "border-amber-300 opacity-40"
          : "border-stone-150 hover:border-stone-300"
      } ${isOverlay ? "rotate-[2deg] shadow-lg shadow-stone-200/80 border-amber-300" : "shadow-none"}`}
    >
      {onTaskClick && !isOverlay && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); onTaskClick(); }}
          className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-md bg-white/80 text-stone-400 opacity-0 shadow-sm backdrop-blur-sm transition hover:bg-white hover:text-stone-700 group-hover/card:opacity-100"
          title="Ver detalle / adjuntar imágenes"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 1.5l2 2M1.5 8.5l-.5 2.5 2.5-.5 7-7-2-2-7 7z" />
          </svg>
        </button>
      )}
      {firstThumb && (
        <div className="h-24 w-full bg-stone-100">
          <img
            src={firstThumb.thumbnailUrl}
            alt={firstThumb.originalName}
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div className="px-3 py-2.5">
      <p className="text-[13px] font-medium leading-snug text-stone-800">{task.title}</p>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-stone-400">
          {task.description}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {task.suggestedByClient && (
          <span
            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
            title="Esta tarea fue sugerida por el cliente"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 1v2M5 7v2M1 5h2M7 5h2M2.2 2.2l1.4 1.4M6.4 6.4l1.4 1.4M2.2 7.8l1.4-1.4M6.4 3.6l1.4-1.4" />
            </svg>
            Sugerida
          </span>
        )}
        {labelStyle && (
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-stone-600 ${labelStyle.bg}`}>
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${labelStyle.dot}`} />
            {LABEL_NAMES[task.label!] ?? task.label}
          </span>
        )}
        {task.estimatedDate && (
          <span className="text-[10px] text-stone-400">
            {new Date(task.estimatedDate).toLocaleDateString("es-ES", {
              day: "numeric",
              month: "short",
            })}
          </span>
        )}
        {attachments.length > 0 && (
          <span className="inline-flex items-center gap-0.5 text-[10px] text-stone-400">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 5.2L5.2 8a2 2 0 01-2.8-2.8L5.6 2a1.3 1.3 0 011.9 1.9L4.3 7.1a.7.7 0 01-1-1L6 3.5" />
            </svg>
            {attachments.length}
          </span>
        )}
      </div>
      </div>
    </div>
  );
}
