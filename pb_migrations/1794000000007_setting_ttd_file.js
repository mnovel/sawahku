/// <reference path="../pb_data/types.d.ts" />

// Migrasi lanjutan: di beberapa database field ttd_pengelola sempat dibuat
// sebagai text (data URL). Ubah menjadi field file agar tanda tangan tersimpan
// sebagai file di PocketBase, bukan string panjang di setiap response API.
migrate(
  (app) => {
    const setting = app.findCollectionByNameOrId("setting");
    const existing = setting.fields.getByName("ttd_pengelola");

    if (existing && existing.type === "file") return;

    if (existing) {
      setting.fields.removeByName("ttd_pengelola");
    }

    setting.fields.add(
      new FileField({
        name: "ttd_pengelola",
        maxSelect: 1,
        maxSize: 2097152,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"],
      }),
    );

    app.save(setting);
  },
  (app) => {
    // Tidak dikembalikan ke text: data tanda tangan berbentuk file.
  },
);
