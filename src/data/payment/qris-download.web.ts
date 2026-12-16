/**
 * Versi web: unduh QRIS sebagai file lewat browser. Kalau fetch diblokir CORS,
 * gambar dibuka di tab baru supaya pengguna bisa menyimpannya manual.
 */

export type QrisDownloadResult = 'saved' | 'denied' | 'failed';

export async function downloadQris(
  qrUrl: string,
  orderNumber: string,
): Promise<QrisDownloadResult> {
  const fileName = `qris-${orderNumber.replace(/[^a-zA-Z0-9-_]/g, '_')}.png`;

  try {
    const response = await fetch(qrUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const objectUrl = URL.createObjectURL(await response.blob());

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return 'saved';
  } catch {
    window.open(qrUrl, '_blank', 'noopener');
    return 'saved';
  }
}
