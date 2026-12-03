import { useEffect } from "react";

/**
 * Memperbarui `<title>` yang sudah ada di index.html lewat `document.title`.
 *
 * react-helmet-async menambahkan elemen title baru karena tag statis di
 * index.html tidak dikelolanya, sehingga `<title>` menjadi ganda. Menulis
 * langsung ke `document.title` mempertahankan satu elemen title dan tetap
 * menyisakan judul fallback untuk crawler yang tidak menjalankan JavaScript.
 */
export default function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
