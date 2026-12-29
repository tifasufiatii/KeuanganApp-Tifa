# KeuanganApp

Aplikasi pencatatan keuangan pribadi berbasis React Native dan Expo. Catat pemasukan dan pengeluaran, atur anggaran bulanan, lihat ringkasan visual, dan bagikan data transaksi sebagai CSV.

## Tampilan aplikasi

![Tampilan KeuanganApp](assets/Tampilan%20Keuangan%20App.jpeg)

## Fitur

- Tambah, edit, dan hapus transaksi pemasukan maupun pengeluaran.
- Ringkasan saldo, total pemasukan, dan total pengeluaran per bulan.
- Anggaran bulanan untuk kategori Makan, Transport, Belanja, Tagihan, Hiburan, dan Lainnya.
- Progress anggaran dan peringatan saat pengeluaran melewati anggaran.
- Grafik pai monokrom pengeluaran per kategori, lengkap dengan legenda dan persentase.
- Ekspor transaksi pada bulan terpilih ke CSV dan bagikan melalui aplikasi lain.
- Penyimpanan lokal SQLite yang persisten.
- Antarmuka minimalis dengan tema monokrom.

## Teknologi

- React Native 0.88
- Expo SDK 58
- JavaScript
- SQLite melalui `expo-sqlite`
- React Navigation 7
- `react-native-svg` untuk grafik
- `expo-file-system` dan `expo-sharing` untuk ekspor CSV

## Persiapan

Pastikan Node.js dan npm sudah terpasang, lalu jalankan dari folder proyek:

```bash
npm install
npx expo start
```

Buka aplikasi menggunakan Expo Go atau emulator/perangkat yang sesuai. Untuk instalasi dependensi native Expo yang sudah tercantum di proyek, gunakan versi SDK yang kompatibel:

```bash
npx expo install
```

## Perintah pengembangan

```bash
npm run start       # Jalankan Expo
npm run android     # Jalankan di Android
npm run ios         # Jalankan di iOS (memerlukan macOS untuk build lokal)
npm run web         # Jalankan versi web
npm run lint        # Periksa kode dengan ESLint
```

## Penyimpanan data

Transaksi tetap disimpan di database lokal `keuangan.db`. Saat aplikasi dijalankan, tabel `anggaran` dibuat jika belum ada; data transaksi yang sudah tersimpan tidak dihapus atau direset. Anggaran disimpan terpisah berdasarkan bulan dan kategori.

## Ekspor CSV

Tombol **Ekspor CSV** mengekspor transaksi untuk bulan yang sedang dipilih. File berisi kolom ID, Tanggal, Jenis Transaksi, Kategori, Jumlah, dan Catatan. CSV menggunakan UTF-8 BOM agar karakter dan teks Indonesia terbaca dengan baik di aplikasi spreadsheet seperti Microsoft Excel.
