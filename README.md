# INDRO Prompt Builder

Web app sederhana untuk mengubah narasi/skenario menjadi prompt terstruktur dengan framework **INDRO**:

- **I — Instruction**: perintah inti
- **N — Narrative**: konteks, audiens, tujuan
- **D — Data**: fakta, batasan, contoh, angka
- **R — Role**: peran AI
- **O — Output**: format hasil yang diinginkan

## Fitur MVP
- Input narasi bebas (gaya chat) + contoh use-case sekali klik
- Draft INDRO otomatis (heuristik + template, tanpa API key)
- Deteksi template otomatis + bisa diganti manual
- Kartu template visual (ikon + deskripsi + contoh sekali klik), tersinkron dengan dropdown template
- Status tiap blok: `Cukup` / `Perlu detail`, plus indikator kelengkapan `x/5 blok cukup`
- Tombol Salin melayang di layar kecil/mobile begitu draft bermakna pertama dibuat (klik kartu template saja tidak membuat entri riwayat)
- 1 pertanyaan klarifikasi per giliran (Mode Cak IP), dengan banner klarifikasi yang jelas
- Edit manual 5 blok INDRO (blok inti I/D/O dibuka, N/R bisa diringkas)
- Reset per blok atau reset semua blok
- Tombol **Isi contoh jawaban** saat ada pertanyaan klarifikasi
- 2 mode salin: **INDRO berlabel** dan **Prompt utuh**
- Tautan cepat ke ChatGPT / Gemini / Claude setelah menyalin
- Indikator 3 langkah (tulis → cek draft → salin)
- Mode Cak IP sebagai satu-satunya mode (tanya-jawab satu per satu, panel draft muncul setelah draft dibuat)
- Satu laman mengalir di semua ukuran layar: panel kiri/kanan berdampingan di desktop dengan satu scroll halaman (tanpa panel sticky/scroll internal), bertumpuk di layar kecil
- Tema gelap sebagai default pengguna baru (pilihan terang/gelap lewat tombol tema tetap diingat) + tipografi Manrope
- Riwayat lokal di browser (localStorage), tersembunyi dalam panel ringkas
- Ekspor / impor riwayat sebagai file JSON
- Siap deploy sebagai situs statis (GitHub Pages)

## Menjalankan lokal
Karena proyek memakai ES module, jalankan lewat server statis (bukan `file://`):

```bash
# Python
python -m http.server 8080

# Node (jika ada npx)
npx serve .
```

Atau gunakan server statis lain. Lalu buka `http://localhost:8080`.

## Deploy ke GitHub Pages
1. Push repo ke GitHub (branch `main`).
2. Buka **Settings > Pages**.
3. Pilih **Source: GitHub Actions**.
4. Workflow `.github/workflows/deploy.yml` akan men-deploy situs.

## Catatan
- MVP ini tidak memakai API key dan tidak mengirim data ke server.
- Riwayat prompt tersimpan di browser masing-masing user.
