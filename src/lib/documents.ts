import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

/**
 * Utilitas dokumen (nota, kuitansi, kontrak).
 *
 * Dokumen di layar tampil di dalam modal yang lebarnya terbatas (apalagi di HP),
 * sehingga menangkap elemen aslinya menghasilkan PDF/print yang terpotong atau
 * rasionya bukan A4. Karena itu setiap render dilakukan pada salinan dokumen
 * berukuran tepat 210mm yang ditempatkan di luar layar.
 */

const A4_WIDTH_MM = 210;

/** Menyalin dokumen ke kontainer 210mm di luar layar. */
function createSheetClone(source: HTMLElement) {
  const holder = document.createElement("div");
  holder.style.cssText = [
    "position:fixed",
    "top:0",
    "left:-10000px",
    `width:${A4_WIDTH_MM}mm`,
    "background:#ffffff",
    "pointer-events:none",
    "z-index:-1",
  ].join(";");

  const clone = source.cloneNode(true) as HTMLElement;
  // ID ganda (mis. #print-section pada kartu) bisa membingungkan css print.
  clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  clone.removeAttribute("id");

  // Kartu dokumen membawa border/rounded/shadow untuk tampilan layar; pada
  // lembar A4 garis tepi itu tidak diperlukan.
  Array.from(clone.children).forEach((child) => {
    const el = child as HTMLElement;
    el.style.border = "none";
    el.style.borderRadius = "0";
    el.style.boxShadow = "none";
  });

  clone.style.cssText = [
    `width:${A4_WIDTH_MM}mm`,
    `max-width:${A4_WIDTH_MM}mm`,
    "margin:0",
    "box-sizing:border-box",
    "background:#ffffff",
    "transform:none",
    "box-shadow:none",
    "border:none",
    "border-radius:0",
  ].join(";");

  holder.appendChild(clone);
  document.body.appendChild(holder);
  return { holder, clone };
}

function waitForImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));
  return Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
          window.setTimeout(resolve, 4000);
        }),
    ),
  );
}

function nextFrame() {
  return new Promise<void>((resolve) =>
    requestAnimationFrame(() => resolve()),
  );
}

/** Merender dokumen ke jsPDF dengan halaman A4 penuh. */
export async function renderElementToPdf(source: HTMLElement) {
  const { holder, clone } = createSheetClone(source);
  try {
    await waitForImages(clone);
    await nextFrame();
    await nextFrame();

    const canvas = await html2canvas(clone, {
      // ~238 dpi pada lebar A4: tajam saat dicetak tanpa terlalu berat.
      scale: 2.5,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: clone.scrollWidth,
      height: clone.scrollHeight,
      windowWidth: clone.scrollWidth,
      windowHeight: clone.scrollHeight,
    });

    const pdf = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageData = canvas.toDataURL("image/jpeg", 0.92);

    const pxPerMm = canvas.width / pageWidth;
    const imgHeightMm = canvas.height / pxPerMm;

    // Dokumen pendek: gambar di atas halaman A4 sesuai tinggi aslinya, tanpa
    // ditarik/ dikosongkan sampai 297mm agar tidak ada halaman kedua kosong.
    if (imgHeightMm <= pageHeight) {
      pdf.addImage(imageData, "JPEG", 0, 0, pageWidth, imgHeightMm);
      return pdf;
    }

    // Dokumen lebih panjang (mis. nota): potong per tinggi A4, tetapi cari
    // baris kosong terdekat agar teks tidak terbelah di tengah baris.
    const pageHeightPx = Math.floor(pageHeight * pxPerMm);
    const pixels = canvas
      .getContext("2d")
      ?.getImageData(0, 0, canvas.width, canvas.height).data;
    const isBlankRow = (y: number) => {
      if (!pixels) return false;
      const rowStart = y * canvas.width * 4;
      for (let x = 0; x < canvas.width; x += 4) {
        const i = rowStart + x * 4;
        if (pixels[i] < 244 || pixels[i + 1] < 244 || pixels[i + 2] < 244) {
          return false;
        }
      }
      return true;
    };
    const findBreak = (target: number) => {
      const min = Math.floor(target * 0.75);
      for (let y = target; y > min; y -= 1) {
        if (isBlankRow(y)) return y;
      }
      return target;
    };

    let offsetPx = 0;
    let page = 0;

    while (offsetPx < canvas.height) {
      const sisaPx = canvas.height - offsetPx;
      const batasPx =
        sisaPx <= pageHeightPx
          ? canvas.height
          : findBreak(offsetPx + pageHeightPx);
      const sliceHeightPx = Math.max(1, batasPx - offsetPx);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceHeightPx;
      const ctx = slice.getContext("2d");
      if (!ctx) break;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(
        canvas,
        0,
        offsetPx,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx,
      );

      if (page > 0) pdf.addPage();
      pdf.addImage(
        slice.toDataURL("image/jpeg", 0.92),
        "JPEG",
        0,
        0,
        pageWidth,
        sliceHeightPx / pxPerMm,
      );
      offsetPx += sliceHeightPx;
      page += 1;
    }

    return pdf;
  } finally {
    holder.remove();
  }
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  filename: string,
) {
  const pdf = await renderElementToPdf(element);
  pdf.save(filename);
}

/**
 * Mencetak dokumen lewat salinan khusus. Modal (fixed + overflow) tidak lagi
 * memotong hasil cetak karena hanya salinan di body yang ditampilkan.
 */
/** Menyiapkan salinan dokumen 210mm untuk dicetak (dipakai juga saat uji). */
export function preparePrintSheet(source: HTMLElement) {
  const { holder, clone } = createSheetClone(source);
  holder.classList.add("print-doc-holder");
  clone.classList.add("print-doc");
  document.body.classList.add("is-printing-doc");
  return { holder, clone };
}

export async function printElement(source: HTMLElement) {
  const { holder, clone } = preparePrintSheet(source);

  await waitForImages(clone);
  await nextFrame();

  const cleanup = () => {
    document.body.classList.remove("is-printing-doc");
    holder.remove();
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup);

  // Dialog print Chrome memblokir, Safari tidak: bersihkan setelah selesai.
  window.print();
  window.setTimeout(cleanup, 60000);
}
