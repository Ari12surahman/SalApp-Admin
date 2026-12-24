export const metadata = {
  title: 'Kebijakan Privasi - SalApp (SalApp Wali & SalApp Asatidz)',
  description:
    'Kebijakan privasi resmi aplikasi SalApp Wali dan SalApp Asatidz milik Pesantren Sains Salman Assalam.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm text-slate-800 space-y-6">
        <header className="border-b border-slate-200 pb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Pesantren Sains Salman Assalam
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Kebijakan Privasi SalApp
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Berlaku untuk aplikasi <strong>SalApp Wali</strong> (<code>com.salapp.portal</code>) dan{' '}
            <strong>SalApp Asatidz</strong> (<code>id.ponpes.salmanassalam.asatidz</code>).
            Diperbarui terakhir: 25 Desember 2026.
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">1. Informasi yang Kami Kumpulkan</h2>
          <p>
            Aplikasi SalApp digunakan khusus oleh lingkungan internal Pesantren Sains Salman Assalam
            (wali santri, ustadz/pegawai, dan pengelola pesantren). Data yang diproses meliputi:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Identitas Akun:</strong> Nama lengkap, Nomor Induk Santri (NIS) atau Nomor Induk
              Pegawai (NIP), kelas/jabatan, dan nomor WhatsApp wali (opsional untuk laporan).
            </li>
            <li>
              <strong>Data Akademik &amp; Keuangan:</strong> Catatan tabungan santri, tagihan pendidikan,
              riwayat transaksi kantin/warung, setoran tahfidz, absensi, dan nilai raport.
            </li>
            <li>
              <strong>Lokasi GPS &amp; Kamera (khusus SalApp Asatidz):</strong> Hanya diakses saat
              pegawai melakukan absensi kehadiran untuk memverifikasi lokasi di area pesantren dan
              foto bukti kehadiran. Kami tidak melacak lokasi di latar belakang.
            </li>
            <li>
              <strong>Token Notifikasi:</strong> Digunakan untuk mengirimkan pemberitahuan transaksi,
              tagihan, pengumuman pesantren, atau jadwal.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">2. Penggunaan &amp; Keamanan Data</h2>
          <p>
            Seluruh data disimpan secara aman menggunakan autentikasi terenkripsi (JWT) dan pembatasan
            akses berbasis peran (Row Level Security). Kami <strong>tidak pernah menjual, menyewakan,
            atau membagikan</strong> data pribadi santri, wali, maupun pegawai kepada pihak ketiga
            untuk keperluan iklan.
          </p>
          <p>
            Untuk transaksi pembayaran biaya pendidikan dan tabungan santri pada SalApp Wali, aplikasi
            terhubung dengan penyedia layanan gerbang pembayaran resmi (WijayaPay) guna menerbitkan
            kode QRIS atau Virtual Account.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">3. Penghapusan Akun &amp; Hak Pengguna</h2>
          <p>
            Akun santri dan pegawai dikelola secara resmi oleh Tata Usaha dan Bendahara Pesantren
            Sains Salman Assalam. Wali santri atau pegawai yang ingin memperbarui data, mengganti
            kata sandi, atau mengajukan penonaktifan/penghapusan akun setelah lulus atau berhenti
            bertugas dapat menghubungi pengelola resmi melalui kontak berikut:
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm space-y-1">
            <p>
              <strong>Pengelola:</strong> Pesantren Sains Salman Assalam Cirebon
            </p>
            <p>
              <strong>WhatsApp Admin / Bendahara:</strong> +62 821-1750-6057
            </p>
            <p>
              <strong>Situs Resmi:</strong> https://salapp.ponpes.id
            </p>
          </div>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">4. Perubahan Kebijakan</h2>
          <p>
            Kebijakan privasi ini dapat diperbarui sewaktu-waktu sesuai kebutuhan operasional pesantren
            atau ketentuan Google Play. Versi terbaru akan selalu tersedia pada halaman ini.
          </p>
        </section>
      </div>
    </main>
  );
}
