import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = user?.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4]">
      <header className="border-b border-stone-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold tracking-tight text-[#1a1a2e]">
              freelance<span className="text-amber-400">board</span>
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600 uppercase tracking-wider">
              Portal cliente
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/15 text-xs font-bold text-amber-600">
                {initials}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-stone-700">{user?.name}</p>
                {user?.company && (
                  <p className="text-[11px] text-stone-400">{user.company}</p>
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs text-stone-500 transition hover:bg-stone-50"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
