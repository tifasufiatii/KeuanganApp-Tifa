import { useState } from 'react';
import { Alert, FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useTransaksi } from '../context/TransaksiContext';
import { kolomCsv, KATEGORI_KELUAR, labelBulan, rupiah, nilaiAngka, WARNA_MONOKROM } from '../utils';

const UKURAN_PAI = 176;
const TENGAH_PAI = UKURAN_PAI / 2;
const JARI_JARI = 78;

function jalurPai(mulai, akhir) {
  const rad = (derajat) => ((derajat - 90) * Math.PI) / 180;
  const x1 = TENGAH_PAI + JARI_JARI * Math.cos(rad(mulai));
  const y1 = TENGAH_PAI + JARI_JARI * Math.sin(rad(mulai));
  const x2 = TENGAH_PAI + JARI_JARI * Math.cos(rad(akhir));
  const y2 = TENGAH_PAI + JARI_JARI * Math.sin(rad(akhir));
  const busurBesar = akhir - mulai > 180 ? 1 : 0;
  return `M ${TENGAH_PAI} ${TENGAH_PAI} L ${x1} ${y1} A ${JARI_JARI} ${JARI_JARI} 0 ${busurBesar} 1 ${x2} ${y2} Z`;
}

export default function Beranda({ navigation }) {
  const { bulan, daftar, anggaran, hapus, simpanAnggaran, bulanLalu, bulanDepan } = useTransaksi();
  const [kategoriAnggaran, setKategoriAnggaran] = useState(null);
  const [jumlahAnggaran, setJumlahAnggaran] = useState('');

  // Hitung total. reduce() mirip sum() di Python.
  const pengeluaran = daftar.filter((t) => t.jenis === 'keluar');
  const totalMasuk = daftar.filter((t) => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = pengeluaran.reduce((s, t) => s + t.jumlah, 0);

  // Total pengeluaran per kategori, seperti dict di Python:
  // {'Makan': 50000, 'Transport': 20000}
  const perKategori = {};
  pengeluaran.forEach((t) => {
    perKategori[t.kategori] = (perKategori[t.kategori] ?? 0) + t.jumlah;
  });
  // Object.entries = dict.items(); sort dari terbesar ke terkecil
  const dataGrafik = Object.entries(perKategori).sort((a, b) => b[1] - a[1]);
  const segmenPai = dataGrafik.reduce((hasil, [nama, nilai], index) => {
      const bagian = (nilai / totalKeluar) * 360;
      const sudut = hasil.sudut;
      const segmen = {
        nama,
        nilai,
        warna: WARNA_MONOKROM[index % WARNA_MONOKROM.length],
        mulai: sudut,
        akhir: sudut + bagian,
      };
      return { sudut: sudut + bagian, segmen: [...hasil.segmen, segmen] };
  }, { sudut: 0, segmen: [] }).segmen;

  function konfirmasiHapus(item) {
    Alert.alert('Hapus transaksi?', `${item.kategori} - ${rupiah(item.jumlah)}`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => hapus(item.id) },
    ]);
  }

  function bukaAnggaran(kategori) {
    setKategoriAnggaran(kategori);
    setJumlahAnggaran(anggaran[kategori] ? String(anggaran[kategori]) : '');
  }

  async function simpanAnggaranBaru() {
    const angka = nilaiAngka(jumlahAnggaran);
    if (angka < 0) return;
    try {
      await simpanAnggaran(kategoriAnggaran, angka);
      setKategoriAnggaran(null);
    } catch (error) {
      Alert.alert('Gagal menyimpan anggaran', String(error));
    }
  }

  async function eksporCsv() {
    try {
      const judul = ['ID', 'Tanggal', 'Jenis Transaksi', 'Kategori', 'Jumlah', 'Catatan'];
      const barisCsv = daftar.map((item) => [
        item.id,
        item.tanggal,
        item.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran',
        item.kategori,
        item.jumlah,
        item.catatan || '',
      ]);
      // BOM UTF-8 membantu Microsoft Excel mengenali karakter Indonesia.
      const isi = '\uFEFF' + [judul, ...barisCsv].map((baris) => baris.map(kolomCsv).join(',')).join('\r\n');
      const file = new File(Paths.cache, `keuangan-${bulan}.csv`);
      if (file.exists) file.delete();
      file.create();
      await file.write(isi);
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Ekspor CSV berhasil', `File tersimpan sementara di perangkat: ${file.name}`);
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: `Ekspor transaksi ${labelBulan(bulan)}`,
        UTI: 'public.comma-separated-values-text',
      });
      Alert.alert('Ekspor CSV berhasil', `${daftar.length} transaksi untuk ${labelBulan(bulan)} siap dibagikan.`);
    } catch (error) {
      Alert.alert('Ekspor CSV gagal', String(error));
    }
  }

  // Bagian atas daftar. Dipasang lewat ListHeaderComponent supaya
  // seluruh layar bisa di-scroll tanpa FlatList di dalam ScrollView.
  const header = (
    <View>
      <View style={styles.filter}>
        <TouchableOpacity accessibilityLabel="Bulan sebelumnya" onPress={bulanLalu} style={styles.panah}>
          <Text style={styles.teksPanah}>‹</Text>
        </TouchableOpacity>
        <View style={styles.bulanPilih}>
          <Text style={styles.labelKecil}>RINGKASAN BULANAN</Text>
          <Text style={styles.bulan}>{labelBulan(bulan)}</Text>
        </View>
        <TouchableOpacity accessibilityLabel="Bulan berikutnya" onPress={bulanDepan} style={styles.panah}>
          <Text style={styles.teksPanah}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.ringkasan}>
        <Text style={styles.labelRingkasan}>SALDO BERSIH</Text>
        <Text style={styles.saldo}>{rupiah(totalMasuk - totalKeluar)}</Text>
        <View style={styles.baris}>
          <View><Text style={styles.labelRingkasan}>PEMASUKAN</Text><Text style={styles.nilaiRingkasan}>{rupiah(totalMasuk)}</Text></View>
          <View style={styles.pembatasVertikal} />
          <View><Text style={styles.labelRingkasan}>PENGELUARAN</Text><Text style={styles.nilaiRingkasan}>{rupiah(totalKeluar)}</Text></View>
        </View>
      </View>

      <View style={styles.judulBaris}>
        <Text style={styles.judulBagian}>Pengeluaran per kategori</Text>
      </View>
      {dataGrafik.length === 0 ? (
        <View style={styles.kartuKosong}><Text style={styles.kosong}>Belum ada data pengeluaran untuk bulan ini.</Text></View>
      ) : (
        <View style={styles.kartuGrafik}>
          <View style={styles.paiWrap}>
            <Svg width={UKURAN_PAI} height={UKURAN_PAI} viewBox={`0 0 ${UKURAN_PAI} ${UKURAN_PAI}`}>
              {segmenPai.length === 1 ? (
                <Circle cx={TENGAH_PAI} cy={TENGAH_PAI} r={JARI_JARI} fill={segmenPai[0].warna} />
              ) : segmenPai.map((segmen) => (
                <Path key={segmen.nama} d={jalurPai(segmen.mulai, segmen.akhir)} fill={segmen.warna} stroke="#FFFFFF" strokeWidth="2" />
              ))}
            </Svg>
          </View>
          <View style={styles.legenda}>
            {segmenPai.map((segmen) => (
              <View key={segmen.nama} style={styles.barisLegenda}>
                <View style={[styles.titikLegenda, { backgroundColor: segmen.warna }]} />
                <View style={styles.teksLegenda}>
                  <Text style={styles.namaGrafik}>{segmen.nama} · {Math.round((segmen.nilai / totalKeluar) * 100)}%</Text>
                  <Text style={styles.nilaiGrafik}>{rupiah(segmen.nilai)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <Text style={styles.judulBagian}>Anggaran bulanan</Text>
      <Text style={styles.keteranganBagian}>Anggaran khusus untuk {labelBulan(bulan)}</Text>
      <View style={styles.kartuAnggaran}>
        {KATEGORI_KELUAR.map((nama) => {
          const aktual = perKategori[nama] || 0;
          const batas = anggaran[nama] || 0;
          const persen = batas > 0 ? Math.min((aktual / batas) * 100, 100) : 0;
          const terlampaui = batas > 0 && aktual > batas;
          return (
            <View key={nama} style={styles.barisAnggaran}>
              <View style={styles.anggaranHeader}>
                <Text style={styles.namaGrafik}>{nama}</Text>
                <TouchableOpacity onPress={() => bukaAnggaran(nama)}>
                  <Text style={styles.linkAtur}>{batas ? 'Ubah' : 'Atur'}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.anggaranMeta}>
                <Text style={styles.nilaiGrafik}>{rupiah(aktual)} / {batas ? rupiah(batas) : 'Belum diatur'}</Text>
                {terlampaui && <Text style={styles.peringatan}>Melebihi anggaran</Text>}
              </View>
              <View style={styles.jalur}><View style={[styles.batang, { width: `${persen}%`, backgroundColor: terlampaui ? '#777777' : '#333333' }]} /></View>
            </View>
          );
        })}
      </View>

      <TouchableOpacity style={styles.tombolEkspor} onPress={eksporCsv}>
        <Text style={styles.teksEkspor}>↓  Ekspor CSV · {labelBulan(bulan)}</Text>
      </TouchableOpacity>

      <Text style={styles.judulBagian}>Transaksi</Text>
      {daftar.length > 0 && <Text style={styles.petunjuk}>Ketuk untuk mengedit · tekan lama untuk menghapus</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={daftar}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.kosong}>Belum ada transaksi.</Text>}
        contentContainerStyle={{ padding: 20, paddingBottom: 112 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => navigation.navigate('Tambah', { id: item.id })} onLongPress={() => konfirmasiHapus(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kategori}>{item.kategori}</Text>
              <Text style={styles.catatan}>{item.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} · {item.tanggal}
                {item.catatan ? `  •  ${item.catatan}` : ''}
              </Text>
            </View>
            <Text style={styles.nilaiTransaksi}>
              {item.jenis === 'masuk' ? '+' : '-'} {rupiah(item.jumlah)}
            </Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.tombolTambah} onPress={() => navigation.navigate('Tambah')}>
        <Text style={styles.teksTambah}>+ Tambah</Text>
      </TouchableOpacity>

      <Modal visible={Boolean(kategoriAnggaran)} transparent animationType="fade" onRequestClose={() => setKategoriAnggaran(null)}>
        <View style={styles.lapisanModal}>
          <View style={styles.modal}>
            <Text style={styles.judulModal}>Anggaran {kategoriAnggaran}</Text>
            <Text style={styles.keteranganBagian}>{labelBulan(bulan)}</Text>
            <TextInput
              style={styles.inputModal}
              value={jumlahAnggaran}
              onChangeText={setJumlahAnggaran}
              keyboardType="numeric"
              placeholder="Nominal dalam rupiah"
              placeholderTextColor="#999999"
              autoFocus
            />
            <View style={styles.aksiModal}>
              <TouchableOpacity style={styles.tombolBatal} onPress={() => setKategoriAnggaran(null)}><Text style={styles.teksBatal}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.tombolSimpanModal} onPress={simpanAnggaranBaru}><Text style={styles.teksSimpanModal}>Simpan</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F7F5' },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  bulanPilih: { alignItems: 'center', gap: 3 },
  panah: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  teksPanah: { fontSize: 28, lineHeight: 32, color: '#111111' },
  bulan: { fontSize: 18, fontWeight: '700', color: '#111111' },
  labelKecil: { color: '#777777', fontSize: 10, letterSpacing: 1.2, fontWeight: '700' },
  ringkasan: { backgroundColor: '#111111', borderRadius: 18, padding: 20, marginBottom: 24 },
  labelRingkasan: { color: '#D9D9D9', fontSize: 10, letterSpacing: 1.2, fontWeight: '700' },
  saldo: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', marginTop: 7, marginBottom: 18 },
  baris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nilaiRingkasan: { color: '#FFFFFF', fontWeight: '600', marginTop: 6, fontSize: 14 },
  pembatasVertikal: { width: 1, height: 35, backgroundColor: '#555555', marginHorizontal: 14 },
  judulBaris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  judulBagian: { fontSize: 17, fontWeight: '700', color: '#111111', marginBottom: 10, marginTop: 8 },
  keteranganBagian: { fontSize: 12, color: '#777777', marginBottom: 10 },
  petunjuk: { fontSize: 12, color: '#777777', marginBottom: 8 },
  kosong: { color: '#777777', lineHeight: 20 },
  kartuKosong: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18, marginBottom: 16 },
  kartuGrafik: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 18 },
  paiWrap: { alignItems: 'center', marginBottom: 16 },
  legenda: { gap: 12 },
  barisLegenda: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titikLegenda: { width: 11, height: 11, borderRadius: 6 },
  teksLegenda: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  namaGrafik: { color: '#333333', fontWeight: '600', fontSize: 13 },
  nilaiGrafik: { color: '#777777', fontSize: 12 },
  kartuAnggaran: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 18 },
  barisAnggaran: { marginBottom: 17 },
  anggaranHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  anggaranMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  linkAtur: { color: '#111111', fontWeight: '700', fontSize: 12, textDecorationLine: 'underline' },
  peringatan: { color: '#333333', fontSize: 11, fontWeight: '700' },
  jalur: { height: 8, backgroundColor: '#D9D9D9', borderRadius: 5, overflow: 'hidden' },
  batang: { height: 8, backgroundColor: '#333333', borderRadius: 5 },
  tombolEkspor: { borderWidth: 1, borderColor: '#333333', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginBottom: 16 },
  teksEkspor: { color: '#111111', fontWeight: '700', fontSize: 14 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 8 },
  kategori: { fontSize: 15, fontWeight: '700', color: '#111111' },
  catatan: { fontSize: 11, color: '#777777', marginTop: 4 },
  nilaiTransaksi: { fontSize: 13, fontWeight: '700', color: '#333333' },
  tombolTambah: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: '#111111',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 28,
    elevation: 3,
  },
  teksTambah: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  lapisanModal: { flex: 1, backgroundColor: 'rgba(17,17,17,0.42)', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: '#F7F7F5', borderRadius: 18, padding: 20 },
  judulModal: { color: '#111111', fontSize: 19, fontWeight: '700', marginBottom: 5 },
  inputModal: { backgroundColor: '#FFFFFF', borderColor: '#D9D9D9', borderWidth: 1, borderRadius: 10, padding: 14, color: '#111111', fontSize: 16, marginVertical: 10 },
  aksiModal: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  tombolBatal: { paddingHorizontal: 16, paddingVertical: 12 },
  teksBatal: { color: '#777777', fontWeight: '600' },
  tombolSimpanModal: { backgroundColor: '#111111', borderRadius: 9, paddingHorizontal: 18, paddingVertical: 12 },
  teksSimpanModal: { color: '#FFFFFF', fontWeight: '700' },
});
