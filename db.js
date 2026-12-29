// Dijalankan satu kali saat database dibuka.
// "IF NOT EXISTS" membuat tabel hanya jika belum ada, jadi data lama aman.
export async function initDb(db) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS transaksi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      jenis TEXT NOT NULL,      -- 'masuk' atau 'keluar'
      jumlah INTEGER NOT NULL,  -- dalam rupiah
      kategori TEXT NOT NULL,
      catatan TEXT,
      tanggal TEXT NOT NULL     -- format YYYY-MM-DD
    );

    CREATE TABLE IF NOT EXISTS anggaran (
      bulan TEXT NOT NULL,       -- format YYYY-MM agar tiap bulan terpisah
      kategori TEXT NOT NULL,
      jumlah INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (bulan, kategori)
    );
  `);
}
