import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { PhoneInput } from "@/components/PhoneInput";

interface Client {
  id: string;
  name: string;
  email: string | null;
  company: string | null;
  phone: string | null;
  token: string;
  hasAccount: boolean;
  projects: { id: string; name: string; status: string }[];
}

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [inviting, setInviting] = useState<Client | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadClients = useCallback(() => {
    apiFetch("/clients")
      .then((r) => r.json())
      .then(setClients)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este cliente? Se desvinculará de sus proyectos.")) return;
    await apiFetch(`/clients/${id}`, { method: "DELETE" });
    loadClients();
  }

  function handleCopyLink(client: Client) {
    const url = `${window.location.origin}/cliente/${client.token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(client.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#1a1a2e]">Clientes</h1>
        <p className="mt-1 text-sm text-stone-500">
          Gestiona tus clientes y comparte con ellos el portal de seguimiento.
        </p>
      </div>

      <div className="mb-5 flex items-center justify-end">
        <button
          onClick={() => { setEditing(null); setShowModal(true); }}
          className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#16162b] active:scale-[0.97]"
        >
          + Nuevo cliente
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-amber-400 border-t-transparent" />
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-stone-200 bg-white py-16 text-center">
          <p className="text-base font-medium text-stone-600">Sin clientes aún</p>
          <p className="mt-1 text-sm text-stone-400">
            Añade tu primer cliente para asignarle proyectos.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map((c) => (
            <div
              key={c.id}
              className="flex flex-col gap-3 rounded-xl border border-stone-200/80 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-sm font-bold text-amber-600">
                  {c.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[#1a1a2e] truncate">{c.name}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-400">
                    {c.company && <span>{c.company}</span>}
                    {c.email && <span>{c.email}</span>}
                    {c.phone && <span>{c.phone}</span>}
                  </div>
                  {c.projects.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {c.projects.map((p) => (
                        <span key={p.id} className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                          {p.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {c.hasAccount ? (
                  <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-600">
                    Tiene acceso
                  </span>
                ) : (
                  <button
                    onClick={() => setInviting(c)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700 transition hover:bg-amber-100"
                  >
                    Dar acceso
                  </button>
                )}
                <button
                  onClick={() => handleCopyLink(c)}
                  className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                    copiedId === c.id
                      ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                      : "border-stone-200 text-stone-500 hover:bg-stone-50"
                  }`}
                  title="Copiar enlace público del cliente"
                >
                  {copiedId === c.id ? "¡Copiado!" : "Enlace público"}
                </button>
                <button
                  onClick={() => { setEditing(c); setShowModal(true); }}
                  className="rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-medium text-stone-500 transition hover:bg-stone-50"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-medium text-red-400 transition hover:border-red-200 hover:bg-red-50"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ClientFormModal
        open={showModal}
        client={editing}
        onClose={() => { setShowModal(false); setEditing(null); }}
        onSaved={() => { setShowModal(false); setEditing(null); loadClients(); }}
      />

      <InviteModal
        open={inviting !== null}
        client={inviting}
        onClose={() => setInviting(null)}
        onInvited={() => { setInviting(null); loadClients(); }}
      />
    </div>
  );
}

function ClientFormModal({
  open,
  client,
  onClose,
  onSaved,
}: {
  open: boolean;
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneValid, setPhoneValid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setName(client?.name ?? "");
      setEmail(client?.email ?? "");
      setCompany(client?.company ?? "");
      setPhone(client?.phone ?? "");
      setPhoneValid(true);
      setError("");
    }
  }, [open, client]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (phone && !phoneValid) {
      setError("El teléfono no es válido para el país seleccionado.");
      return;
    }

    setSaving(true);
    setError("");

    const body: Record<string, string> = { name };
    if (email) body.email = email;
    if (company) body.company = company;
    if (phone) body.phone = phone;

    const url = client ? `/clients/${client.id}` : "/clients";
    const method = client ? "PUT" : "POST";

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Error al guardar");
      setSaving(false);
      return;
    }

    setSaving(false);
    onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title={client ? "Editar cliente" : "Nuevo cliente"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Nombre *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del cliente o empresa"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contacto@empresa.com"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-stone-600">Empresa</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Nombre de la empresa"
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-stone-600">Teléfono</label>
            <PhoneInput
              value={phone}
              onChange={(val, valid) => {
                setPhone(val);
                setPhoneValid(valid);
              }}
            />
          </div>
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
            {saving ? "Guardando..." : client ? "Guardar cambios" : "Crear cliente"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InviteModal({
  open,
  client,
  onClose,
  onInvited,
}: {
  open: boolean;
  client: Client | null;
  onClose: () => void;
  onInvited: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && client) {
      setEmail(client.email ?? "");
      setPassword("");
      setError("");
    }
  }, [open, client]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!client) return;
    setSaving(true);
    setError("");

    const res = await apiFetch(`/clients/${client.id}/invite`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Error al crear acceso");
      setSaving(false);
      return;
    }

    setSaving(false);
    onInvited();
  }

  return (
    <Modal open={open} onClose={onClose} title={`Dar acceso a ${client?.name ?? "cliente"}`}>
      <p className="mb-4 text-sm text-stone-500">
        Crea credenciales para que tu cliente pueda entrar al portal
        y ver el progreso de sus proyectos.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Email del cliente *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@empresa.com"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-stone-600">Contraseña temporal *</label>
          <input
            type="text"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition font-mono"
          />
          <p className="mt-1 text-[11px] text-stone-400">Comparte estas credenciales con tu cliente por email o mensaje.</p>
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
            {saving ? "Creando..." : "Crear acceso"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
