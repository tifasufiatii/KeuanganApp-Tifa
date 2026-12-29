import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { bulanIni, geserBulan } from '../utils';

// Context = "papan pengumuman" yang bisa dibaca semua layar,
// jadi data tidak perlu dioper manual dari layar ke layar (props drilling).
const TransaksiContext = createContext(null);

export function TransaksiProvider({ children }) {
  const db = useSQLiteContext();
  const [bulan, setBulan] = useState(bulanIni()); // bulan yang sedang ditampilkan
  const [dataTransaksi, setDataTransaksi] = useState({ bulan: null, daftar: [] });
  const [dataAnggaran, setDataAnggaran] = useState({ bulan: null, anggaran: {} });

  // Ambil data dari database. Tanda ? diisi dari array di argumen kedua.
  // Cara ini (parameterized query) mencegah SQL injection, jangan gabung string manual.
  const muat = useCallback(async () => {
    const baris = await db.getAllAsync(
      'SELECT * FROM transaksi WHERE substr(tanggal, 1, 7) = ? ORDER BY tanggal DESC, id DESC',
      [bulan]
    );
    setDataTransaksi({ bulan, daftar: baris });
  }, [db, bulan]);

  const muatAnggaran = useCallback(async () => {
    const baris = await db.getAllAsync('SELECT kategori, jumlah FROM anggaran WHERE bulan = ?', [bulan]);
    setDataAnggaran({
      bulan,
      anggaran: Object.fromEntries(baris.map((item) => [item.kategori, item.jumlah])),
    });
  }, [db, bulan]);

  // Muat ulang setiap kali bulan berubah
  useEffect(() => {
    Promise.resolve().then(muat);
    Promise.resolve().then(muatAnggaran);
  }, [muat, muatAnggaran]);

  async function tambah({ jenis, jumlah, kategori, catatan, tanggal }) {
    await db.runAsync(
      'INSERT INTO transaksi (jenis, jumlah, kategori, catatan, tanggal) VALUES (?, ?, ?, ?, ?)',
      [jenis, jumlah, kategori, catatan, tanggal]
    );
    // Pindah ke bulan transaksi baru agar langsung terlihat
    const bulanBaru = tanggal.slice(0, 7);
    if (bulanBaru === bulan) await muat();
    else setBulan(bulanBaru);
  }

  async function ambilTransaksi(id) {
    return db.getFirstAsync('SELECT * FROM transaksi WHERE id = ?', [Number(id)]);
  }

  async function ubah({ id, jenis, jumlah, kategori, catatan, tanggal }) {
    await db.runAsync(
      'UPDATE transaksi SET jenis = ?, jumlah = ?, kategori = ?, catatan = ?, tanggal = ? WHERE id = ?',
      [jenis, jumlah, kategori, catatan, tanggal, Number(id)]
    );
    const bulanBaru = tanggal.slice(0, 7);
    if (bulanBaru === bulan) await muat();
    else setBulan(bulanBaru);
  }

  async function simpanAnggaran(kategori, jumlah) {
    await db.runAsync(
      'INSERT INTO anggaran (bulan, kategori, jumlah) VALUES (?, ?, ?) ON CONFLICT(bulan, kategori) DO UPDATE SET jumlah = excluded.jumlah',
      [bulan, kategori, jumlah]
    );
    setDataAnggaran((sebelumnya) => ({
      bulan,
      anggaran: {
        ...(sebelumnya.bulan === bulan ? sebelumnya.anggaran : {}),
        [kategori]: jumlah,
      },
    }));
  }

  async function hapus(id) {
    await db.runAsync('DELETE FROM transaksi WHERE id = ?', [id]);
    await muat();
  }

  const nilai = {
    bulan,
    daftar: dataTransaksi.bulan === bulan ? dataTransaksi.daftar : [],
    anggaran: dataAnggaran.bulan === bulan ? dataAnggaran.anggaran : {},
    tambah,
    ubah,
    ambilTransaksi,
    hapus,
    simpanAnggaran,
    bulanLalu: () => setBulan(geserBulan(bulan, -1)),
    bulanDepan: () => setBulan(geserBulan(bulan, 1)),
  };

  return <TransaksiContext.Provider value={nilai}>{children}</TransaksiContext.Provider>;
}

// Hook buatan sendiri agar layar cukup menulis: const { daftar } = useTransaksi();
export function useTransaksi() {
  return useContext(TransaksiContext);
}
