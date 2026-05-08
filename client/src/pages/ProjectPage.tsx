import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { KanbanBoard } from "@/components/KanbanBoard";
import type { Task } from "@/components/KanbanBoard";

interface Project {
  id: string;
  name: string;
  description: string | null;
  client: { id: string; name: string } | null;
  tasks: Task[];
}

export function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProject = useCallback(() => {
    apiFetch(`/projects/${id}`)
      .then((r) => r.json())
      .then(setProject)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  async function handleReorder(tasks: { id: string; status: string; order: number }[]) {
    await apiFetch("/tasks/reorder/batch", {
      method: "PUT",
      body: JSON.stringify({ tasks }),
    });
  }

  function handleTaskCreated(task: Task) {
    setProject((prev) =>
      prev ? { ...prev, tasks: [...prev.tasks, task] } : prev,
    );
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-amber-400 border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <p className="text-stone-500">No encontré ese proyecto.</p>
        <Link to="/dashboard" className="text-sm font-medium text-amber-600 hover:underline">
          Volver al dashboard
        </Link>
      </div>
    );
  }

  const doneCount = project.tasks.filter((t) => t.status === "DONE").length;
  const progress = project.tasks.length > 0
    ? Math.round((doneCount / project.tasks.length) * 100)
    : 0;

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Link
            to="/dashboard"
            className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-400 transition hover:border-stone-300 hover:text-stone-600"
            aria-label="Volver"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8.5 3L4.5 7l4 4" />
            </svg>
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-[#1a1a2e]">{project.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-500">
              {project.description && <span>{project.description}</span>}
              {project.client && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">
                  <span className="inline-block h-3 w-3 rounded-full bg-stone-300 text-center text-[8px] font-bold leading-3 text-white">
                    {project.client.name[0]}
                  </span>
                  {project.client.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-stone-200/80 bg-white px-4 py-2.5">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums text-stone-600">{progress}%</span>
          <span className="text-xs text-stone-400">
            {doneCount}/{project.tasks.length} tareas
          </span>
        </div>
      </div>

      <KanbanBoard
        projectId={project.id}
        tasks={project.tasks}
        onReorder={handleReorder}
        onTaskCreated={handleTaskCreated}
      />
    </div>
  );
}
