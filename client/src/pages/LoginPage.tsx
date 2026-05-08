import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

type Tab = "freelancer" | "client";

export function LoginPage() {
  const { login, loginAsClient, register } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("freelancer");
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (tab === "client") {
        await loginAsClient(email, password);
        navigate("/portal");
      } else if (isRegister) {
        await register(email, password, name);
        navigate("/dashboard");
      } else {
        await login(email, password);
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function switchTab(newTab: Tab) {
    setTab(newTab);
    setIsRegister(false);
    setError("");
  }

  return (
    <div className="flex min-h-screen">
      {/* Panel izquierdo — branding */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-[#1a1a2e] p-10 text-white">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            freelance<span className="text-amber-400">board</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">tu espacio de trabajo</p>
        </div>

        <div className="space-y-6">
          <blockquote className="border-l-2 border-amber-400/50 pl-4">
            <p className="text-lg leading-relaxed text-slate-300">
              {tab === "client"
                ? "Puedo ver cómo avanza mi proyecto sin molestar al equipo. Es transparencia total."
                : "Dejé de perder tiempo con hojas de cálculo. Ahora mis clientes ven el progreso en tiempo real y yo me enfoco en lo que importa."}
            </p>
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/20 text-sm font-bold text-amber-400">
              {tab === "client" ? "AC" : "MR"}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-200">
                {tab === "client" ? "Ana Castro" : "Marina Reyes"}
              </p>
              <p className="text-xs text-slate-500">
                {tab === "client" ? "CEO, Acme Corp" : "Diseñadora UX freelance"}
              </p>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-600">
          &copy; {new Date().getFullYear()} freelanceboard — hecho por freelancers, para freelancers.
        </p>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex flex-1 items-center justify-center bg-[#f8f7f4] px-6">
        <div className="w-full max-w-sm">
          {/* Logo mobile */}
          <div className="mb-8 lg:hidden">
            <h1 className="text-2xl font-bold tracking-tight text-[#1a1a2e]">
              freelance<span className="text-amber-500">board</span>
            </h1>
          </div>

          {/* Tabs */}
          <div className="mb-6 flex rounded-lg bg-stone-200/60 p-0.5">
            <button
              onClick={() => switchTab("freelancer")}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition ${
                tab === "freelancer"
                  ? "bg-white text-[#1a1a2e] shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              }`}
            >
              Freelancer
            </button>
            <button
              onClick={() => switchTab("client")}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition ${
                tab === "client"
                  ? "bg-white text-[#1a1a2e] shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              }`}
            >
              Soy cliente
            </button>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-[#1a1a2e]">
              {tab === "client"
                ? "Portal de cliente"
                : isRegister
                  ? "Crea tu cuenta"
                  : "Bienvenido de vuelta"}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {tab === "client"
                ? "Accede para ver el progreso de tus proyectos."
                : isRegister
                  ? "Empieza a organizar tus proyectos en minutos."
                  : "Entra a tu tablero y retoma donde lo dejaste."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "freelancer" && isRegister && (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-stone-600">
                  Tu nombre
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cómo te llamas"
                  className="w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-stone-600">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-stone-600">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === "client" ? "Tu contraseña" : "Mínimo 6 caracteres"}
                className="w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none transition"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#1a1a2e] py-2.5 text-sm font-medium text-white transition hover:bg-[#16162b] active:scale-[0.98] disabled:opacity-50"
            >
              {loading
                ? "Un momento..."
                : tab === "client"
                  ? "Ver mis proyectos"
                  : isRegister
                    ? "Crear mi cuenta"
                    : "Entrar a mi tablero"}
            </button>
          </form>

          {tab === "freelancer" && (
            <p className="mt-8 text-center text-sm text-stone-500">
              {isRegister ? "¿Ya tienes cuenta?" : "¿Primera vez aquí?"}{" "}
              <button
                type="button"
                onClick={() => { setIsRegister(!isRegister); setError(""); }}
                className="font-medium text-[#1a1a2e] underline decoration-amber-400 decoration-2 underline-offset-2 hover:text-amber-600 transition-colors"
              >
                {isRegister ? "Inicia sesión" : "Crea tu cuenta"}
              </button>
            </p>
          )}

          {tab === "client" && (
            <p className="mt-8 text-center text-sm text-stone-400">
              Tu freelancer te proporcionará las credenciales de acceso.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
