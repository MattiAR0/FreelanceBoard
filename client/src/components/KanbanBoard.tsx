import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";
import { TaskDetailModal } from "./TaskDetailModal";
import { Modal } from "./Modal";
import { apiFetch } from "@/lib/api";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

export interface TaskAttachment {
  id: string;
  url: string;
  thumbnailUrl: string;
  originalName: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  order: number;
  label: string | null;
  estimatedDate: string | null;
  suggestedByClient?: boolean;
  attachments?: TaskAttachment[];
}

interface Props {
  projectId: string;
  tasks: Task[];
  onReorder: (tasks: { id: string; status: string; order: number }[]) => void;
  onTaskCreated: (task: Task) => void;
}

const COLUMNS: { id: TaskStatus; title: string; emoji: string }[] = [
  { id: "TODO", title: "Por hacer", emoji: "📋" },
  { id: "IN_PROGRESS", title: "En progreso", emoji: "🔨" },
  { id: "IN_REVIEW", title: "En revisión", emoji: "👀" },
  { id: "DONE", title: "Entregado", emoji: "✅" },
];

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  TODO: "bg-stone-300",
  IN_PROGRESS: "bg-blue-400",
  IN_REVIEW: "bg-amber-400",
  DONE: "bg-emerald-400",
};

const LABEL_OPTIONS = [
  { value: "", label: "Sin etiqueta" },
  { value: "BUG", label: "Bug" },
  { value: "FEATURE", label: "Feature" },
  { value: "IMPROVEMENT", label: "Mejora" },
  { value: "URGENT", label: "Urgente" },
  { value: "DESIGN", label: "Diseño" },
];

export function KanbanBoard({ projectId, tasks: initialTasks, onReorder, onTaskCreated }: Props) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [addingTo, setAddingTo] = useState<TaskStatus | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  function getColumnTasks(status: TaskStatus) {
    return tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);
  }

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;
    const activeTaskItem = tasks.find((t) => t.id === activeId);
    if (!activeTaskItem) return;

    const overColumn = COLUMNS.find((c) => c.id === overId);
    if (overColumn) {
      if (activeTaskItem.status !== overColumn.id) {
        setTasks((prev) =>
          prev.map((t) => (t.id === activeId ? { ...t, status: overColumn.id } : t)),
        );
      }
      return;
    }

    const overTask = tasks.find((t) => t.id === overId);
    if (overTask && activeTaskItem.status !== overTask.status) {
      setTasks((prev) =>
        prev.map((t) => (t.id === activeId ? { ...t, status: overTask.status } : t)),
      );
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    setTasks((prev) => {
      const updated = [...prev];
      const activeItem = updated.find((t) => t.id === activeId);
      if (!activeItem) return prev;

      const columnTasks = updated
        .filter((t) => t.status === activeItem.status && t.id !== activeId)
        .sort((a, b) => a.order - b.order);

      const overIndex = columnTasks.findIndex((t) => t.id === overId);
      const insertAt = overIndex >= 0 ? overIndex : columnTasks.length;
      columnTasks.splice(insertAt, 0, activeItem);

      const reordered = columnTasks.map((t, i) => ({ ...t, order: i }));
      const otherTasks = updated.filter((t) => t.status !== activeItem.status);

      onReorder(reordered.map((t) => ({ id: t.id, status: t.status, order: t.order })));
      return [...otherTasks, ...reordered];
    });
  }

  function handleTaskAdded(task: Task) {
    setTasks((prev) => [...prev, task]);
    onTaskCreated(task);
    setAddingTo(null);
  }

  function handleTaskUpdated(updated: Task) {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLUMNS.map((col) => {
            const columnTasks = getColumnTasks(col.id);
            return (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                emoji={col.emoji}
                count={columnTasks.length}
                accentClass={COLUMN_ACCENT[col.id]}
                onAddTask={() => setAddingTo(col.id)}
              >
                <SortableContext
                  items={columnTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {columnTasks.map((task) => (
                    <TaskCard key={task.id} task={task} onTaskClick={() => setDetailTask(task)} />
                  ))}
                </SortableContext>
              </KanbanColumn>
            );
          })}
        </div>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

      <NewTaskModal
        open={addingTo !== null}
        status={addingTo}
        projectId={projectId}
        onClose={() => setAddingTo(null)}
        onCreated={handleTaskAdded}
      />

      <TaskDetailModal
        task={detailTask}
        onClose={() => setDetailTask(null)}
        onUpdated={handleTaskUpdated}
      />
    </>
  );
}

function NewTaskModal({
  open,
  status,
  projectId,
  onClose,
  onCreated,
}: {
  open: boolean;
  status: TaskStatus | null;
  projectId: string;
  onClose: () => void;
  onCreated: (task: Task) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const columnName = COLUMNS.find((c) => c.id === status)?.title ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const body: Record<string, unknown> = {
      title,
      projectId,
      status: status || "TODO",
    };
    if (description) body.description = description;
    if (label) body.label = label;

    const res = await apiFetch("/tasks", {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Error al crear la tarea");
      setSaving(false);
      return;
    }

    const task = await res.json();
    setTitle("");
    setDescription("");
    setLabel("");
    setSaving(false);
    onCreated(task);
  }

  return (
    <Modal open={open} onClose={onClose} title={`Nueva tarea en "${columnName}"`}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Título *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="¿Qué hay que hacer?"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Descripción</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Detalles adicionales..."
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition resize-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Etiqueta</label>
          <select
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          >
            {LABEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-600 transition hover:bg-stone-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#16162b] disabled:opacity-50"
          >
            {saving ? "Creando..." : "Crear tarea"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
