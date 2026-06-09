import { formatRupiah, formatDate, getMonthName } from './finance';

async function getJsPDF() {
  const jsPDF = (await import('jspdf')).default;
  await import('jspdf-autotable');
  return jsPDF;
}

const HL_COLOR: [number, number, number] = [2, 132, 199]; // sky-600
const BONUS_COLOR: [number, number, number] = [124, 58, 237]; // violet-600

function addHeader(doc: any, title: string, subtitle?: string) {
  // Brand bar
  doc.setFillColor(...HL_COLOR);
  doc.rect(0, 0, 210, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('HL Internal Finance', 14, 11);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistem Manajemen Penjualan & Piutang', 14, 16);

  // Title block
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 30);

  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, 14, 37);
  }

  const printed = `Dicetak: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(printed, 196, 37, { align: 'right' });
}

function addSummaryBox(doc: any, startY: number, summaryRows: [string, string][]): number {
  const boxH = summaryRows.length * 8 + 10;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, startY, 182, boxH, 3, 3, 'FD');

  let y = startY + 8;
  for (const [label, value] of summaryRows) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(label, 20, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(value, 192, y, { align: 'right' });
    y += 8;
  }

  return startY + boxH + 6;
}

// ─── Transaction list PDF (customer detail) ──────────────────────────────────
export async function downloadTransactionsPDF(
  customer: { nama: string; bonus_threshold: number },
  transactions: any[],
  monthKey: string
) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const [year, month] = monthKey.split('-');
  const monthLabel = `${getMonthName(parseInt(month))} ${year}`;

  addHeader(doc, `Laporan Piutang — ${customer.nama}`, monthLabel);

  const normal = transactions.filter(t => !t.is_bonus);
  const lunas = normal.filter(t => t.status === 'Lunas');
  const piutang = normal.filter(t => t.status === 'Piutang');

  const totalPiutang = piutang.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0);
  const totalPaid = lunas.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0);
  const totalOmzet = lunas.reduce((s: number, t: any) => s + t.omzet_total, 0);
  const totalLaba = lunas.reduce((s: number, t: any) => s + t.laba_total, 0);

  const nextY = addSummaryBox(doc, 42, [
    ['Total Piutang', formatRupiah(totalPiutang)],
    ['Total Sudah Dibayar', formatRupiah(totalPaid)],
    ['Total Omzet (Lunas)', formatRupiah(totalOmzet)],
    ['Total Laba HL (Lunas)', formatRupiah(totalLaba)],
  ]);

  const tableData = normal.map((tx: any) => [
    formatDate(tx.tanggal),
    tx.nomor_bon,
    tx.status === 'Lunas' ? 'Lunas' : 'Piutang',
    tx.status === 'Lunas' && tx.tanggal_pelunasan ? formatDate(tx.tanggal_pelunasan) : '–',
    formatRupiah(tx.omzet_total),
    formatRupiah(tx.ongkir),
    formatRupiah(tx.omzet_total + tx.ongkir),
  ]);

  (doc as any).autoTable({
    startY: nextY,
    head: [['Tanggal', 'Nomor Bon', 'Status', 'Tgl Lunas', 'Omzet', 'Ongkir', 'Total']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: HL_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell: (data: any) => {
      if (data.section === 'body') {
        const status = tableData[data.row.index]?.[2];
        if (data.column.index === 2) {
          data.cell.styles.textColor = status === 'Lunas' ? [5, 150, 105] : [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14 },
  });

  // Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Halaman ${i} dari ${pageCount}`, 196, 290, { align: 'right' });
    doc.text('HL Internal Finance — Dokumen Rahasia', 14, 290);
  }

  doc.save(`piutang_${customer.nama.replace(/\s+/g, '_')}_${monthKey}.pdf`);
}

// ─── Single transaction PDF ──────────────────────────────────────────────────
export async function downloadSingleTransactionPDF(tx: any) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  addHeader(doc, `Bon: ${tx.nomor_bon}`, tx.customer?.nama);

  const statusColor = tx.status === 'Lunas' ? [5, 150, 105] : [217, 119, 6];
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...(statusColor as [number, number, number]));
  doc.text(tx.status.toUpperCase(), 196, 30, { align: 'right' });

  const metaRows: [string, string][] = [
    ['Tanggal Bon', formatDate(tx.tanggal)],
    ['Pelanggan', tx.customer?.nama ?? ''],
    ['Deskripsi', tx.deskripsi || '–'],
  ];
  if (tx.status === 'Lunas' && tx.tanggal_pelunasan) {
    metaRows.push(['Tanggal Pelunasan', formatDate(tx.tanggal_pelunasan)]);
  }
  if (tx.is_bonus) {
    metaRows.push(['Jenis', 'BON BONUS (Gratis)']);
  }

  let nextY = addSummaryBox(doc, 42, metaRows);

  // Line items table
  const lineData = (tx.lines || []).map((l: any) => [
    l.product_tipe,
    l.product_nama,
    l.discount_steps?.length > 0 && !tx.is_bonus ? l.discount_steps.map((d: number) => `${d}%`).join('→') : '–',
    tx.is_bonus ? 'Rp 0' : formatRupiah(l.discounted_unit_price),
    l.quantity,
    tx.is_bonus ? 'Rp 0' : formatRupiah(l.line_omzet),
  ]);

  (doc as any).autoTable({
    startY: nextY + 2,
    head: [['Tipe', 'Produk', 'Diskon', 'Harga/unit', 'Qty', 'Omzet']],
    body: lineData,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: HL_COLOR, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 15 },
      4: { halign: 'center' },
      5: { halign: 'right' },
      3: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  // Total block
  const totals: [string, string][] = [
    ['Total Omzet', formatRupiah(tx.omzet_total)],
    ['Ongkir', formatRupiah(tx.ongkir)],
    ['TOTAL TAGIHAN', tx.is_bonus ? 'Rp 0 (Gratis)' : formatRupiah(tx.omzet_total + tx.ongkir)],
  ];

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(100, finalY, 96, totals.length * 8 + 10, 3, 3, 'FD');
  let ty = finalY + 8;
  for (const [label, value] of totals) {
    const isFinal = label === 'TOTAL TAGIHAN';
    doc.setFontSize(isFinal ? 10 : 9);
    doc.setFont('helvetica', isFinal ? 'bold' : 'normal');
    doc.setTextColor(isFinal ? 2 : 71, isFinal ? 132 : 85, isFinal ? 199 : 105);
    doc.text(label, 106, ty);
    doc.setTextColor(15, 23, 42);
    doc.text(value, 192, ty, { align: 'right' });
    if (isFinal) {
      doc.setDrawColor(186, 230, 253);
      doc.line(106, ty - 5, 192, ty - 5);
    }
    ty += 8;
  }

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('HL Internal Finance — Dokumen Rahasia', 14, 290);

  doc.save(`bon_${tx.nomor_bon.replace(/\s+/g, '_')}.pdf`);
}

export async function downloadReportPDF(
  title: string,
  summary: {
    omzetLunas: number;
    labaLunas: number;
    piutangOutstanding: number;
    totalPaid: number;
    omzetLm: number;
    omzetBr: number;
  },
  monthlyData: Array<{
    label: string;
    omzet: number;
    laba: number;
    piutang: number;
    paid: number;
    omzetLm: number;
    omzetBr: number;
  }>,
  year?: number,
  month?: number
) {
  const jsPDF = await getJsPDF();
  const doc = new (jsPDF as any)({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const subtitle = [
    year ? `Tahun ${year}` : 'Semua Tahun',
    month ? getMonthName(month) : 'Semua Bulan',
  ].join(' · ');

  addHeader(doc, title, subtitle);

  // ─────────────────────────────
  // TABLE (FOCUS UTAMA - TANPA RICIAN)
  // ─────────────────────────────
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
    startY: 42,

    head: [[
      'Bulan',
      'Omzet',
      'LM',
      'BR',
      'Laba',
      'Piutang',
      'Dibayar'
    ]],

    body: tableData,

    styles: {
      fontSize: 8,
      cellPadding: 3,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },

    headStyles: {
      fillColor: [15, 23, 42], // dark flat (lebih premium)
      textColor: 255,
      fontStyle: 'bold',
    },

    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },

    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right' }, // Omzet
      2: { halign: 'right' }, // LM
      3: { halign: 'right' }, // BR
      4: { halign: 'right' }, // Laba
      5: { halign: 'right' }, // Piutang
      6: { halign: 'right' }, // Dibayar
    },

    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;

  // ─────────────────────────────
  // SUMMARY (FLAT BOTTOM, NO BOX)
  // ─────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('SUMMARY REPORT', 14, finalY);

  let y = finalY + 6;

  const rows: [string, number][] = [
    ['Total Omzet Lunas', summary.omzetLunas],
    ['Total Laba HL', summary.labaLunas],
    ['Omzet LM', summary.omzetLm],
    ['Omzet BR', summary.omzetBr],
    ['Piutang Outstanding', summary.piutangOutstanding],
    ['Total Cash In', summary.totalPaid],
  ];

  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(label, 14, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatRupiah(value), 196, y, { align: 'right' });

    // subtle separator line
    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 2, 196, y + 2);

    y += 7;
  });

  // ─────────────────────────────
  // FOOTER CLEAN
  // ─────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);

    doc.text(`Page ${i}/${pageCount}`, 196, 290, { align: 'right' });
    doc.text('HL Internal Finance · Confidential', 14, 290);
  }

  doc.save(`laporan_hl_${Date.now()}.pdf`);
}