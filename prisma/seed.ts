import { PrismaClient, Role, StockType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Clients with branding
  const c1 = await prisma.client.create({
    data: {
      name: 'Sunrise Traders',
      revenueViewFactor: 0.50,
      currencyCode: 'LKR',
      brandPrimary: '#4F46E5',
      brandAccent: '#22C55E',
      logoBase64: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCA2NCA2NCc+PHJlY3Qgcng9JzEwJyB3aWR0aD0nNjQnIGhlaWdodD0nNjQnIGZpbGw9JyM0RjQ2RTUnLz48cGF0aCBkPSdNMTQgNDQgTDMyIDIwIEw1MCA0NCcgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSc2JyBmaWxsPSdub25lJyBzdHJva2UtbGluZWNhcD0ncm91bmQnIHN0cm9rZS1saW5lam9pbj0ncm91bmQnLz48Y2lyY2xlIGN4PSczMicgY3k9JzI4JyByPSc0JyBmaWxsPSd3aGl0ZScvPjwvc3ZnPg=='
    }
  });

  const c2 = await prisma.client.create({
    data: {
      name: 'Evergreen Retail',
      revenueViewFactor: 1.00,
      currencyCode: 'USD',
      brandPrimary: '#0EA5E9',
      brandAccent: '#F59E0B',
      logoBase64: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCA2NCA2NCc+PHJlY3Qgcng9JzEwJyB3aWR0aD0nNjQnIGhlaWdodD0nNjQnIGZpbGw9JyM0RjQ2RTUnLz48cGF0aCBkPSdNMTQgNDQgTDMyIDIwIEw1MCA0NCcgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSc2JyBmaWxsPSdub25lJyBzdHJva2UtbGluZWNhcD0ncm91bmQnIHN0cm9rZS1saW5lam9pbj0ncm91bmQnLz48Y2lyY2xlIGN4PSczMicgY3k9JzI4JyByPSc0JyBmaWxsPSd3aGl0ZScvPjwvc3ZnPg=='
    }
  });

  // Users
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', salt);
  const clientHash = await bcrypt.hash('client123', salt);
  const staffHash = await bcrypt.hash('staff123', salt);

  await prisma.user.create({ data: { email: 'admin@vidhura.local', name: 'Admin', passwordHash: adminHash, role: Role.ADMIN } });
  await prisma.user.create({ data: { email: 'client@sunrise.local', name: 'Client', passwordHash: clientHash, role: Role.CLIENT, clientId: c1.id } });
  await prisma.user.create({ data: { email: 'staff@sunrise.local', name: 'Staff', passwordHash: staffHash, role: Role.STAFF, clientId: c1.id } });

  // Products
  const p1 = await prisma.product.create({ data: { clientId: c1.id, name: 'Blue Pen', sku: 'BP-01', unitPrice: 120.00 } });
  const p2 = await prisma.product.create({ data: { clientId: c1.id, name: 'Notebook A5', sku: 'NB-A5', unitPrice: 450.00 } });
  const p3 = await prisma.product.create({ data: { clientId: c1.id, name: 'Marker', sku: 'MK-11', unitPrice: 300.00 } });

  // Stock IN
  await prisma.stockMovement.createMany({
    data: [
      { clientId: c1.id, productId: p1.id, type: StockType.IN, quantity: 100, note: 'Seed' },
      { clientId: c1.id, productId: p2.id, type: StockType.IN, quantity: 80, note: 'Seed' },
      { clientId: c1.id, productId: p3.id, type: StockType.IN, quantity: 60, note: 'Seed' }
    ]
  });

  // Sales with discount/tax
  const sale1 = await prisma.sale.create({
    data: {
      clientId: c1.id,
      customerName: 'Walk-in',
      subtotal: 120*2 + 450*1,
      discount: 50,
      tax: 100,
      total: 120*2 + 450*1 - 50 + 100,
      items: {
        create: [
          { productId: p1.id, quantity: 2, unitPrice: 120, lineTotal: 240 },
          { productId: p2.id, quantity: 1, unitPrice: 450, lineTotal: 450 }
        ]
      }
    }
  });
  await prisma.stockMovement.createMany({
    data: [
      { clientId: c1.id, productId: p1.id, type: StockType.OUT, quantity: 2, note: `Sale ${sale1.id}` },
      { clientId: c1.id, productId: p2.id, type: StockType.OUT, quantity: 1, note: `Sale ${sale1.id}` }
    ]
  });

  // Expenses with receipts (URLs saved after upload feature)
  await prisma.expense.createMany({
    data: [
      { clientId: c1.id, category: 'Rent', description: 'August rent', amount: 25000 },
      { clientId: c1.id, category: 'Transport', description: 'Delivery', amount: 3500 }
    ]
  });

  // Basic audit logs
  await prisma.auditLog.createMany({
    data: [
      { clientId: c1.id, action: 'SEED', entity: 'SYSTEM', entityId: 'seed', meta: { note: 'Seed data created' } },
      { clientId: c2.id, action: 'SEED', entity: 'SYSTEM', entityId: 'seed', meta: { note: 'Seed data created' } }
    ]
  });
}

main().finally(() => prisma.$disconnect());
