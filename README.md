# Personal Finance Tracker — Backend API

Backend aplikasi pengelolaan keuangan pribadi (**Studi Kasus 7 — Personal Finance Tracker**) yang dibangun menggunakan **NestJS**, **TypeORM**, dan **PostgreSQL**.

## Fitur Utama

1. **Users (`/users`)** — Pengelolaan data pengguna (password di-hash dengan `bcrypt` dan tidak pernah dikembalikan dalam response).
2. **Accounts (`/accounts`)** — Pengelolaan akun keuangan (`CASH`, `BANK`, `E_WALLET`, `OTHER`) beserta perhitungan saldo terkini (`GET /accounts/:id/balance`).
3. **Categories (`/categories`)** — Pengelolaan kategori pemasukan (`INCOME`) dan pengeluaran (`EXPENSE`) per pengguna.
4. **Transactions (`/transactions`)** — Pencatatan, daftar, detail, pembaruan, penghapusan, serta ringkasan transaksi (`GET /transactions/summary`) dengan validasi kesesuaian tipe kategori dan kepemilikan pengguna.
5. **Budgets (`/budgets`)** — Pengelolaan anggaran berdasarkan periode dan kategori (opsional) serta perhitungan **realisasi anggaran** (`GET /budgets/realization` dan `GET /budgets/:id/realization`) dari data transaksi pengeluaran.

## Struktur Proyek

```text
personal_finance_tracker/
├── docs/
│   ├── ERD.md                    # Desain database, ERD (Mermaid), dan aturan bisnis
│   ├── API_SPECIFICATION.md      # Spesifikasi lengkap seluruh endpoint API
│   └── postman_collection.json   # Postman Collection v2.1 siap impor
├── src/
│   ├── common/enums/             # Enum AccountType & TransactionType
│   ├── users/                    # Modul Users (entity, dto, service, controller, spec)
│   ├── accounts/                 # Modul Accounts (entity, dto, service, controller, spec)
│   ├── categories/               # Modul Categories (entity, dto, service, controller, spec)
│   ├── transactions/             # Modul Transactions (entity, dto, service, controller, spec)
│   ├── budgets/                  # Modul Budgets (entity, dto, service, controller, spec)
│   ├── app.module.ts             # Konfigurasi ConfigModule, TypeOrmModule, & modul fitur
│   └── main.ts                   # Bootstrap NestJS & Global ValidationPipe
├── docker-compose.yml            # Container PostgreSQL 16
├── .env.example                  # Template environment variables
└── package.json
```

## Prasyarat

- **Node.js** v20+ dan **npm**
- **Docker** & **Docker Compose** (atau PostgreSQL 16 lokal)

## Instalasi & Menjalankan Aplikasi

### 1. Clone & Install Dependency

```bash
npm install
```

### 2. Konfigurasi Environment Variables

Salin file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi konfigurasi default (sesuai `docker-compose.yml`):

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=superadmin1234
DB_NAME=my_finance_tracker
DB_SYNCHRONIZE=true
```

Konfigurasi environment divalidasi otomatis saat startup menggunakan `Joi` di `src/app.module.ts`.

### 3. Menjalankan Database PostgreSQL (Docker)

```bash
docker compose up -d
```

Untuk memastikan container berjalan:

```bash
docker compose ps
```

### 4. Sinkronisasi / Migrasi Schema Database

Pada mode development (`DB_SYNCHRONIZE=true`), TypeORM secara otomatis membuat dan menyinkronkan 5 tabel beserta foreign key (`users`, `accounts`, `categories`, `transactions`, `budgets`) saat aplikasi dijalankan pertama kali (`autoLoadEntities: true`).

> Untuk lingkungan produksi, ubah `DB_SYNCHRONIZE=false` dan kelola perubahan skema melalui TypeORM Migrations.

### 5. Menjalankan Aplikasi

```bash
# Development (watch mode)
npm run start:dev

# Build production
npm run build
npm run start:prod
```

Aplikasi akan berjalan di `http://localhost:3000`.

## Pengujian

### Unit Test & Linter

```bash
# Menjalankan seluruh unit test (Vitest)
npm test

# Memeriksa linter (Oxlint)
npm run lint

# Build TypeScript
npm run build
```

### Pengujian API dengan Postman

1. Pastikan PostgreSQL dan server NestJS (`npm run start:dev`) sudah berjalan.
2. Impor file [`docs/postman_collection.json`](./docs/postman_collection.json) ke Postman.
3. Jalankan folder secara berurutan (`1. Users` → `7. Cleanup`) atau gunakan **Collection Runner**. Variabel seperti `userId`, `accountId`, `expenseCategoryId`, `incomeCategoryId`, `transactionId`, dan `budgetId` akan terisi otomatis oleh test script Postman.

## Dokumentasi Lengkap

- **ERD & Aturan Bisnis:** [`docs/ERD.md`](./docs/ERD.md)
- **API Specification:** [`docs/API_SPECIFICATION.md`](./docs/API_SPECIFICATION.md)
- **Postman Collection:** [`docs/postman_collection.json`](./docs/postman_collection.json)
