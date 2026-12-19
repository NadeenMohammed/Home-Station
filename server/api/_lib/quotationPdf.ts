import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

export interface QuotationPdfItem {
  name: string;
  description?: string | null;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  notes?: string | null;
}

export interface QuotationPdfData {
  quotationNumber: string;
  revisionNumber: number;
  status: string;
  quotationDate: Date | string;
  validUntil?: Date | string | null;
  requestNumber: string;
  currency: string;
  hotelName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  website?: string | null;
  items: QuotationPdfItem[];
  subtotal: number;
  discountTotal: number;
  additionalCharges: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paymentTerms?: string | null;
  deliveryTerms?: string | null;
  estimatedProductionTime?: string | null;
  quotationValidity?: string | null;
  specialConditions?: string | null;
  additionalNotes?: string | null;
}

function fmtMoney(n: number, currency: string): string {
  return `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function fmtDate(d?: Date | string | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: '2-digit' });
}

function resolveLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'public/images/home-station-logo.png'),
    path.resolve(process.cwd(), 'home-station/public/images/home-station-logo.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export async function generateQuotationPdfBuffer(q: QuotationPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      bufferPages: true,
      info: {
        Title: `Price Quotation ${q.quotationNumber} — Home Station`,
        Author: 'Home Station',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const NAVY = '#101D46';
    const GOLD = '#D9A12E';
    const IVORY = '#F8F6F1';
    const BORDER = '#E9E1D4';
    const TEXT = '#292929';
    const MUTED = '#6B7280';

    const pageWidth = doc.page.width - 84; // 42 left + 42 right
    const startX = 42;

    // Header Background Banner
    doc.rect(0, 0, doc.page.width, 108).fill(IVORY);
    doc.rect(0, 106, doc.page.width, 2.5).fill(GOLD);

    const logoPath = resolveLogoPath();
    if (logoPath) {
      try {
        doc.image(logoPath, startX, 22, { fit: [130, 56] });
      } catch {
        doc.font('Helvetica-Bold').fontSize(18).fillColor(NAVY).text('HOME STATION', startX, 30);
      }
    } else {
      doc.font('Helvetica-Bold').fontSize(18).fillColor(NAVY).text('HOME STATION', startX, 30);
    }

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(MUTED)
      .text('For Bedding, Hotel Linens & Custom Manufacturing', startX, 82);

    // Right Header Block
    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor(NAVY)
      .text('PRICE QUOTATION', startX, 24, { width: pageWidth, align: 'right' });

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(GOLD)
      .text(`${q.quotationNumber} (Rev. ${q.revisionNumber})`, startX, 47, {
        width: pageWidth,
        align: 'right',
      });

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(TEXT)
      .text('homestation158@gmail.com  |  Tel / WhatsApp: 01098336319', startX, 66, {
        width: pageWidth,
        align: 'right',
      })
      .text('https://homestation-wine.vercel.app', startX, 79, {
        width: pageWidth,
        align: 'right',
      });

    let y = 124;

    // Two-column Info Box: Customer / Hotel Info & Document Metadata
    const colGap = 16;
    const leftW = pageWidth * 0.56;
    const rightW = pageWidth - leftW - colGap;
    const boxStartY = y;

    doc.roundedRect(startX, boxStartY, leftW, 108, 6).fillAndStroke('#FFFFFF', BORDER);
    doc.roundedRect(startX + leftW + colGap, boxStartY, rightW, 108, 6).fillAndStroke('#FFFFFF', BORDER);

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(GOLD)
      .text('PREPARED FOR', startX + 12, boxStartY + 10);

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor(NAVY)
      .text(q.hotelName, startX + 12, boxStartY + 23, { width: leftW - 24 });

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(TEXT)
      .text(`Contact: ${q.contactPerson}`, startX + 12, boxStartY + 41, { width: leftW - 24 })
      .text(`Email: ${q.email}`, startX + 12, boxStartY + 54, { width: leftW - 24 })
      .text(`Phone: ${q.phone}`, startX + 12, boxStartY + 67, { width: leftW - 24 })
      .text(`Country: ${q.country}${q.website ? `  •  ${q.website}` : ''}`, startX + 12, boxStartY + 80, {
        width: leftW - 24,
      });

    const rx = startX + leftW + colGap + 12;
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(GOLD)
      .text('QUOTATION DETAILS', rx, boxStartY + 10);

    const metaRows: Array<[string, string]> = [
      ['Quotation Date:', fmtDate(q.quotationDate)],
      ['Valid Until:', fmtDate(q.validUntil)],
      ['Inquiry Ref:', q.requestNumber],
      ['Currency:', q.currency],
      ['Status:', q.status.replace(/_/g, ' ')],
    ];
    let my = boxStartY + 24;
    for (const [label, val] of metaRows) {
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor(MUTED).text(label, rx, my, { width: 85 });
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor(NAVY).text(val, rx + 82, my, {
        width: rightW - 106,
        align: 'right',
      });
      my += 15;
    }

    y = boxStartY + 124;

    // Table Header Renderer
    const colWidths = {
      item: pageWidth * 0.45,
      qty: pageWidth * 0.1,
      unit: pageWidth * 0.15,
      disc: pageWidth * 0.13,
      total: pageWidth * 0.17,
    };

    const drawTableHeader = (topY: number) => {
      doc.rect(startX, topY, pageWidth, 24).fill(NAVY);
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#FFFFFF');
      let cx = startX + 8;
      doc.text('ITEM & SPECIFICATIONS', cx, topY + 7, { width: colWidths.item - 12 });
      cx += colWidths.item;
      doc.text('QTY', cx, topY + 7, { width: colWidths.qty - 6, align: 'right' });
      cx += colWidths.qty;
      doc.text('UNIT PRICE', cx, topY + 7, { width: colWidths.unit - 6, align: 'right' });
      cx += colWidths.unit;
      doc.text('DISCOUNT', cx, topY + 7, { width: colWidths.disc - 6, align: 'right' });
      cx += colWidths.disc;
      doc.text('LINE TOTAL', cx, topY + 7, { width: colWidths.total - 10, align: 'right' });
      return topY + 24;
    };

    y = drawTableHeader(y);

    // Line Items with automatic multi-page breaks
    for (let i = 0; i < q.items.length; i++) {
      const item = q.items[i];
      const descText = [item.description, item.notes ? `Note: ${item.notes}` : '']
        .filter(Boolean)
        .join('\n');

      const nameHeight = doc.font('Helvetica-Bold').fontSize(9.5).heightOfString(item.name, {
        width: colWidths.item - 14,
      });
      const descHeight = descText
        ? doc.font('Helvetica').fontSize(8).heightOfString(descText, {
            width: colWidths.item - 14,
          }) + 4
        : 0;
      const rowHeight = Math.max(28, nameHeight + descHeight + 14);

      if (y + rowHeight > doc.page.height - 90) {
        doc.addPage();
        y = 42;
        y = drawTableHeader(y);
      }

      if (i % 2 === 1) {
        doc.rect(startX, y, pageWidth, rowHeight).fill(IVORY);
      }
      doc
        .moveTo(startX, y + rowHeight)
        .lineTo(startX + pageWidth, y + rowHeight)
        .strokeColor(BORDER)
        .lineWidth(0.5)
        .stroke();

      let cx = startX + 8;
      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor(NAVY)
        .text(item.name, cx, y + 7, { width: colWidths.item - 14 });
      if (descText) {
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor(MUTED)
          .text(descText, cx, y + 9 + nameHeight, { width: colWidths.item - 14 });
      }

      cx += colWidths.item;
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(TEXT)
        .text(String(item.quantity), cx, y + 8, { width: colWidths.qty - 6, align: 'right' });

      cx += colWidths.qty;
      doc.text(fmtMoney(item.unitPrice, q.currency), cx, y + 8, {
        width: colWidths.unit - 6,
        align: 'right',
      });

      cx += colWidths.unit;
      doc.text(item.discount > 0 ? fmtMoney(item.discount, q.currency) : '—', cx, y + 8, {
        width: colWidths.disc - 6,
        align: 'right',
      });

      cx += colWidths.disc;
      doc
        .font('Helvetica-Bold')
        .fillColor(NAVY)
        .text(fmtMoney(item.lineTotal, q.currency), cx, y + 8, {
          width: colWidths.total - 10,
          align: 'right',
        });

      y += rowHeight;
    }

    y += 16;

    // Pricing Summary Box
    if (y + 125 > doc.page.height - 70) {
      doc.addPage();
      y = 42;
    }

    const sumW = 240;
    const sumX = startX + pageWidth - sumW;
    const sumRows: Array<[string, string, boolean?]> = [
      ['Subtotal', fmtMoney(q.subtotal, q.currency)],
    ];
    if (q.discountTotal > 0) {
      sumRows.push(['Total Discount', `- ${fmtMoney(q.discountTotal, q.currency)}`]);
    }
    if (q.additionalCharges > 0) {
      sumRows.push(['Additional Charges', fmtMoney(q.additionalCharges, q.currency)]);
    }
    if (q.taxAmount > 0 || q.taxRate > 0) {
      sumRows.push([`Tax (${q.taxRate}%)`, fmtMoney(q.taxAmount, q.currency)]);
    }
    sumRows.push(['Grand Total', fmtMoney(q.grandTotal, q.currency), true]);

    const sumBoxH = sumRows.length * 20 + 18;
    doc.roundedRect(sumX, y, sumW, sumBoxH, 6).fillAndStroke(IVORY, BORDER);

    let sy = y + 10;
    for (const [label, val, isGrand] of sumRows) {
      if (isGrand) {
        doc
          .moveTo(sumX + 10, sy - 2)
          .lineTo(sumX + sumW - 10, sy - 2)
          .strokeColor(GOLD)
          .lineWidth(1)
          .stroke();
        sy += 4;
      }
      doc
        .font(isGrand ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isGrand ? 11 : 9)
        .fillColor(isGrand ? NAVY : TEXT)
        .text(label, sumX + 12, sy, { width: 110 });
      doc
        .font('Helvetica-Bold')
        .fontSize(isGrand ? 11 : 9)
        .fillColor(isGrand ? NAVY : TEXT)
        .text(val, sumX + 115, sy, { width: sumW - 127, align: 'right' });
      sy += 20;
    }

    y += sumBoxH + 18;

    // Terms & Additional Info
    const rawTermSections: Array<[string, string | null | undefined]> = [
      ['Payment Terms', q.paymentTerms],
      ['Delivery Terms', q.deliveryTerms],
      ['Estimated Production Time', q.estimatedProductionTime],
      ['Quotation Validity', q.quotationValidity],
      ['Special Conditions', q.specialConditions],
      ['Additional Notes', q.additionalNotes],
    ];
    const termSections = rawTermSections
      .filter((pair): pair is [string, string] => Boolean(pair[1] && pair[1].trim()))
      .map(([k, v]) => [k, v.trim()] as [string, string]);

    if (termSections.length > 0) {
      if (y + 80 > doc.page.height - 70) {
        doc.addPage();
        y = 42;
      }
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(NAVY)
        .text('TERMS, CONDITIONS & TIMELINE', startX, y);
      y += 16;

      for (const [heading, content] of termSections) {
        const blockH =
          doc.font('Helvetica').fontSize(8.5).heightOfString(content, { width: pageWidth - 16 }) +
          18;
        if (y + blockH > doc.page.height - 70) {
          doc.addPage();
          y = 42;
        }
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(GOLD).text(heading, startX, y);
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(TEXT)
          .text(content, startX, y + 11, { width: pageWidth });
        y += blockH;
      }
    }

    // Authorized Signature Block
    if (y + 85 > doc.page.height - 55) {
      doc.addPage();
      y = 42;
    }
    y += 16;
    doc
      .moveTo(startX, y + 36)
      .lineTo(startX + 180, y + 36)
      .strokeColor(NAVY)
      .lineWidth(0.8)
      .stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(NAVY)
      .text('Authorized Signature — Home Station', startX, y + 42);

    doc
      .moveTo(startX + pageWidth - 180, y + 36)
      .lineTo(startX + pageWidth, y + 36)
      .strokeColor(BORDER)
      .lineWidth(0.8)
      .stroke();
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(MUTED)
      .text('Client Acceptance & Stamp', startX + pageWidth - 180, y + 42, {
        width: 180,
        align: 'right',
      });

    // Page Footers across all pages
    const range = doc.bufferedPageRange();
    for (let p = 0; p < range.count; p++) {
      doc.switchToPage(p);
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(MUTED)
        .text(
          `Home Station — Price Quotation ${q.quotationNumber}  |  Page ${p + 1} of ${range.count}`,
          startX,
          doc.page.height - 32,
          { width: pageWidth, align: 'center' }
        );
    }

    doc.end();
  });
}
