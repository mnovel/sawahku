interface MapSource {
  nama: string;
  lokasi?: string;
  url_maps?: string;
}

/**
 * Mengubah nilai `url_maps` (URL embed, tautan Maps, atau potongan iframe)
 * menjadi URL yang aman dipakai pada `src` iframe peta.
 */
export function getEmbedMapUrl(sawah: MapSource) {
  const iframeData = sawah.url_maps;
  if (iframeData && (iframeData.includes("iframe") || iframeData.includes("src="))) {
    const match =
      iframeData.match(/src="([^"]+)"/) || iframeData.match(/src='([^']+)'/);
    if (match) return match[1];
  }

  const query = encodeURIComponent(sawah.lokasi || sawah.nama);
  return `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function getMapsSearchUrl(sawah: MapSource) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    sawah.lokasi || sawah.nama,
  )}`;
}
