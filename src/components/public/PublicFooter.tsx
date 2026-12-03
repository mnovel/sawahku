import { MapPin, PhoneCall } from "lucide-react";
import { pb } from "../../lib/pb";
import type { SettingApp } from "../../types";

interface Props {
  setting: SettingApp | null;
}

const currentYear = new Date().getFullYear();

/** Footer publik yang dipakai halaman beranda dan halaman detail lahan. */
export default function PublicFooter({ setting }: Props) {
  const logoUrl = setting?.logo
    ? pb.files.getURL(setting as any, setting.logo)
    : "/favicon.svg";

  const description =
    setting?.deskripsi ||
    "Informasi dan pengelolaan sewa lahan sawah produktif milik pribadi di wilayah Pasuruan. Transparan, lengkap dengan rincian luas, legalitas sertifikat, dan peta lokasi.";

  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-900 pb-8 pt-12 text-xs text-slate-400">
      <div className="mx-auto mb-8 grid max-w-7xl grid-cols-1 items-start justify-between gap-10 px-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-2 shadow-md">
              <img src={logoUrl} alt="Logo" className="h-full w-full object-contain" />
            </div>
            <span className="text-base font-black tracking-tight text-white">
              {setting?.nama_aplikasi || "SAWAHKU"}
            </span>
          </div>
          <p className="font-semibold text-slate-200">
            {setting?.deskripsi_singkat ||
              "Portal Penyewaan Sawah Pribadi di Pasuruan"}
          </p>
          <p className="max-w-sm text-xs font-normal leading-relaxed text-slate-400">
            {description}
          </p>
        </div>

        <div className="space-y-2.5 text-left">
          <p className="text-sm font-bold tracking-wide text-white">Kontak</p>
          <p className="font-semibold text-slate-200">
            Dikelola oleh {setting?.nama_pengelola || "-"}
          </p>
          {setting?.alamat && (
            <p className="flex items-start gap-2 text-slate-400">
              <MapPin size={16} className="mt-0.5 shrink-0 text-emerald-500" />
              <span>{setting.alamat}</span>
            </p>
          )}
          {setting?.nomor_wa && (
            <p className="flex items-center gap-2 text-slate-400">
              <PhoneCall size={16} className="shrink-0 text-emerald-500" />
              <a
                href={`https://wa.me/${setting.nomor_wa.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-slate-300 transition-colors hover:text-emerald-400"
              >
                {setting.nomor_wa}
              </a>
            </p>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-bold tracking-wide text-white">
            Alamat Pemilik
          </p>
          <div className="h-36 w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-800 shadow-sm">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d247.14004364199275!2d112.89650515989406!3d-7.657249153164871!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7c5f9873f52e9%3A0x9944007cc7c07a91!2sNotaris%20Nurul%20Fadilah%2C%20S.H.!5e0!3m2!1sen!2sid!4v1792467020603!5m2!1sen!2sid"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen={false}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="Peta Lokasi Pengelola"
            ></iframe>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl border-t border-slate-800/80 px-6 pt-6 text-center">
        <p className="text-xs font-medium text-slate-500">
          &copy; {currentYear} {setting?.nama_aplikasi || "SawahKu"}.
        </p>
      </div>
    </footer>
  );
}
