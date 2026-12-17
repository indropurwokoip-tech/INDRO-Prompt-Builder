# INDRO Prompt Builder

Web app sederhana untuk mengubah narasi/skenario menjadi prompt terstruktur dengan framework **INDRO**:

- **I — Instruction**: perintah inti
- **N — Narrative**: konteks, audiens, tujuan
- **D — Data**: fakta, batasan, contoh, angka
- **R — Role**: peran AI
- **O — Output**: format hasil yang diinginkan

## Fitur MVP
- Input narasi bebas (gaya chat)
- Draft INDRO otomatis (heuristik + template, tanpa API key)
- Deteksi template otomatis + bisa diganti manual
- Status tiap blok: `Cukup` / `Perlu detail`
- Maks. 3 pertanyaan klarifikasi per putaran
- Edit manual 5 blok INDRO
- Reset per blok atau reset semua blok
- Tombol **Isi contoh jawaban** saat ada pertanyaan klarifikasi
- 2 mode salin: **INDRO berlabel** dan **Prompt utuh**
- Riwayat lokal di browser (localStorage)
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
