import { Link } from "react-router"

// Fallback untuk route yang tidak terdaftar (link lama / salah ketik) —
// sebelumnya tampil layar putih kosong.
export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-white px-6 text-center font-sans text-[#1a1a1a] antialiased">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#7c6d2a]">404</p>
      <h1 className="text-2xl font-bold sm:text-3xl">Halaman tidak ditemukan</h1>
      <p className="max-w-md text-sm text-[#4a4a4a]">
        Halaman yang Anda tuju tidak ada atau sudah dipindahkan.
      </p>
      <Link
        to="/"
        className="rounded-sm border border-[#7c6d2a] px-4 py-2 text-sm font-bold text-[#7c6d2a] transition-colors hover:bg-[#7c6d2a] hover:text-white"
      >
        Kembali ke beranda
      </Link>
    </div>
  )
}
