# Zeno — audit, gap, dan rencana (pengganti Ask Labs)

Tanggal: 2026-12-04. Branch: `feat/zeno-assistant`.

## 1. Audit kondisi awal

Baseline: `bun run typecheck` bersih, 120 test lolos. Tidak satu pun test menyentuh Ask Labs selain stream pacer.

### Kritis

| # | Temuan | Bukti | Dampak |
|---|---|---|---|
| K1 | Database produksi (Neon) berisi 0 proyek, 0 research, 0 team | query read-only | Tidak ada yang bisa disitasi; pertanyaan "apa yang kalian bangun" dijawab "not publicly specified" |
| K2 | Layanan, proses, stack, pipeline, kontak, profil publik tidak masuk knowledge base | `ask-labs.ts`, `vector-store.ts` | Informasi yang tampil di situs tidak diketahui asisten |
| K3 | History assistant > 2000 karakter atau kosong ditolak server (`max(2000)`, `min(1)`) | `chat.ts` skema, `useAskLabs.ts` | Percakapan lanjutan gagal 400 setelah satu jawaban panjang atau setelah Stop |
| K4 | Setelah code block pertama, sisa jawaban dibuang (`break`) | `MarkdownLite.tsx` `splitBlocks` | Jawaban terpotong |
| K5 | Teks di-escape HTML lalu di-escape lagi oleh React | `MarkdownLite.tsx` | Muncul `&#39;`, `&amp;` di layar |
| K6 | Highlight code membungkus setiap token dalam `div` sendiri | `MarkdownLite.tsx` `CodeBlock` | Code block rusak per baris |

### Tinggi

| # | Temuan |
|---|---|
| T1 | `project.embedding` tidak ada di schema maupun database; query vektor proyek selalu gagal diam-diam |
| T2 | `buildResourceEmbedding` / `reindexAll` tidak pernah dipanggil; retrieval selalu jatuh ke keyword |
| T3 | Keyword search mencari di JSON Tiptap mentah (kata seperti `type`, `text` cocok ke semua) dan tanpa stopword |
| T4 | `filter(async ...)` selalu truthy, jadi filter visibilitas tidak bekerja (tertolong filter status saat hydrate) |
| T5 | Sitasi tidak ada: sumber ditempel utuh di bawah jawaban, tidak terhubung ke kalimat, tidak sampai ke bagian halaman |
| T6 | Tabel, blockquote, nested list, dan diagram tidak dirender |
| T7 | Klik sumber memindahkan halaman tetapi dialog tetap menutupi |
| T8 | Stream LLM tidak dibatalkan saat pengunjung menutup/stop; pesan error provider diteruskan ke klien |
| T9 | Error HTTP tampil sebagai JSON mentah; tidak ada retry, copy, regenerate, atau persistensi |

### Sedang

- "System trace" menampilkan diagnostik internal ke pengunjung.
- `/api/ask-labs/sources` dan `/brief` tidak dipakai UI; `sources` tanpa rate limit.
- Garis aksen satu sisi pada daftar sumber, titik "traffic light" di code block chat.
- Textarea dinonaktifkan saat streaming sehingga fokus hilang.
- Dialog beserta renderer ikut bundle awal semua halaman publik.
- Identitas visual generik (ikon `Sparkles` / `Bot`).

## 2. Gap terhadap target

| Target | Awal | Rencana |
|---|---|---|
| Nama dan karakter | "Ask Labs", ikon generik | Zeno, planet Saturnus oranye dengan wajah, cincin dan orbit kedua membentuk silang |
| Markdown | parser sendiri yang rusak | `react-markdown` + `remark-gfm` |
| Flow | tidak ada | subset Mermaid `flowchart` diparse dan dilayout sendiri, tanpa library diagram |
| Sitasi | daftar tanpa kaitan | nomor `[n]` per kalimat, popover pratinjau, daftar sumber, deep link ke bagian |
| Sumber | proyek + research | proyek, research, layanan, proses/lab, team, kontak, profil publik |
| Retrieval | vektor mati + keyword mentah | BM25 per bagian, perluasan istilah Indonesia ke Inggris, boost halaman aktif |
| Ketahanan | history gagal, error mentah | history dipangkas, abort, error aman, retry, persistensi sesi |

## 3. Keputusan

- **Retrieval leksikal in-memory, bukan embedding.** Korpus puluhan dokumen, deterministik, bisa dites, dan tidak butuh migrasi atau tulis ke Neon. Batasnya: parafrase jauh bisa luput; ditutup dengan hint jenis sumber dan glosarium.
- **Renderer flow sendiri.** Mermaid menambah ratusan KB; `flowchart` cukup untuk alur proses dan arsitektur. Sintaks di luar subset tampil sebagai code block.
- **Link hanya untuk URL yang ada di sumber.** URL karangan model dirender sebagai teks.
- **Tanpa perubahan schema.** `vector-store.ts` tetap dipakai `/api/ai/*` dan di luar scope.

## 4. Struktur

- `src/lib/zeno/` — `types`, `corpus`, `retrieval`, `prompt`, `citations`, `flowchart`, `conversation`, `stream`, `rate-limit`, `knowledge.server`
- `src/hooks/useZeno.ts`
- `src/components/zeno/`
- `src/routes/api/zeno/chat.ts`
- Dihapus: `components/asklabs/`, `hooks/useAskLabs.ts`, `lib/ask-labs.ts`, `routes/api/ask-labs/`, `components/ai/MarkdownLite.tsx`

## 5. Urutan kerja dan verifikasi

1. Core murni beserta unit test.
2. Route API.
3. UI: karakter, markdown, flow, sitasi, composer, state.
4. Hapus Ask Labs, rename referensi, perbarui `AGENTS.md`.
5. `typecheck`, `test`, `build`, probe API live, cek visual dua tema desktop dan mobile.

## 6. Di luar scope

- Mengisi konten proyek/research di Neon (butuh konten asli dari owner).
- `/api/ai/chat` dan `/api/ai/related`.
- Commit, push, dan deploy tanpa persetujuan owner.

## 7. Hasil verifikasi

- Unit test, typecheck, build.
- API live dengan LLM terkonfigurasi: flow, tabel Bahasa Indonesia, history panjang, pertanyaan di luar sumber, input tidak valid.
- Database sementara berisi fixture: sitasi proyek dan research sampai anchor bagian.
- Browser lokal: dark dan light, 1280 px dan 390 px, popover sitasi, navigasi sumber, Stop, error 429 dan retry, persistensi percakapan.
- Belum diuji: produksi, Safari/iOS, screen reader.
