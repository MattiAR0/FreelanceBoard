import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Modal } from "@/components/Modal";
import { ImageLightbox } from "@/components/ImageLightbox";

interface PortalAttachment {
  id: string;
  url: string;
  thumbnailUrl: string;
  originalName: string;
}

interface PortalTask {
  id: string;
  title: string;
  description: string | null;
  status: string;
  label: string | null;
  estimatedDate: string | null;
  order: number;
  suggestedByClient?: boolean;
  attachments?: PortalAttachment[];
}

interface PortalProject {
  id: string;
  name: string;
  description: string | null;
  status: string;
  tasks: PortalTask[];
  user: { name: string };
}

const STATUS_CONFIG: Record<string, { label: string; dot: string; bg: string }> = {
  TODO: { label: "Por hacer", dot: "bg-stone-300", bg: "bg-stone-50 text-stone-600" },
  IN_PROGRESS: { label: "En progreso", dot: "bg-blue-400", bg: "bg-blue-50 text-blue-700" },
  IN_REVIEW: { label: "En revisión", dot: "bg-amber-400", bg: "bg-amber-50 text-amber-700" },
  DONE: { label: "Entregado", dot: "bg-emerald-400", bg: "bg-emerald-50 text-emerald-700" },
};

const STATUS_ORDER = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];

export function ClientPortalPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<PortalProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [suggestingProject, setSuggestingProject] = useState<PortalProject | null>(null);
  const [lightboxImages, setLightboxImages] = useState<PortalAttachment[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadProjects = useCallback(() => {
    apiFetch("/portal/projects")
      .then((r) => r.json())
      .then(setProjects)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const totalTasks = projects.reduce((s, p) => s + p.tasks.length, 0);
  const doneTasks = projects.reduce(
    (s, p) => s + p.tasks.filter((t) => t.status === "DONE").length,
    0,
  );
  const globalProgress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-amber-400 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-semibold text-[#1a1a2e]">
          Hola, {user?.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Aquí puedes ver el avance de tus proyectos en tiempo real.
        </p>
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-stone-200/80 bg-white p-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-violet-400" />
            <span className="text-xs text-stone-400">Proyectos</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1a1a2e]">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-white p-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="text-xs text-stone-400">Tareas totales</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1a1a2e]">{totalTasks}</p>
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-white p-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs text-stone-400">Progreso global</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1a1a2e]">{globalProgress}%</p>
        </div>
      </div>

      {/* Projects */}
      {projects.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-stone-200 bg-white py-14 text-center">
          <p className="text-stone-500">No tienes proyectos asignados todavía.</p>
        </div>
      ) : (
        projects.map((project) => {
          const doneCount = project.tasks.filter((t) => t.status === "DONE").length;
          const total = project.tasks.length;
          const progress = total > 0 ? Math.round((doneCount / total) * 100) : 0;

          const tasksByStatus = STATUS_ORDER.map((status) => ({
            status,
            config: STATUS_CONFIG[status],
            tasks: project.tasks
              .filter((t) => t.status === status)
              .sort((a, b) => a.order - b.order),
          })).filter((g) => g.tasks.length > 0);

          return (
            <div key={project.id} className="rounded-xl border border-stone-200/80 bg-white overflow-hidden">
              <div className="px-6 pt-5 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#1a1a2e]">{project.name}</h2>
                    {project.description && (
                      <p className="mt-1 text-sm text-stone-500">{project.description}</p>
                    )}
                    <p className="mt-1 text-xs text-stone-400">
                      Gestionado por <span className="font-medium text-stone-500">{project.user.name}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-2xl font-bold text-[#1a1a2e]">{progress}%</span>
                    <p className="text-[11px] text-stone-400">{doneCount} de {total}</p>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                {/* Mini kanban summary */}
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {STATUS_ORDER.map((status) => {
                      const count = project.tasks.filter((t) => t.status === status).length;
                      const cfg = STATUS_CONFIG[status];
                      return (
                        <div key={status} className="flex items-center gap-1">
                          <div className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                          <span className="text-[10px] text-stone-400">
                            {count} {cfg.label.toLowerCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setSuggestingProject(project)}
                    className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700 transition hover:bg-amber-100 active:scale-[0.97]"
                  >
                    + Sugerir tarea
                  </button>
                </div>
              </div>

              <div className="border-t border-stone-100 divide-y divide-stone-50">
                {tasksByStatus.map((group) => (
                  <div key={group.status}>
                    <div className="flex items-center gap-2 px-6 pt-3 pb-1">
                      <div className={`h-1.5 w-1.5 rounded-full ${group.config.dot}`} />
                      <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                        {group.config.label}
                      </span>
                    </div>
                    {group.tasks.map((task) => (
                      <div key={task.id} className="px-6 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {task.status === "DONE" ? (
                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0 text-emerald-400">
                                <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M4.5 7l2 2 3-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : (
                              <div className={`h-2 w-2 shrink-0 rounded-full ${group.config.dot}`} />
                            )}
                            <span className={`truncate text-sm ${task.status === "DONE" ? "text-stone-400 line-through" : "text-stone-700"}`}>
                              {task.title}
                            </span>
                            {task.suggestedByClient && (
                              <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">
                                Sugerida
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {task.estimatedDate && (
                              <span className="text-[11px] text-stone-400">
                                {new Date(task.estimatedDate).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
                              </span>
                            )}
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_CONFIG[task.status]?.bg || ""}`}>
                              {STATUS_CONFIG[task.status]?.label || task.status}
                            </span>
                          </div>
                        </div>
                        {task.attachments && task.attachments.length > 0 && (
                          <div className="mt-2 ml-6 flex gap-1.5 overflow-x-auto pb-1">
                            {task.attachments.map((att, idx) => (
                              <img
                                key={att.id}
                                src={att.thumbnailUrl}
                                alt={att.originalName}
                                className="h-12 w-12 shrink-0 cursor-pointer rounded-md border border-stone-200 object-cover transition hover:border-amber-300 hover:shadow-sm"
                                onClick={() => {
                                  setLightboxImages(task.attachments!);
                                  setLightboxIndex(idx);
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}

      <SuggestTaskModal
        project={suggestingProject}
        onClose={() => setSuggestingProject(null)}
        onCreated={() => {
          setSuggestingProject(null);
          loadProjects();
        }}
      />

      {lightboxIndex !== null && lightboxImages.length > 0 && (
        <ImageLightbox
          images={lightboxImages}
          currentIndex={lightboxIndex}
          onClose={() => { setLightboxIndex(null); setLightboxImages([]); }}
          onNavigate={setLightboxIndex}
        />
      )}
    </div>
  );
}

function SuggestTaskModal({
  project,
  onClose,
  onCreated,
}: {
  project: PortalProject | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (project) {
      setTitle("");
      setDescription("");
      setError("");
    }
  }, [project]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSaving(true);
    setError("");

    const body: Record<string, string> = { title };
    if (description) body.description = description;

    const res = await apiFetch(`/portal/projects/${project.id}/tasks`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "No se pudo enviar la sugerencia");
      setSaving(false);
      return;
    }

    setSaving(false);
    onCreated();
  }

  return (
    <Modal open={project !== null} onClose={onClose} title={`Sugerir tarea en "${project?.name ?? ""}"`}>
      <p className="mb-4 text-sm text-stone-500">
        Tu sugerencia se añadirá al tablero del freelancer, marcada como sugerida por ti.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Título *</label>
          <input
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="¿Qué te gustaría que se haga?"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Descripción</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Contexto, detalles o criterios de aceptación..."
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition resize-none"
          />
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
            disabled={saving || !title.trim()}
            className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#16162b] disabled:opacity-50"
          >
            {saving ? "Enviando..." : "Enviar sugerencia"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
