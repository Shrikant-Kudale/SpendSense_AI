// Client-side PDF generation (bank-statement layout). Uses ASCII-safe currency codes because core PDF fonts lack the ₹ glyph.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const n2 = (n) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
const dmy = (s) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };

export async function downloadStatementPDF(st) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 36, cur = st.holder.currency, accent = hex(st.accent);
  // Header band
  doc.setFillColor(...accent); doc.rect(0, 0, W, 78, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('SpendSense AI', M, 36);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text('Statement of Account', M, 54);
  doc.setFontSize(9); doc.text(`Statement No: ${st.statementId}`, W - M, 32, { align: 'right' }); doc.text(`Generated: ${dmy(st.generatedOn)}`, W - M, 46, { align: 'right' }); doc.text(`Period: ${dmy(st.from)} to ${dmy(st.to)}`, W - M, 60, { align: 'right' });
  // Customer block
  doc.setTextColor(17, 24, 39); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(st.holder.name.toUpperCase(), M, 104);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(75, 85, 99);
  doc.text(`Customer ID: ${st.holder.customerId}`, M, 119); doc.text(`Account No: XXXX XXXX ${st.holder.accountNo.slice(-4)}`, M, 132); doc.text(`Email: ${st.holder.email}`, M, 145);
  doc.text(`Currency: ${cur}`, W - M, 119, { align: 'right' }); doc.text(`Transactions: ${st.summary.count}`, W - M, 132, { align: 'right' }); doc.text(`Days covered: ${st.days}`, W - M, 145, { align: 'right' });
  // Summary boxes
  const bw = (W - 2 * M - 18) / 4, by = 160, s = st.summary;
  [['Opening balance', s.opening], ['Total credits', s.credits], ['Total debits', s.debits], ['Closing balance', s.closing]].forEach(([l, v], i) => {
    const x = M + i * (bw + 6); doc.setFillColor(243, 244, 246); doc.roundedRect(x, by, bw, 46, 4, 4, 'F');
    doc.setFontSize(8); doc.setTextColor(107, 114, 128); doc.text(l, x + 8, by + 15); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(17, 24, 39); doc.text(`${n2(v)}`, x + 8, by + 34); doc.setFont('helvetica', 'normal');
  });
  // AI narrative
  let y = by + 70; const nar = st.narrative;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...accent); doc.text('Analyst notes (AI-generated)', M, y); y += 14;
  doc.setFontSize(10); doc.setTextColor(17, 24, 39); doc.text(doc.splitTextToSize(nar.headline, W - 2 * M), M, y); y += 14;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(55, 65, 81);
  const para = doc.splitTextToSize(nar.summary, W - 2 * M); doc.text(para, M, y); y += para.length * 12 + 4;
  for (const [title, items] of [['Highlights', nar.highlights], ['Recommendations', nar.recommendations]]) {
    if (!items?.length) continue; doc.setFont('helvetica', 'bold'); doc.text(title, M, y); y += 12; doc.setFont('helvetica', 'normal');
    for (const it of items) { const l = doc.splitTextToSize(`•  ${it}`, W - 2 * M - 10); doc.text(l, M + 6, y); y += l.length * 11.5; } y += 4;
  }
  if (nar.outlook) { const l = doc.splitTextToSize(`Outlook: ${nar.outlook}`, W - 2 * M); doc.setFont('helvetica', 'italic'); doc.text(l, M, y); y += l.length * 12 + 6; doc.setFont('helvetica', 'normal'); }
  // Category summary
  autoTable(doc, { startY: y + 4, margin: { left: M, right: M }, head: [['Spending by category', `Amount (${cur})`, 'Share']], body: st.categories.map((c) => [c.name, n2(c.value), `${c.pct}%`]), theme: 'striped', headStyles: { fillColor: accent, fontSize: 9 }, styles: { fontSize: 8.5, cellPadding: 4 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } }, tableWidth: (W - 2 * M) * 0.62 });
  // Transactions
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18, margin: { left: M, right: M, bottom: 44 },
    head: [['Date', 'Description', 'Category', `Debit`, `Credit`, `Balance (${cur})`]],
    body: [[dmy(st.from), 'Opening balance', '', '', '', n2(s.opening)], ...st.lines.map((l) => [dmy(l.date), l.description, l.category, l.debit ? n2(l.debit) : '', l.credit ? n2(l.credit) : '', n2(l.balance)]), [dmy(st.to), 'Closing balance', '', n2(s.debits), n2(s.credits), n2(s.closing)]],
    theme: 'grid', headStyles: { fillColor: accent, fontSize: 8.5 }, styles: { fontSize: 8, cellPadding: 3.5, lineColor: [229, 231, 235] }, alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: { 0: { cellWidth: 52 }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } }, didParseCell: (d) => { if (d.row.index === 0 || d.row.index === st.lines.length + 1) d.cell.styles.fontStyle = 'bold'; },
  });
  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setDrawColor(209, 213, 219); doc.line(M, H - 34, W - M, H - 34); doc.setFontSize(7.5); doc.setTextColor(107, 114, 128);
    doc.text('Computer-generated statement from SpendSense AI. Figures reflect data recorded by the account holder; AI commentary is informational, not financial advice.', M, H - 22, { maxWidth: W - 2 * M - 60 });
    doc.text(`Page ${i} of ${pages}`, W - M, H - 22, { align: 'right' }); doc.text(`${st.statementId} · ${st.holder.name}`, M, H - 12);
  }
  doc.save(`SpendSense-Statement-${st.from}_to_${st.to}.pdf`);
}
