// pdf.ts

import { formatRupiah, formatDate, getMonthName } from './finance'; // Pastikan path ini sesuai
import type { CustomerPreviewPayload } from '@/types/preview';

async function getJsPDF() {
  const jsPDF = (await import('jspdf')).default;
  await import('jspdf-autotable');
  return jsPDF;
}

// ─── TEMA & WARNA ───────────────────────────────────────────────────────────
const BRAND_COLOR: [number, number, number] = [15, 23, 42]; // slate-900
const HL_COLOR: [number, number, number] = [37, 99, 235]; // blue-600
const SUCCESS_COLOR: [number, number, number] = [22, 163, 74]; // green-600
const WARNING_COLOR: [number, number, number] = [180, 83, 9]; // amber-700
const BONUS_COLOR: [number, number, number] = [126, 34, 206]; // purple-700
const TEXT_MUTED: [number, number, number] = [100, 116, 139]; // slate-500

// ─── HELPER FUNCTIONS ───────────────────────────────────────────────────────

function addHeader(doc: any, title: string, subtitle?: string): number {
  doc.setFillColor(...BRAND_COLOR);
  doc.rect(0, 0, 210, 15, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('HL SALES & RECEIVABLES', 14, 10);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 28);

  if (subtitle) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(subtitle, 14, 34);
  }

  const printed = `Dicetak: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(printed, 196, 28, { align: 'right' });

  return 42;
}

function addNoticeBox(doc: any, startY: number, text: string): number {
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, startY, 182, 12, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...SUCCESS_COLOR);
  doc.text('INFO:', 18, startY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(text, 28, startY + 7);

  return startY + 18;
}

function addSummaryBox(doc: any, startY: number, title: string, summaryRows: [string, string, [number, number, number]?][]): number {
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, startY);

  const boxY = startY + 4;
  const boxH = summaryRows.length * 7 + 6;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, boxY, 182, boxH, 2, 2, 'FD');

  let y = boxY + 7;
  for (const [label, value, color] of summaryRows) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(label, 18, y);

    doc.setFont('helvetica', 'bold');
    if (color) doc.setTextColor(...color);
    else doc.setTextColor(15, 23, 42);

    doc.text(value, 192, y, { align: 'right' });

    doc.setDrawColor(241, 245, 249);
    doc.line(18, y + 2, 192, y + 2);

    y += 7;
  }

  return boxY + boxH + 10;
}

function addFooter(doc: any) {
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Halaman ${i} dari ${pageCount}`, 196, 290, { align: 'right' });
    doc.text('HL Internal Finance — Dokumen Rahasia', 14, 290);
  }
}

// ─── 1. TRANSACTION LIST PDF (CUSTOMER DETAIL) ──────────────────────────────
export async function downloadTransactionsPDF(
  customer: { nama: string; bonus_threshold: number },
  transactions: any[],
  monthKey: string

) {

  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const [year, month] = monthKey.split('-');
  const monthLabel = `${getMonthName(parseInt(month))} ${year}`;

  let nextY = addHeader(doc, `Laporan Pelanggan — ${customer.nama}`, `Periode: ${monthLabel}`);
  nextY = addNoticeBox(doc, nextY, 'Cash Basis: Omzet, laba, dan bonus dihitung hanya dari transaksi berstatus Lunas.');

  // ─── TABLE FIRST ───
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('RIWAYAT TRANSAKSI', 14, nextY + 6);

  const tableData = transactions.map((tx: any) => [
    formatDate(tx.tanggal),
    tx.nomor_bon,
    tx.is_bonus ? 'Bonus' : 'Regular',
    tx.status,
    tx.is_bonus ? 'GRATIS' : formatRupiah(tx.omzet_total + tx.ongkir),
    tx.status === 'Lunas' && tx.tanggal_pelunasan ? formatDate(tx.tanggal_pelunasan) : '–',
  ]);

  (doc as any).autoTable({
    startY: nextY + 10,
    head: [['Tanggal', 'No. Bon', 'Tipe', 'Status', 'Tagihan', 'Tgl Lunas']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell: (data: any) => {
      if (data.section === 'body') {
        const isBonus = tableData[data.row.index]?.[2] === 'Bonus';
        const status = tableData[data.row.index]?.[3];
        if (isBonus) data.cell.styles.fillColor = [250, 245, 255];
        if (data.column.index === 3) {
          data.cell.styles.textColor = status === 'Lunas' ? SUCCESS_COLOR : WARNING_COLOR;
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 12;

  // ─── SUMMARY BOX SECOND ───
  const normal = transactions.filter(t => !t.is_bonus);
  const lunas = normal.filter(t => t.status === 'Lunas');
  const piutang = normal.filter(t => t.status === 'Piutang');

  const totalPiutang = piutang.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0);
  const totalPaid = lunas.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0);
  const totalOmzet = lunas.reduce((s: number, t: any) => s + t.omzet_total, 0);
  const totalLaba = lunas.reduce((s: number, t: any) => s + t.laba_total, 0);

  addSummaryBox(doc, finalY, 'RINGKASAN FINANSIAL PERIODE INI', [
    ['Total Omzet Bersih (Lunas)', formatRupiah(totalOmzet), HL_COLOR],
    ['Total Laba Bersih HL', formatRupiah(totalLaba), SUCCESS_COLOR],
    ['Outstanding Piutang', formatRupiah(totalPiutang), WARNING_COLOR],
    ['Total Kas Masuk', formatRupiah(totalPaid), BONUS_COLOR],
  ]);

  addFooter(doc);
  doc.save(`Laporan_Pelanggan_${customer.nama.replace(/\s+/g, '_')}_${monthKey}.pdf`);
}

// ─── 2. SINGLE TRANSACTION PDF ──────────────────────────────────────────────
export async function downloadSingleTransactionPDF(tx: any) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let nextY = addHeader(doc, `Detail Transaksi: ${tx.nomor_bon}`, `Pelanggan: ${tx.customer?.nama}`);

  // Catatan: Untuk Single Bon, Informasi tetap diletakkan di atas sebelum line items.
  const metaRows: [string, string, [number, number, number]?][] = [
    ['Tanggal Bon', formatDate(tx.tanggal)],
    ['Status Transaksi', tx.status.toUpperCase(), tx.status === 'Lunas' ? SUCCESS_COLOR : WARNING_COLOR],
    ['Deskripsi', tx.deskripsi || '–'],
  ];

  if (tx.status === 'Lunas' && tx.tanggal_pelunasan) {
    metaRows.push(['Tanggal Pelunasan', formatDate(tx.tanggal_pelunasan), SUCCESS_COLOR]);
  }
  if (tx.is_bonus) {
    metaRows.push(['Jenis Transaksi', 'BON BONUS (Gratis)', BONUS_COLOR]);
  }

  nextY = addSummaryBox(doc, nextY, 'INFORMASI BON', metaRows);

  const lineData = (tx.lines || []).map((l: any) => [
    l.product_nama,
    l.product_tipe,
    l.quantity,
    tx.is_bonus ? 'Rp 0' : formatRupiah(l.discounted_unit_price),
    l.discount_steps?.length > 0 && !tx.is_bonus ? l.discount_steps.map((d: number) => `${d}%`).join('→') : '–',
    tx.is_bonus ? 'Rp 0' : formatRupiah(l.line_omzet),
  ]);

  (doc as any).autoTable({
    startY: nextY,
    head: [['Produk', 'Tipe', 'Qty', 'Harga/Unit', 'Diskon', 'Subtotal']],
    body: lineData,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  if (finalY > 240) doc.addPage();
  const ty = finalY > 240 ? 20 : finalY;

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(100, ty, 96, 28, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Total Omzet', 106, ty + 7);
  doc.text(tx.is_bonus ? 'Rp 0' : formatRupiah(tx.omzet_total), 192, ty + 7, { align: 'right' });

  doc.text('Ongkir', 106, ty + 14);
  doc.text(tx.is_bonus ? 'Rp 0' : formatRupiah(tx.ongkir), 192, ty + 14, { align: 'right' });

  doc.setDrawColor(186, 230, 253);
  doc.line(106, ty + 18, 192, ty + 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...HL_COLOR);
  doc.text('TOTAL TAGIHAN', 106, ty + 24);
  doc.text(tx.is_bonus ? 'Rp 0 (Gratis)' : formatRupiah(tx.omzet_total + tx.ongkir), 192, ty + 24, { align: 'right' });

  addFooter(doc);
  doc.save(`Bon_${tx.nomor_bon.replace(/\s+/g, '_')}.pdf`);
}

// ─── 3. CUSTOMER PREVIEW PDF ─────────────────────────────────────────────────────
export async function downloadCustomerPreviewPDF(payload: CustomerPreviewPayload) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let nextY = addHeader(doc, payload.title, payload.subtitle);
  nextY = addNoticeBox(doc, nextY, 'Cash Basis: Omzet, laba, dan bonus dihitung hanya dari transaksi berstatus Lunas.');

  // ─── TABLE FIRST ───
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('RIWAYAT TRANSAKSI BULAN INI', 14, nextY + 6);

  const tableData = payload.transactions.map(tx => [
    formatDate(tx.tanggal),
    tx.nomorBon,
    tx.isBonus ? 'Bonus' : 'Regular',
    tx.status,
    tx.isBonus ? 'GRATIS' : formatRupiah(tx.tagihan),
    tx.tanggalPelunasan ? formatDate(tx.tanggalPelunasan) : '–',
  ]);

  (doc as any).autoTable({
    startY: nextY + 10,
    head: [['Tanggal', 'No. Bon', 'Tipe', 'Status', 'Tagihan', 'Tgl Lunas']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell: (data: any) => {
      if (data.section === 'body') {
        const isBonus = tableData[data.row.index]?.[2] === 'Bonus';
        const status = tableData[data.row.index]?.[3];
        if (isBonus) data.cell.styles.fillColor = [250, 245, 255];
        if (data.column.index === 3) {
          data.cell.styles.textColor = status === 'Lunas' ? SUCCESS_COLOR : WARNING_COLOR;
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 12;

  // ─── SUMMARY BOX SECOND ───
  addSummaryBox(doc, finalY, 'RINGKASAN FINANSIAL PERIODE INI', [
    ['Omzet Bersih (Lunas)', formatRupiah(payload.summary.omzetLunas), HL_COLOR],
    ['Laba Bersih HL', formatRupiah(payload.summary.labaLunas), SUCCESS_COLOR],
    ['Outstanding Piutang', formatRupiah(payload.summary.piutangOutstanding), WARNING_COLOR],
    ['Total Kas Masuk', formatRupiah(payload.summary.totalPaid), BONUS_COLOR],
    ['Omzet LM', formatRupiah(payload.summary.omzetLm)],
    ['Omzet BR', formatRupiah(payload.summary.omzetBr)],
  ]);

  addFooter(doc);
  const safeMonth = payload.monthKey.replace(/[^\w-]+/g, '_');
  doc.save(`Laporan_Pelanggan_${payload.customerName.replace(/\s+/g, '_')}_${safeMonth}.pdf`);
}

// ─── 4. REPORT PDF (DASHBOARD) ──────────────────────────────────────────────
export async function downloadReportPDF(
  title: string,
  summary: { omzetLunas: number; labaLunas: number; piutangOutstanding: number; totalPaid: number; omzetLm: number; omzetBr: number; },
  monthlyData: Array<{ label: string; omzet: number; laba: number; piutang: number; paid: number; omzetLm: number; omzetBr: number; }>,
  year?: number,
  month?: number
) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const subtitle = [year ? `Tahun ${year}` : 'Semua Tahun', month ? getMonthName(month) : 'Semua Bulan'].join(' · ');

  let nextY = addHeader(doc, title, subtitle);
  nextY = addNoticeBox(doc, nextY, 'Sistem Akuntansi Cash Basis: Omzet dan laba diakui hanya dari transaksi Lunas.');

  // ─── TABLE FIRST ───
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('REKAP PER BULAN', 14, nextY + 6);

  const tableData = monthlyData.map((row) => [
    row.label,
    formatRupiah(row.omzet),
    formatRupiah(row.omzetLm),
    formatRupiah(row.omzetBr),
    formatRupiah(row.laba),
    formatRupiah(row.piutang),
    formatRupiah(row.paid),
  ]);

  (doc as any).autoTable({
    startY: nextY + 10,
    head: [['Bulan', 'Omzet', 'LM', 'BR', 'Laba', 'Piutang', 'Dibayar']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 3, textColor: [30, 41, 59], lineColor: [226, 232, 240], lineWidth: 0.1 },
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right', textColor: HL_COLOR },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', textColor: SUCCESS_COLOR },
      5: { halign: 'right', textColor: WARNING_COLOR },
      6: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 12;

  // ─── SUMMARY BOX SECOND ───
  addSummaryBox(doc, finalY, 'RINGKASAN LAPORAN', [
    ['Total Omzet (Lunas)', formatRupiah(summary.omzetLunas), HL_COLOR],
    ['Total Laba HL', formatRupiah(summary.labaLunas), SUCCESS_COLOR],
    ['Piutang Outstanding', formatRupiah(summary.piutangOutstanding), WARNING_COLOR],
    ['Total Kas Masuk', formatRupiah(summary.totalPaid), BONUS_COLOR],
    ['Total Omzet LM', formatRupiah(summary.omzetLm)],
    ['Total Omzet BR', formatRupiah(summary.omzetBr)],
  ]);

  addFooter(doc);
  doc.save(`Laporan_Keuangan_HL_${Date.now()}.pdf`);
}