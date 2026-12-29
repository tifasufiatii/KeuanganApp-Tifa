import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTransaksi } from '../context/TransaksiContext';
import { KATEGORI_KELUAR, KATEGORI_MASUK, hariIni } from '../utils';

export default function Tambah({ navigation, route }) {
  const { tambah, ubah, ambilTransaksi } = useTransaksi();
  const id = route.params?.id;
  const modeEdit = id !== undefined && id !== null;

  const [jenis, setJenis] = useState('keluar');
  const [jumlah, setJumlah] = useState('');
  const [kategori, setKategori] = useState(KATEGORI_KELUAR[0]);
  const [catatan, setCatatan] = useState('');
  const [tanggal, setTanggal] = useState(hariIni());

  useEffect(() => {
    navigation.setOptions({ title: modeEdit ? 'Edit Transaksi' : 'Tambah Transaksi' });
  }, [modeEdit, navigation]);

  useEffect(() => {
    if (!modeEdit) return undefined;
    let masihAktif = true;
    ambilTransaksi(id).then((item) => {
      if (!masihAktif) return;
      if (!item) {
        Alert.alert('Transaksi tidak ditemukan', 'Data mungkin sudah dihapus.');
        navigation.goBack();
        return;
      }
      setJenis(item.jenis);
      setJumlah(String(item.jumlah));
      setKategori(item.kategori);
      setCatatan(item.catatan || '');
      setTanggal(item.tanggal);
    }).catch((error) => {
      if (masihAktif) Alert.alert('Gagal memuat transaksi', String(error));
    });
    return () => { masihAktif = false; };
  }, [ambilTransaksi, id, modeEdit, navigation]);

  const daftarKategori = jenis === 'keluar' ? KATEGORI_KELUAR : KATEGORI_MASUK;

  function pilihJenis(j) {
    setJenis(j);
    // Kategori ikut diganti karena daftarnya berbeda
    setKategori(j === 'keluar' ? KATEGORI_KELUAR[0] : KATEGORI_MASUK[0]);
  }

  async function simpan() {
    // Validasi input: hapus semua yang bukan digit, lalu ubah ke angka
    const angka = parseInt(jumlah.replace(/\D/g, ''), 10);
    if (isNaN(angka) || angka <= 0) {
      Alert.alert('Jumlah tidak valid', 'Masukkan jumlah lebih dari 0.');
      return;
    }
    const cocokTanggal = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
    const tanggalObj = cocokTanggal
      ? new Date(Number(cocokTanggal[1]), Number(cocokTanggal[2]) - 1, Number(cocokTanggal[3]))
      : null;
    const validasiTanggal = tanggalObj
      && tanggalObj.getFullYear() === Number(cocokTanggal[1])
      && tanggalObj.getMonth() === Number(cocokTanggal[2]) - 1
      && tanggalObj.getDate() === Number(cocokTanggal[3]);
    if (!validasiTanggal) {
      Alert.alert('Tanggal tidak valid', 'Gunakan format YYYY-MM-DD, contoh 2026-11-30.');
      return;
    }

    try {
      const transaksi = { jenis, jumlah: angka, kategori, catatan: catatan.trim(), tanggal };
      if (modeEdit) await ubah({ ...transaksi, id });
      else await tambah(transaksi);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Gagal menyimpan', String(e));
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      {/* Pilih jenis */}
      <View style={styles.baris}>
        {[['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']].map(([nilai, label]) => (
          <TouchableOpacity
            key={nilai}
            style={[styles.pilihan, jenis === nilai && styles.pilihanAktif]}
            onPress={() => pilihJenis(nilai)}
          >
            <Text style={[styles.teksPilihan, jenis === nilai && styles.teksPilihanAktif]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Jumlah (Rp)</Text>
      <TextInput style={styles.input} value={jumlah} onChangeText={setJumlah} keyboardType="numeric" placeholder="Contoh: 25000" placeholderTextColor="#A0A0A0" />

      <Text style={styles.label}>Kategori</Text>
      <View style={[styles.baris, { flexWrap: 'wrap' }]}>
        {daftarKategori.map((k) => (
          <TouchableOpacity key={k} style={[styles.chip, kategori === k && styles.pilihanAktif]} onPress={() => setKategori(k)}>
            <Text style={[styles.teksPilihan, kategori === k && styles.teksPilihanAktif]}>{k}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput style={styles.input} value={catatan} onChangeText={setCatatan} placeholder="Contoh: makan siang" placeholderTextColor="#A0A0A0" />

      <Text style={styles.label}>Tanggal (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={tanggal} onChangeText={setTanggal} placeholder="2026-11-30" placeholderTextColor="#A0A0A0" />

      <TouchableOpacity style={styles.simpan} onPress={simpan}>
        <Text style={styles.teksSimpan}>{modeEdit ? 'Simpan Perubahan' : 'Simpan'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F7F5' },
  baris: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  pilihan: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 10, backgroundColor: '#D9D9D9' },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#D9D9D9' },
  pilihanAktif: { backgroundColor: '#111111' },
  teksPilihan: { color: '#333333', fontWeight: '600' },
  teksPilihanAktif: { color: '#FFFFFF' },
  label: { fontSize: 13, fontWeight: '600', color: '#333333', marginBottom: 7 },
  input: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    padding: 14,
    fontSize: 16,
    color: '#111111',
    marginBottom: 20,
  },
  simpan: { backgroundColor: '#111111', borderRadius: 11, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  teksSimpan: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
