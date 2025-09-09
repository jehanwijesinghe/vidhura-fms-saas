// src/lib/pdf.ts
/* 
  PDF builder using the PDFKit standalone bundle so Next.js doesn't try to
  read AFM font files from disk (which causes ENOENT in the App Router).
  - No need to call doc.font('Helvetica')
  - Works on edge/serverless too (no fs reads for core fonts)
*/

import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { Buffer } from 'node:buffer';
import { prisma } from '~/lib/prisma';


type Template = 'a4' | 'thermal';

type SaleWithRelations = Awaited<ReturnType<typeof getSale>>;

/** Load sale + items + client branding/currency */
async function getSale(id: string) {
  return prisma.sale.findUnique({
    where: { id },
    include: {
      client: true,
      items: {
        include: { product: true }
      }
    }
  });
}

function fmtCurrency(n: number, currencyCode?: string) {
  const code = currencyCode || 'LKR';
  try {
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: code }).format(n);
  } catch {
    // Fallback if a weird code is set
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(n);
  }
}

/** Utility: collect PDF into a Buffer */
function renderToBuffer(doc: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    doc.on('data', (d: Uint8Array) => chunks.push(d));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

function drawHeaderA4(doc: any, sale: SaleWithRelations) {
  const c = sale.client;
  const brand = {
    primary: c.brandPrimary || '#111827',
    accent: c.brandAccent || '#4F46E5'
  };

  // Brand swatch & title
  doc
    .rect(36, 36, 12, 12)
    .fill(brand.accent)
    .fillColor('#111')
    .fontSize(18)
    .text(c.name, 54, 32);

  // Try to draw a logo if it's PNG/JPEG data URL; skip SVG (PDFKit can't embed SVG natively)
  if (c.logoBase64 && /^data:image\/(png|jpe?g);base64,/.test(c.logoBase64)) {
    try {
      const base64 = c.logoBase64.split(',')[1];
      const bytes = Buffer.from(base64, 'base64');
      doc.image(bytes, 450, 24, { fit: [120, 60] });
    } catch {
      // ignore errors, keep going
    }
  }

  doc
    .moveDown()
    .fontSize(24)
    .fillColor(brand.primary)
    .text('INVOICE', 36, 70);

  doc
    .fontSize(10)
    .fillColor('#374151')
    .text(`Invoice ID: ${sale.id}`, 36, 104)
    .text(`Date: ${new Date((sale as any).date ?? (sale as any).createdAt ?? new Date()).toLocaleString()}`, 36, 118);

  // Client info box
  doc
    .roundedRect(36, 140, 240, 70, 6)
    .strokeColor('#e5e7eb')
    .stroke();

  doc
    .fillColor('#111827')
    .fontSize(12)
    .text('Bill To', 48, 150)
    .fontSize(11)
    .fillColor('#374151')
    .text(sale.customerName || 'Walk-in Customer', 48, 170);
}

function drawItemsA4(doc: any, sale: SaleWithRelations) {
  const startY = 230;
  let y = startY;

  doc
    .fontSize(11)
    .fillColor('#111827')
    .text('Item', 36, y)
    .text('Qty', 300, y, { width: 60, align: 'right' })
    .text('Price', 360, y, { width: 80, align: 'right' })
    .text('Total', 460, y, { width: 100, align: 'right' });

  y += 16;

  doc
    .strokeColor('#e5e7eb')
    .moveTo(36, y)
    .lineTo(560, y)
    .stroke();

  y += 10;

  const code = sale.client.currencyCode || 'LKR';

  sale.items.forEach((it) => {
    const name = it.product?.name || 'Item';
    const qty = it.quantity;
    const price = Number(it.unitPrice);
    const total = Number(it.lineTotal);

    doc
      .fontSize(11)
      .fillColor('#111827')
      .text(name, 36, y, { width: 240 })
      .text(String(qty), 300, y, { width: 60, align: 'right' })
      .text(fmtCurrency(price, code), 360, y, { width: 80, align: 'right' })
      .text(fmtCurrency(total, code), 460, y, { width: 100, align: 'right' });

    y += 22;
  });

  // Totals box
  y += 10;
  doc
    .roundedRect(360, y, 200, 90, 6)
    .strokeColor('#e5e7eb')
    .stroke();

  const subtotal = Number(sale.subtotal || 0);
  const discount = Number((sale as any).discount || 0);
  const tax = Number(sale.tax || 0);
  const grand = Number(sale.total || (subtotal - discount + tax));

  doc
    .fontSize(11)
    .fillColor('#374151')
    .text('Subtotal:', 372, y + 12, { width: 100, align: 'left' })
    .text(fmtCurrency(subtotal, code), 460, y + 12, { width: 100, align: 'right' })
    .text('Discount:', 372, y + 34, { width: 100, align: 'left' })
    .text(fmtCurrency(discount, code), 460, y + 34, { width: 100, align: 'right' })
    .text('Tax:', 372, y + 56, { width: 100, align: 'left' })
    .text(fmtCurrency(tax, code), 460, y + 56, { width: 100, align: 'right' });

  doc
    .fontSize(12)
    .fillColor('#111827')
    .text('Total:', 372, y + 78, { width: 100, align: 'left' })
    .text(fmtCurrency(grand, code), 460, y + 78, { width: 100, align: 'right' });
}

function buildA4(sale: SaleWithRelations) {
  const doc = new PDFDocument({ size: 'A4', margin: 36 });
  drawHeaderA4(doc, sale);
  drawItemsA4(doc, sale);

  doc
    .moveTo(36, 740)
    .lineTo(560, 740)
    .strokeColor('#e5e7eb')
    .stroke()
    .fontSize(9)
    .fillColor('#6b7280')
    .text('Thank you for your business!', 36, 752);

  return doc;
}

function buildThermal(sale: SaleWithRelations) {
  // 58mm roll ≈ 164pt wide; use 200pt for a bit more room
  const width = 200;
  const doc = new PDFDocument({ size: [width, 10], margin: 8 }); // height auto (we’ll expand)
  const code = sale.client.currencyCode || 'LKR';

  let y = 8;

  // Title
  doc.fontSize(12).fillColor('#000').text(sale.client.name, 8, y, { width: width - 16, align: 'center' });
  y += 16;

  doc.fontSize(10).fillColor('#333').text('INVOICE', 8, y, { width: width - 16, align: 'center' });
  y += 14;

  doc
    .fontSize(8)
    .fillColor('#555')
    .text(`ID: ${sale.id}`, 8, y, { width: width - 16, align: 'left' });
  y += 10;

  doc
    .fontSize(8)
    .fillColor('#555')
    .text(`Date: ${new Date((sale as any).date ?? (sale as any).createdAt ?? new Date()).toLocaleString()}`, 8, y, {
      width: width - 16,
      align: 'left'
    });
  y += 12;

  // Items
  sale.items.forEach((it) => {
    const name = it.product?.name || 'Item';
    const qty = it.quantity;
    const price = Number(it.unitPrice);
    const total = Number(it.lineTotal);

    doc
      .fontSize(8)
      .fillColor('#111')
      .text(name, 8, y, { width: width - 16, align: 'left' });
    y += 10;

    doc
      .fontSize(8)
      .fillColor('#333')
      .text(`x${qty}  @ ${fmtCurrency(price, code)}`, 8, y, { width: width - 16, align: 'left' });
    doc
      .fontSize(8)
      .fillColor('#111')
      .text(fmtCurrency(total, code), 8, y, { width: width - 16, align: 'right' });
    y += 12;
  });

  y += 2;
  doc.moveTo(8, y).lineTo(width - 8, y).strokeColor('#e5e7eb').stroke();
  y += 6;

  const subtotal = Number(sale.subtotal || 0);
  const discount = Number((sale as any).discount || 0);
  const tax = Number(sale.tax || 0);
  const grand = Number(sale.total || (subtotal - discount + tax));

  doc
    .fontSize(8)
    .fillColor('#333')
    .text('Subtotal', 8, y)
    .text(fmtCurrency(subtotal, code), 8, y, { width: width - 16, align: 'right' });
  y += 10;

  doc
    .fontSize(8)
    .fillColor('#333')
    .text('Discount', 8, y)
    .text(fmtCurrency(discount, code), 8, y, { width: width - 16, align: 'right' });
  y += 10;

  doc
    .fontSize(8)
    .fillColor('#333')
    .text('Tax', 8, y)
    .text(fmtCurrency(tax, code), 8, y, { width: width - 16, align: 'right' });
  y += 10;

  doc.moveTo(8, y).lineTo(width - 8, y).strokeColor('#e5e7eb').stroke();
  y += 6;

  doc
    .fontSize(9)
    .fillColor('#000')
    .text('Total', 8, y)
    .text(fmtCurrency(grand, code), 8, y, { width: width - 16, align: 'right' });
  y += 16;

  doc
    .fontSize(8)
    .fillColor('#666')
    .text('Thank you!', 8, y, { width: width - 16, align: 'center' });
  y += 12;

  // Extend the page height to fit content
  (doc as any).page.height = y + 8;

  return doc;
}

/**
 * Public helper to build a PDF buffer for an invoice.
 * @param saleId Prisma Sale id
 * @param template 'a4' | 'thermal'
 */
export async function buildInvoicePdf(saleId: string, template: Template = 'a4'): Promise<Buffer> {
  const sale = await getSale(saleId);
  if (!sale) {
    // Return a tiny error PDF instead of throwing to keep route clean
    const doc = new PDFDocument({ size: 'A4', margin: 36 });
    doc.fontSize(16).fillColor('#b91c1c').text('Invoice not found.', 36, 36);
    return renderToBuffer(doc);
  }

  const doc = template === 'thermal' ? buildThermal(sale) : buildA4(sale);
  return renderToBuffer(doc);
}
