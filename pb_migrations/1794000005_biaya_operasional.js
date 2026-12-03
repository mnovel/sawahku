/// <reference path="../pb_data/types.d.ts" />

// Biaya operasional per lahan (bibit, pupuk, upah, dan sejenisnya) agar
// laporan bisa menampilkan laba bersih, bukan hanya pendapatan.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId("biaya_operasional");
      return;
    } catch {
      // belum ada, lanjut membuat
    }

    const sawah = app.findCollectionByNameOrId("sawah");

    const collection = new Collection({
      type: "base",
      name: "biaya_operasional",
      fields: [
        { name: "tanggal", type: "date", required: true },
        {
          name: "kategori",
          type: "select",
          values: ["bibit", "pupuk", "pestisida", "upah", "sewa_alat", "lain"],
          maxSelect: 1,
          required: true,
        },
        { name: "nominal", type: "number", min: 0, required: true },
        { name: "keterangan", type: "text", max: 500 },
        {
          name: "sawah",
          type: "relation",
          maxSelect: 1,
          collectionId: sawah.id,
          cascadeDelete: false,
        },
      ],
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
    });

    app.save(collection);
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId("biaya_operasional");
      app.delete(collection);
    } catch {
      // sudah tidak ada
    }
  },
);
