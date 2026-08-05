---
name: Express 5 wildcard routing
description: Wildcard anonim `/api/*` crash di Express 5 production — cara yang benar untuk catch-all routes.
---

## Masalah

Production deploy crash dengan error:
```
PathError [TypeError]: Missing parameter name at index 6: /api/*
  at backend/routes/misc.js
```

Root cause: **Express 5** (di `backend/package.json`) pakai `path-to-regexp` v8+ yang tidak menerima wildcard anonim `*`. Dev environment pakai Express 4 dari root `node_modules/` sehingga tidak crash di lokal.

## Rule

| Konteks | Salah | Benar |
|---------|-------|-------|
| `router.use()` catch-all | `router.use('/api/*', ...)` | `router.use('/api', ...)` |
| `router.get()` named wildcard | `router.get('/video/*', ...)` | `router.get('/video/*path', ...)` |

**Why:** `router.use('/api', handler)` di Express melakukan prefix matching — semua request dengan path diawali `/api` ditangkap. Ini sudah cukup untuk catch-all JSON 404.

## How to apply

Setiap kali menulis route catch-all untuk API di Express 5:
- Jangan pakai `/*` tanpa nama parameter
- Untuk `router.use()`: cukup tulis prefix tanpa wildcard → `router.use('/api', ...)`
- Untuk `router.get/post/etc()`: pakai named param → `router.get('/files/*filepath', ...)`
