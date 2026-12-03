/// <reference path="../pb_data/types.d.ts" />

// Tanda tangan pengelola dari menu Pengaturan (digambar langsung, disimpan
// sebagai file PNG di PocketBase). Dipakai otomatis pada nota, kuitansi, dan
// kontrak. Idempoten: aman dijalankan pada database lama.
migrate(
  (app) => {
    const setting = app.findCollectionByNameOrId("setting");
    if (setting.fields.getByName("ttd_pengelola")) return;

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
    const setting = app.findCollectionByNameOrId("setting");
    if (!setting.fields.getByName("ttd_pengelola")) return;
    setting.fields.removeByName("ttd_pengelola");
    app.save(setting);
  },
);
