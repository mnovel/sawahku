import { Link } from "react-router-dom";
import { LayoutDashboard, LogIn, PhoneCall } from "lucide-react";
import { ROUTES } from "../../routes";
import { pb } from "../../lib/pb";
import { useAuth } from "../../contexts/AuthContext";
import type { SettingApp } from "../../types";

interface Props {
  setting: SettingApp | null;
}

/** Header publik yang dipakai halaman beranda dan halaman detail lahan. */
export default function PublicHeader({ setting }: Props) {
  const { user } = useAuth();

  const logoUrl = setting?.logo
    ? pb.files.getURL(setting as any, setting.logo)
    : "/favicon.svg";

  const waLink = setting?.nomor_wa
    ? `https://wa.me/${setting.nomor_wa.replace(/\D/g, "")}?text=${encodeURIComponent(
        "Halo, saya tertarik dengan informasi lahan sawah.",
      )}`
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:h-20 sm:gap-4 sm:px-6">
        <Link
          to={ROUTES.HOME}
          aria-label={`Beranda ${setting?.nama_aplikasi || "SawahKu"}`}
          className="flex min-w-0 items-center gap-2 sm:gap-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-1.5 shadow-sm sm:h-11 sm:w-11 sm:rounded-2xl sm:p-2">
            <img src={logoUrl} alt="Logo" className="h-full w-full object-contain" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-black leading-none tracking-tight text-slate-900 sm:text-lg md:text-xl">
              {setting?.nama_aplikasi || "SawahKu"}
            </span>
            <span className="mt-0.5 hidden max-w-[220px] truncate text-[9px] font-bold uppercase tracking-widest text-emerald-600 sm:block md:mt-1 md:max-w-none md:text-[10px]">
              {setting?.deskripsi_singkat ||
                "Portal Penyewaan Sawah Pribadi di Pasuruan"}
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex"
        >
          <Link to={ROUTES.HOME} className="transition-colors hover:text-emerald-600">
            Beranda
          </Link>
          <a href="/#lahan" className="transition-colors hover:text-emerald-600">
            Lahan Sawah
          </a>
          <a href="/#keunggulan" className="transition-colors hover:text-emerald-600">
            Keunggulan
          </a>
          <a href="/#faq" className="transition-colors hover:text-emerald-600">
            FAQ
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {waLink && (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[10px] font-bold text-emerald-700 transition-all hover:bg-emerald-100 sm:gap-2 sm:rounded-xl sm:px-4 sm:text-xs md:py-2.5"
            >
              <PhoneCall size={14} className="shrink-0" />
              <span>Hubungi Pengelola</span>
            </a>
          )}

          {user ? (
            <Link
              to={ROUTES.ADMIN.DASHBOARD}
              aria-label="Dashboard"
              className="inline-flex h-9 w-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-0 py-2 text-[11px] font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 sm:h-auto sm:w-auto sm:rounded-xl sm:px-4 sm:text-xs md:px-5 md:py-2.5"
            >
              <LayoutDashboard size={16} className="shrink-0" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          ) : (
            <Link
              to={ROUTES.LOGIN}
              aria-label="Login"
              className="inline-flex h-9 w-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-0 py-2 text-[11px] font-bold text-white shadow-md transition-all hover:bg-slate-800 sm:h-auto sm:w-auto sm:rounded-xl sm:px-4 sm:text-xs md:px-5 md:py-2.5"
            >
              <LogIn size={16} className="shrink-0" />
              <span className="hidden sm:inline">Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
