import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { getEmbedMapUrl } from "../../lib/maps";

interface Props {
  sawah: {
    nama: string;
    lokasi?: string;
    url_maps?: string;
  };
}

/**
 * Thumbnail peta pada kartu lahan. Iframe Google Maps baru dipasang saat
 * kartu mendekati viewport agar beranda tidak memuat banyak iframe sekaligus.
 */
export default function SawahMapThumb({ sawah }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || aktif) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setAktif(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [aktif]);

  return (
    <div
      ref={ref}
      className="relative h-full w-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-50"
    >
      {aktif ? (
        <iframe
          title={`Peta lokasi ${sawah.nama}`}
          src={getEmbedMapUrl(sawah)}
          className="pointer-events-none h-full w-full border-0 grayscale-[15%] transition-all duration-500 group-hover:grayscale-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          tabIndex={-1}
          aria-hidden="true"
        ></iframe>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-emerald-700/50">
          <MapPin size={26} />
          <span className="text-[10px] font-bold uppercase tracking-wider">
            Peta lokasi
          </span>
        </div>
      )}
    </div>
  );
}
