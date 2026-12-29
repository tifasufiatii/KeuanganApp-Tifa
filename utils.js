export const KATEGORI_KELUAR = ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Lainnya'];
export const KATEGORI_MASUK = ['Gaji', 'Bonus', 'Lainnya'];
export const WARNA_MONOKROM = ['#111111', '#333333', '#555555', '#777777', '#A0A0A0', '#C4C4C4'];

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const dua = (n) => String(n).padStart(2, '0'); // 5 -> '05' (mirip str(5).zfill(2))

// Bulan disimpan sebagai teks 'YYYY-MM', contoh '2026-11'
export function bulanIni() {
  const d = new Date();
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}`;
}

export function hariIni() {
  return `${bulanIni()}-${dua(new Date().getDate())}`;
}

export function labelBulan(ym) {
  const [tahun, bulan] = ym.split('-');
  return `${NAMA_BULAN[Number(bulan) - 1]} ${tahun}`;
}

// selisih = +1 (bulan depan) atau -1 (bulan lalu)
export function geserBulan(ym, selisih) {
  const [tahun, bulan] = ym.split('-').map(Number);
  const d = new Date(tahun, bulan - 1 + selisih, 1);
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}`;
}

// 1500000 -> 'Rp 1.500.000'
export function rupiah(angka) {
  return 'Rp ' + String(Math.round(angka)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function nilaiAngka(teks) {
  return parseInt(String(teks).replace(/\D/g, ''), 10) || 0;
}

export function kolomCsv(nilai) {
  const aman = String(nilai ?? '').replace(/"/g, '""');
  return `"${aman}"`;
}
