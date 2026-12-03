import React from 'react';
import { BookOpen, CheckCircle2, FileSpreadsheet, Laptop, Printer, ShieldCheck } from 'lucide-react';

export const GuideView: React.FC = () => {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-6 w-6 text-blue-700" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Petunjuk Penggunaan Smart Grade Manager
            </h2>
            <p className="text-sm text-slate-600">
              Panduan langkah demi langkah untuk Guru SD dalam mengolah nilai, analisis KKTP, ekspor Excel, dan cetak laporan resmi.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white font-mono-num">
              1
            </span>
            <h3>Mengatur Identitas Sekolah, KKTP & Pembobotan</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Buka menu <strong>Identitas & Pengaturan</strong> di bilah samping.
            </li>
            <li>
              Periksa Nama Sekolah (<em>SDN 02 Sungai Kunyit</em>), Nama Guru (<em>Emi Surahmi, S.Pd.SD</em>), Kepala Sekolah, Tahun Pelajaran, Semester, Kelas, Fase, dan Mata Pelajaran aktif.
            </li>
            <li>
              Atur <strong>KKTP</strong> (misalnya 75), jumlah desimal (0, 1, atau 2), dan persentase bobot (Tugas, Ulangan Harian, PTS, PAS/PAT). Pastikan total bobot tepat <strong>100%</strong>.
            </li>
            <li>
              Klik <strong>Sesuaikan Otomatis ke KKTP</strong> agar rentang predikat A, B, C, dan D langsung selaras dengan KKTP sekolah.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white font-mono-num">
              2
            </span>
            <h3>Mengimpor Nilai dari Excel atau Salin Leger</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Buka menu <strong>Impor Excel / Leger</strong>. Anda dapat mengunduh <em>Template Excel (.xlsx)</em> kosong terlebih dahulu.
            </li>
            <li>
              Untuk menyalin cepat dari leger Excel yang sudah ada, blok kolom <strong>No | Nama Siswa | Tugas | Ulangan Harian | PTS | PAS/PAT</strong>, tekan Ctrl+C, lalu tempel pada kotak yang tersedia.
            </li>
            <li>
              Sistem otomatis mengenali kolom, memeriksa sel kosong, mendeteksi nama ganda, dan memberi tanda merah jika ada nilai di luar rentang <strong>0–100</strong>.
            </li>
            <li>
              Anda bisa mencocokkan ulang kolom sebelum menekan tombol <strong>Impor Data Valid</strong>.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white font-mono-num">
              3
            </span>
            <h3>Mengedit Tabel Nilai & Peringkat Otomatis</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Di menu <strong>Tabel Daftar Nilai</strong>, klik langsung kotak angka Tugas, UH, PTS, atau PAS/PAT untuk mengubah nilai secara instan.
            </li>
            <li>
              Jika ada komponen yang kosong, sistem menampilkan peringatan <em>Kosong</em> dan <strong>tidak diam-diam menganggapnya sebagai nol</strong>.
            </li>
            <li>
              <strong>Peringkat</strong> dihitung otomatis dari nilai sebelum pembulatan. Siswa dengan nilai akhir sama mendapat peringkat yang sama.
            </li>
            <li>
              Gunakan tombol <strong>Edit (ikon pensil)</strong> di kanan baris untuk menambahkan Tindak Lanjut (<em>Remedial / Pengayaan / Asesmen Ulang</em>) dan Catatan Guru.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white font-mono-num">
              4
            </span>
            <h3>Mesin Pengolahan Nilai (Mode Simulasi vs Resmi)</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Buka menu <strong>Pengolahan Nilai</strong> untuk membandingkan Pembobotan, Rata-Rata, Normalisasi Min-Max, Skala Proporsional, dan Konversi Skala.
            </li>
            <li>
              Gunakan <strong>Mode Simulasi Penyesuaian</strong> untuk melihat proyeksi tanpa mengubah nilai sah siswa.
            </li>
            <li>
              Nilai asli selalu tersimpan aman. Pada <strong>Mode Nilai Resmi</strong>, konversi hanya berlaku jika disetujui langsung oleh guru dan disahkan melalui tombol <strong>Sahkan Nilai Resmi</strong>.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FileSpreadsheet className="h-5 w-5 text-blue-700" />
            <h3>Ekspor Excel 6 Lembar & Cetak A4 / F4</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Di menu <strong>Laporan & Cetak</strong>, tersedia 7 laporan otomatis termasuk daftar siswa belum mencapai KKTP dan rekap per mata pelajaran.
            </li>
            <li>
              Klik <strong>Ekspor Excel 6 Lembar (.xlsx)</strong> untuk mengunduh workbook lengkap (<em>Data Siswa, Nilai Asli, Pengolahan Nilai, Daftar Nilai Akhir, Peringkat, Analisis Ketuntasan</em>).
            </li>
            <li>
              Pilih ukuran kertas <strong>A4</strong> atau <strong>F4 (Folio)</strong> serta orientasi <strong>Portrait / Landscape</strong>, lalu klik <strong>Cetak</strong>. Kop sekolah dan kolom tanda tangan Kepala Sekolah & Guru otomatis tercetak rapi.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Laptop className="h-5 w-5 text-blue-700" />
            <h3>Penggunaan Offline & Keamanan Data Guru</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>
              Seluruh data otomatis tersimpan di penyimpanan internal browser (<em>localStorage & IndexedDB</em>) sehingga tidak hilang saat aplikasi ditutup.
            </li>
            <li>
              Untuk menjalankan seperti aplikasi desktop/HP tanpa internet, klik tombol <strong>Pasang Offline</strong> di pojok kanan atas (atau ikon instalasi di bilah alamat Chrome/Edge).
            </li>
            <li>
              Gunakan menu <strong>Riwayat & Keamanan</strong> untuk mengunduh file cadangan (<code>.json</code>), membatalkan perubahan terakhir, menyamarkan nama siswa saat presentasi, atau meninjau catatan audit.
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
        <span>
          <strong>Jaminan Privasi:</strong> Seluruh pengolahan data nilai berjalan 100% di perangkat guru sendiri tanpa mengirim data siswa ke pihak luar.
        </span>
      </section>
    </div>
  );
};
