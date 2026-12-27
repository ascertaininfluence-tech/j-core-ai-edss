import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { ExecutiveOptimizedRow, UserProfile } from './types';

function toPdfSafeAscii(input: string, fallback = 'Item'): string {
  const ascii = input.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
  if (!ascii) return fallback;
  if (ascii.startsWith('(')) {
    return `${fallback} ${ascii}`;
  }
  return ascii;
}

function formatDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateCompact(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function formatMoney(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export async function generateSupplierPoPdf(
  supplierName: string,
  rows: ExecutiveOptimizedRow[],
  user: UserProfile
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(
    StandardFonts.HelveticaOblique
  );

  const pageWidth = 595.28; // A4 width in pt
  const pageHeight = 841.89; // A4 height in pt
  const marginX = 44;
  const contentWidth = pageWidth - marginX * 2;
  const now = new Date();
  const isExecutive = user.role === 'EXECUTIVE';

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let pageNumber = 1;

  const drawHeader = () => {
    const corp = 'LORANCE SOFT WORK CORPORATION';
    const corpWidth = helveticaBold.widthOfTextAtSize(corp, 15);
    page.drawText(corp, {
      x: (pageWidth - corpWidth) / 2,
      y: pageHeight - 48,
      size: 15,
      font: helveticaBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    const platform = "Generated via J-Core AI EDSS (Jobayer's Lab)";
    const platformWidth = helveticaBold.widthOfTextAtSize(platform, 11);
    page.drawText(platform, {
      x: (pageWidth - platformWidth) / 2,
      y: pageHeight - 66,
      size: 11,
      font: helveticaBold,
      color: rgb(0.06, 0.46, 0.43),
    });

    const docType = isExecutive
      ? 'OFFICIAL PURCHASE ORDER'
      : 'OFFICIAL SUPPLY DISPATCH ORDER';
    const subtitle = `${docType} | Date: ${formatDateTime(now)}`;
    const subWidth = helvetica.widthOfTextAtSize(subtitle, 9);
    page.drawText(subtitle, {
      x: (pageWidth - subWidth) / 2,
      y: pageHeight - 82,
      size: 9,
      font: helvetica,
      color: rgb(0.35, 0.4, 0.48),
    });

    page.drawLine({
      start: { x: marginX, y: pageHeight - 94 },
      end: { x: pageWidth - marginX, y: pageHeight - 94 },
      thickness: 0.75,
      color: rgb(0.82, 0.85, 0.9),
    });
  };

  const drawFooter = (p: typeof page, num: number) => {
    const footerText = `Page ${num} - Authorized Enterprise Document`;
    const fw = helveticaOblique.widthOfTextAtSize(footerText, 8);
    p.drawText(footerText, {
      x: (pageWidth - fw) / 2,
      y: 28,
      size: 8,
      font: helveticaOblique,
      color: rgb(0.45, 0.5, 0.58),
    });
  };

  drawHeader();
  drawFooter(page, pageNumber);

  // Supplier & Approver metadata
  let y = pageHeight - 112;
  const cleanSupplier = toPdfSafeAscii(supplierName, 'Supplier');
  const cleanApprover = toPdfSafeAscii(user.name, user.username.toUpperCase());
  const poPrefix = cleanSupplier
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  const poRef = `PO-${formatDateCompact(now)}-${poPrefix}`;

  page.drawText(`Supplier Name: ${cleanSupplier}`, {
    x: marginX,
    y,
    size: 12,
    font: helveticaBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 18;

  page.drawText(`Approved By: ${cleanApprover}`, {
    x: marginX,
    y,
    size: 10.5,
    font: helvetica,
    color: rgb(0.2, 0.25, 0.33),
  });
  y -= 16;

  page.drawText(`PO Reference: ${poRef}`, {
    x: marginX,
    y,
    size: 10.5,
    font: helvetica,
    color: rgb(0.2, 0.25, 0.33),
  });
  y -= 24;

  // Table geometry (507pt total width)
  const colWidths = isExecutive
    ? [187, 80, 110, 130]
    : [227, 90, 95, 95];
  const headers = isExecutive
    ? ['Product Name', 'Order Qty', 'Unit Cost (BDT)', 'Total Amount (BDT)']
    : ['Product Name', 'Order Qty', 'Lead Time (Days)', 'Max Supply'];
  const headerHeight = 26;
  const rowHeight = 23;

  const drawTableHeader = (topY: number) => {
    page.drawRectangle({
      x: marginX,
      y: topY - headerHeight,
      width: contentWidth,
      height: headerHeight,
      color: rgb(30 / 255, 58 / 255, 138 / 255),
      borderColor: rgb(30 / 255, 58 / 255, 138 / 255),
      borderWidth: 0.75,
    });

    let cx = marginX;
    headers.forEach((h, i) => {
      const w = colWidths[i];
      const textW = helveticaBold.widthOfTextAtSize(h, 9.5);
      let tx = cx + 8;
      if (i === 1) {
        tx = cx + (w - textW) / 2;
      } else if (i >= 2) {
        tx = cx + w - textW - 8;
      }
      page.drawText(h, {
        x: tx,
        y: topY - 16.5,
        size: 9.5,
        font: helveticaBold,
        color: rgb(1, 1, 1),
      });
      cx += w;
    });

    return topY - headerHeight;
  };

  y = drawTableHeader(y);

  let grandTotal = 0;
  let totalUnits = 0;

  for (const row of rows) {
    if (row.Optimal_Order <= 0) continue;

    if (y - rowHeight < 110) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      pageNumber += 1;
      drawHeader();
      drawFooter(page, pageNumber);
      y = drawTableHeader(pageHeight - 110);
    }

    const qty = Math.round(row.Optimal_Order);
    const cost = Number(row.Unit_Cost);
    const lineTotal = qty * cost;
    grandTotal += lineTotal;
    totalUnits += qty;

    const prodClean = toPdfSafeAscii(row.Product, 'Product Item').slice(0, 34);
    const cells = isExecutive
      ? [
          prodClean,
          String(qty),
          formatMoney(cost),
          formatMoney(lineTotal),
        ]
      : [
          prodClean,
          String(qty),
          String(row.Lead_Time_Days),
          String(row.Max_Supply),
        ];

    let cx = marginX;
    cells.forEach((cellText, i) => {
      const w = colWidths[i];
      page.drawRectangle({
        x: cx,
        y: y - rowHeight,
        width: w,
        height: rowHeight,
        borderColor: rgb(0.78, 0.82, 0.87),
        borderWidth: 0.6,
      });

      const tw = helvetica.widthOfTextAtSize(cellText, 9.5);
      let tx = cx + 8;
      if (i === 1) {
        tx = cx + (w - tw) / 2;
      } else if (i >= 2) {
        tx = cx + w - tw - 8;
      }

      page.drawText(cellText, {
        x: tx,
        y: y - 15,
        size: 9.5,
        font: helvetica,
        color: rgb(0.06, 0.09, 0.16),
      });
      cx += w;
    });

    y -= rowHeight;
  }

  // Summary / Grand Total Row
  const summaryHeight = 26;
  const labelWidth = colWidths[0] + colWidths[1] + colWidths[2];
  const valueWidth = colWidths[3];

  page.drawRectangle({
    x: marginX,
    y: y - summaryHeight,
    width: labelWidth,
    height: summaryHeight,
    color: rgb(0.95, 0.96, 0.98),
    borderColor: rgb(0.78, 0.82, 0.87),
    borderWidth: 0.6,
  });
  page.drawRectangle({
    x: marginX + labelWidth,
    y: y - summaryHeight,
    width: valueWidth,
    height: summaryHeight,
    color: rgb(0.95, 0.96, 0.98),
    borderColor: rgb(0.78, 0.82, 0.87),
    borderWidth: 0.6,
  });

  const sumLabel = isExecutive ? 'GRAND TOTAL (BDT):' : 'TOTAL ORDER UNITS:';
  const sumVal = isExecutive ? formatMoney(grandTotal) : `${totalUnits} pcs`;

  const sumLabelW = helveticaBold.widthOfTextAtSize(sumLabel, 10);
  const sumValW = helveticaBold.widthOfTextAtSize(sumVal, 10);

  page.drawText(sumLabel, {
    x: marginX + labelWidth - sumLabelW - 8,
    y: y - 16.5,
    size: 10,
    font: helveticaBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  page.drawText(sumVal, {
    x: marginX + labelWidth + valueWidth - sumValW - 8,
    y: y - 16.5,
    size: 10,
    font: helveticaBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Signature block
  const sigY = Math.max(85, y - 82);
  page.drawLine({
    start: { x: marginX, y: sigY + 14 },
    end: { x: marginX + 185, y: sigY + 14 },
    thickness: 0.75,
    color: rgb(0.25, 0.3, 0.38),
  });
  page.drawLine({
    start: { x: pageWidth - marginX - 185, y: sigY + 14 },
    end: { x: pageWidth - marginX, y: sigY + 14 },
    thickness: 0.75,
    color: rgb(0.25, 0.3, 0.38),
  });

  page.drawText('Authorized Signature (Buyer)', {
    x: marginX,
    y: sigY,
    size: 9.5,
    font: helveticaOblique,
    color: rgb(0.3, 0.35, 0.42),
  });
  page.drawText('Supplier Acceptance', {
    x: pageWidth - marginX - 185,
    y: sigY,
    size: 9.5,
    font: helveticaOblique,
    color: rgb(0.3, 0.35, 0.42),
  });

  return pdfDoc.save();
}
