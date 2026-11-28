import { isApiError } from "@/lib/api";

export function adminErrorMessage(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    if (error.status === 403) return "Akses ditolak. Akun ini tidak memiliki izin yang diperlukan.";
    if (error.status === 404) return "Data tidak ditemukan atau sudah dihapus.";
    if (error.status === 409) {
      return "Data berubah atau bertentangan dengan data terbaru. Muat ulang sebelum mencoba kembali.";
    }
    if (error.status === 422) return error.message || "Periksa kembali data yang dimasukkan.";
    if (error.status >= 500) return "Server gagal memproses permintaan. Coba lagi nanti.";
    return error.message || fallback;
  }

  if (error instanceof TypeError) {
    return "Koneksi ke server gagal. Periksa jaringan dan coba lagi.";
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export function adminValidationMessages(error: unknown): string[] {
  if (!isApiError(error) || !error.errors) return [];
  return Object.entries(error.errors).flatMap(([field, messages]) =>
    messages.map((message) => `${field}: ${message}`),
  );
}
