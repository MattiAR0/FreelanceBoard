import { useState } from "react";
import { Modal } from "./Modal";
import { AttachmentUploader } from "./AttachmentUploader";
import { ImageLightbox } from "./ImageLightbox";
import { apiFetch } from "@/lib/api";
import type { Task, TaskAttachment } from "./KanbanBoard";

const LABEL_OPTIONS = [
  { value: "", label: "Sin etiqueta" },
  { value: "BUG", label: "Bug" },
  { value: "FEATURE", label: "Feature" },
  { value: "IMPROVEMENT", label: "Mejora" },
  { value: "URGENT", label: "Urgente" },
  { value: "DESIGN", label: "Diseño" },
];

interface Props {
  task: Task | null;
  onClose: () => void;
  onUpdated: (task: Task) => void;
}

export function TaskDetailModal({ task, onClose, onUpdated }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [label, setLabel] = useState("");
  const [estimatedDate, setEstimatedDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isOpen = task !== null;

  function syncState(t: Task) {
    setTitle(t.title);
    setDescription(t.description || "");
    setLabel(t.label || "");
    setEstimatedDate(t.estimatedDate ? t.estimatedDate.slice(0, 10) : "");
    setAttachments(t.attachments || []);
    setError("");
  }

  const prevTaskRef = useState<string | null>(null);
  if (task && task.id !== prevTaskRef[0]) {
    prevTaskRef[0] = task.id;
    syncState(task);
  }
  if (!task && prevTaskRef[0] !== null) {
    prevTaskRef[0] = null;
  }

  async function handleSave() {
    if (!task) return;
    setSaving(true);
    setError("");

    const body: Record<string, unknown> = { title };
    body.description = description || undefined;
    body.label = label || null;
    body.estimatedDate = estimatedDate ? new Date(estimatedDate).toISOString() : null;

    const res = await apiFetch(`/tasks/${task.id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Error al guardar");
      setSaving(false);
      return;
    }

    const updated = await res.json();
    setSaving(false);
    onUpdated({ ...updated, attachments });
    onClose();
  }

  function handleUploaded(newAttachments: TaskAttachment[]) {
    const merged = [...attachments, ...newAttachments];
    setAttachments(merged);
    if (task) onUpdated({ ...task, attachments: merged });
  }

  function handleDeleted(attachmentId: string) {
    const filtered = attachments.filter((a) => a.id !== attachmentId);
    setAttachments(filtered);
    if (task) onUpdated({ ...task, attachments: filtered });
  }

  return (
    <>
      <Modal open={isOpen} onClose={onClose} title="Detalle de tarea">
        {task && (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-600">Título</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-600">Descripción</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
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
                <label className="mb-1.5 block text-xs font-medium text-stone-600">Fecha estimada</label>
                <input
                  type="date"
                  value={estimatedDate}
                  onChange={(e) => setEstimatedDate(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
                />
              </div>
            </div>

            <AttachmentUploader
              taskId={task.id}
              attachments={attachments}
              onUploaded={handleUploaded}
              onDeleted={handleDeleted}
              onImageClick={(idx) => setLightboxIndex(idx)}
            />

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
                type="button"
                onClick={handleSave}
                disabled={saving || !title.trim()}
                className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#16162b] disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {lightboxIndex !== null && attachments.length > 0 && (
        <ImageLightbox
          images={attachments}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
}
