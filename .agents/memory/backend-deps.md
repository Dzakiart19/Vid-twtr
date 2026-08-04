---
name: Backend dependency resolution
description: Dependencies backend di-resolve dari root node_modules, bukan backend/node_modules. Aturan penambahan package baru.
---

## Rule

`backend/package.json` mendaftarkan dependencies (`axios`, `cors`, `dotenv`, `express`). Saat ini `backend/node_modules/` **tidak ada** — Replit me-resolve modules dari root `node_modules/` yang ter-install via root `package.json`.

Workflow `node backend/index.js` berjalan dari root, sehingga Node.js module resolution naik ke root `node_modules/` dan menemukan packages yang dibutuhkan.

**Why:** Arsitektur ini bekerja di Replit dev. Jika di-deploy standalone (jalankan `node index.js` dari dalam folder `backend/`), maka `npm install` harus dijalankan di dalam `backend/` terlebih dahulu agar `backend/node_modules/` terisi.

**How to apply:** Setiap kali menambah package baru yang dipakai di `backend/`:
1. Tambahkan ke `backend/package.json` dependencies.
2. Jalankan `npm install` dari root (atau `cd backend && npm install`).
3. Verifikasi server masih bisa start dengan `node backend/index.js`.
