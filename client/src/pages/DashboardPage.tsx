import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { Modal } from "@/components/Modal";

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  client: { id: string; name: string } | null;
  _count: { tasks: number };
}

interface ClientOption {
  id: string;
  name: string;
}

const STATUS_TAG: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Activo", cls: "bg-emerald-50 text-emerald-700" },
  PAUSED: { label: "Pausado", cls: "bg-stone-100 text-stone-500" },
  COMPLETED: { label: "Completado", cls: "bg-blue-50 text-blue-600" },
  ARCHIVED: { label: "Archivado", cls: "bg-stone-100 text-stone-400" },
};

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadProjects = useCallback(() => {
    apiFetch("/projects")
      .then((r) => r.json())
      .then(setProjects)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProjects();
    apiFetch("/clients").then((r) => r.json()).then(setClients);
  }, [loadProjects]);

  async function handleDeleteProject(id: string) {
    setDeletingId(id);
    const res = await apiFetch(`/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
    }
    setDeletingId(null);
    setConfirmDeleteId(null);
  }

  const firstName = user?.name.split(" ")[0];
  const activeCount = projects.filter((p) => p.status === "ACTIVE").length;
  const totalTasks = projects.reduce((s, p) => s + p._count.tasks, 0);

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#1a1a2e]">
          {getGreeting()}, {firstName}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Aquí tienes un resumen de tus proyectos.
        </p>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-fit lg:grid-cols-3 lg:gap-4">
        <StatCard label="Proyectos activos" value={activeCount} accent="bg-amber-400" />
        <StatCard label="Total de tareas" value={totalTasks} accent="bg-violet-400" />
        <StatCard label="Clientes" value={new Set(projects.map((p) => p.client?.id).filter(Boolean)).size} accent="bg-emerald-400" />
      </div>

      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#1a1a2e]">Proyectos</h2>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#16162b] active:scale-[0.97]"
        >
          + Nuevo proyecto
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-amber-400 border-t-transparent" />
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-stone-200 bg-white py-16 text-center">
          <p className="text-base font-medium text-stone-600">Aún no tienes proyectos</p>
          <p className="mt-1 text-sm text-stone-400">
            Crea tu primer proyecto y empieza a organizar tu trabajo.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-stone-200/80 bg-white transition hover:border-stone-300 hover:shadow-sm"
            >
              <div className="absolute left-0 top-0 h-full w-1 rounded-l-xl bg-amber-400 opacity-0 transition-opacity group-hover:opacity-100" />

              <Link to={`/proyecto/${p.id}`} className="block flex-1 p-5 pb-3">
                <h3 className="mb-1 font-semibold text-[#1a1a2e] group-hover:text-amber-600 transition-colors">
                  {p.name}
                </h3>

                {p.description && (
                  <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-stone-500">
                    {p.description}
                  </p>
                )}

                <div className="flex items-center gap-3 text-xs text-stone-400">
                  {p.client && (
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-4 w-4 rounded-full bg-stone-200 text-center text-[9px] font-bold leading-4 text-stone-500">
                        {p.client.name[0]}
                      </span>
                      {p.client.name}
                    </span>
                  )}
                  <span>{p._count.tasks} tarea{p._count.tasks !== 1 ? "s" : ""}</span>
                </div>
              </Link>

              <div className="flex items-center justify-between border-t border-stone-100 px-5 py-2.5">
                <select
                  value={p.status}
                  onChange={async (e) => {
                    const newStatus = e.target.value;
                    setProjects((prev) => prev.map((proj) => proj.id === p.id ? { ...proj, status: newStatus } : proj));
                    await apiFetch(`/projects/${p.id}`, {
                      method: "PUT",
                      body: JSON.stringify({ status: newStatus }),
                    });
                  }}
                  className={`cursor-pointer rounded-full border-0 py-0.5 pl-2 pr-6 text-[11px] font-medium focus:ring-2 focus:ring-amber-100 focus:outline-none ${(STATUS_TAG[p.status] ?? STATUS_TAG.ACTIVE).cls}`}
                >
                  <option value="ACTIVE">Activo</option>
                  <option value="PAUSED">Pausado</option>
                  <option value="COMPLETED">Completado</option>
                  <option value="ARCHIVED">Archivado</option>
                </select>

                <button
                  onClick={() => setConfirmDeleteId(p.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-300 transition hover:bg-red-50 hover:text-red-500"
                  title="Eliminar proyecto"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 4h9M5 4V2.5h4V4M3.5 4v7.5a1 1 0 001 1h5a1 1 0 001-1V4" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <NewProjectModal
        open={showModal}
        clients={clients}
        onClose={() => setShowModal(false)}
        onCreated={() => { setShowModal(false); loadProjects(); }}
      />

      <Modal
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        title="Eliminar proyecto"
      >
        <p className="text-sm text-stone-600">
          Se eliminarán todas las tareas e imágenes asociadas. Esta acción no se puede deshacer.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => setConfirmDeleteId(null)}
            className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-600 transition hover:bg-stone-50"
          >
            Cancelar
          </button>
          <button
            onClick={() => confirmDeleteId && handleDeleteProject(confirmDeleteId)}
            disabled={deletingId !== null}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {deletingId ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="rounded-xl border border-stone-200/80 bg-white p-4">
      <div className="flex items-center gap-2">
        <div className={`h-2 w-2 rounded-full ${accent}`} />
        <span className="text-xs text-stone-400">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-[#1a1a2e]">{value}</p>
    </div>
  );
}

function NewProjectModal({
  open,
  clients,
  onClose,
  onCreated,
}: {
  open: boolean;
  clients: ClientOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const body: Record<string, string> = { name };
    if (description) body.description = description;
    if (clientId) body.clientId = clientId;

    const res = await apiFetch("/projects", {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Error al crear el proyecto");
      setSaving(false);
      return;
    }

    setName("");
    setDescription("");
    setClientId("");
    setSaving(false);
    onCreated();
  }

  return (
    <Modal open={open} onClose={onClose} title="Nuevo proyecto">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Nombre del proyecto *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Rediseño web, App móvil..."
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Descripción</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="¿De qué va este proyecto?"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition resize-none"
          />
        </div>
        {clients.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-stone-600">Cliente (opcional)</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
            >
              <option value="">Sin cliente asignado</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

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
            {saving ? "Creando..." : "Crear proyecto"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
