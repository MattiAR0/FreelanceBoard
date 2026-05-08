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
import { apiFetch, apiUpload } from "@/lib/api";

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
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useState<HTMLInputElement | null>(null);

  const columnName = COLUMNS.find((c) => c.id === status)?.title ?? "";

  function handleFilesSelected(files: FileList | null) {
    if (!files) return;
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    setPendingFiles((prev) => [...prev, ...images].slice(0, 10));
  }

  function removePendingFile(index: number) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  }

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

    let task = await res.json();

    if (pendingFiles.length > 0) {
      const formData = new FormData();
      pendingFiles.forEach((f) => formData.append("images", f));
      const uploadRes = await apiUpload(`/tasks/${task.id}/attachments`, formData);
      if (uploadRes.ok) {
        const attachments = await uploadRes.json();
        task = { ...task, attachments };
      }
    }

    setTitle("");
    setDescription("");
    setLabel("");
    setPendingFiles([]);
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

        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">
            Imágenes {pendingFiles.length > 0 && `(${pendingFiles.length})`}
          </label>

          {pendingFiles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {pendingFiles.map((file, idx) => (
                <div key={idx} className="group relative h-14 w-14 overflow-hidden rounded-lg border border-stone-200">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePendingFile(idx)}
                    className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100 hover:bg-red-500"
                  >
                    <svg width="6" height="6" viewBox="0 0 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M1 1l4 4M5 1l-4 4" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {pendingFiles.length < 10 && (
            <div
              onClick={() => fileInputRef[0]?.click()}
              className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-dashed border-stone-200 bg-stone-50 px-3 py-2.5 transition hover:border-stone-300 hover:bg-stone-100"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-stone-400">
                <rect x="2" y="2" width="12" height="12" rx="1.5" />
                <path d="M2 11l3-3 2.5 2.5L11 7l3 3" />
              </svg>
              <span className="text-xs text-stone-500">Agregar imágenes</span>
              <input
                ref={(el) => { fileInputRef[0] = el; }}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </div>
          )}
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
            {saving
              ? pendingFiles.length > 0 ? "Creando y subiendo..." : "Creando..."
              : "Crear tarea"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
