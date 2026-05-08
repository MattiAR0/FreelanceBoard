import { useState, useRef, useCallback } from "react";
import { apiUpload, apiFetch } from "@/lib/api";
import type { TaskAttachment } from "./KanbanBoard";

interface Props {
  taskId: string;
  attachments: TaskAttachment[];
  onUploaded: (newAttachments: TaskAttachment[]) => void;
  onDeleted: (attachmentId: string) => void;
  onImageClick?: (index: number) => void;
}

export function AttachmentUploader({ taskId, attachments, onUploaded, onDeleted, onImageClick }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      setError("Solo se permiten archivos de imagen");
      return;
    }

    setUploading(true);
    setError("");

    const formData = new FormData();
    imageFiles.forEach((f) => formData.append("images", f));

    try {
      const res = await apiUpload(`/tasks/${taskId}/attachments`, formData);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Error al subir imágenes");
        return;
      }
      const newAttachments: TaskAttachment[] = await res.json();
      onUploaded(newAttachments);
    } catch {
      setError("Error de conexión al subir imágenes");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [taskId, onUploaded]);

  async function handleDelete(attachmentId: string) {
    setDeletingId(attachmentId);
    try {
      const res = await apiFetch(`/tasks/${taskId}/attachments/${attachmentId}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted(attachmentId);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Error al eliminar");
      }
    } catch {
      setError("Error de conexión al eliminar");
    } finally {
      setDeletingId(null);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-stone-600">
        Imágenes {attachments.length > 0 && `(${attachments.length}/10)`}
      </label>

      {attachments.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {attachments.map((att, idx) => (
            <div key={att.id} className="group relative aspect-square overflow-hidden rounded-lg border border-stone-200">
              <img
                src={att.thumbnailUrl}
                alt={att.originalName}
                className="h-full w-full cursor-pointer object-cover transition group-hover:brightness-90"
                onClick={() => onImageClick?.(idx)}
              />
              <button
                onClick={() => handleDelete(att.id)}
                disabled={deletingId === att.id}
                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100 hover:bg-red-500 disabled:opacity-50"
              >
                {deletingId === att.id ? (
                  <div className="h-3 w-3 animate-spin rounded-full border border-white/60 border-t-white" />
                ) : (
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M1 1l6 6M7 1l-6 6" />
                  </svg>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {attachments.length < 10 && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-4 transition ${
            dragOver
              ? "border-amber-400 bg-amber-50"
              : "border-stone-200 bg-stone-50 hover:border-stone-300 hover:bg-stone-100"
          } ${uploading ? "pointer-events-none opacity-60" : ""}`}
        >
          {uploading ? (
            <>
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
              <span className="text-xs text-stone-500">Subiendo...</span>
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-stone-400">
                <path d="M3 14l4-4 3 3 4-5 3 3" />
                <rect x="2" y="2" width="16" height="16" rx="2" />
              </svg>
              <span className="text-xs text-stone-500">
                Arrastra imágenes o haz click para seleccionar
              </span>
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
