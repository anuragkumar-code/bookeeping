/**
 * Prisma Seed Script
 * Seeds: SuperAdmin, Organization, Admin, Employees, Clients, Document Types
 *
 * Run: node prisma/seed.js
 */

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

async function hash(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function main() {
  console.log("🌱 Starting seed...\n");

  // ─────────────────────────────────────────
  // 1. SUPERADMIN
  // ─────────────────────────────────────────
  console.log("Creating SuperAdmin...");
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@bookkeepingos.com" },
    update: {},
    create: {
      email: "superadmin@bookkeepingos.com",
      name: "Super Admin",
      passwordHash: await hash("SuperAdmin@123"),
      role: "SUPERADMIN",
      isActive: true,
      emailVerified: true,
    },
  });
  console.log(`✅ SuperAdmin: ${superAdmin.email}`);

  // ─────────────────────────────────────────
  // 2. ORGANIZATION (Demo Bookkeeping Firm)
  // ─────────────────────────────────────────
  console.log("\nCreating Organization...");
  const org = await prisma.organization.upsert({
    where: { slug: "demo-bookkeeping-co" },
    update: {},
    create: {
      name: "Demo Bookkeeping Co.",
      slug: "demo-bookkeeping-co",
      website: "https://demobookkeeping.com",
      phone: "+1-555-000-1234",
      address: "123 Finance Street, New York, NY 10001",
      isActive: true,
      settings: {
        allowClientSelfUpload: true,
        reminderFrequencyDays: 3,
        defaultDueDayOfMonth: 15,
      },
    },
  });
  console.log(`✅ Organization: ${org.name} (${org.slug})`);

  // ─────────────────────────────────────────
  // 3. ORGANIZATION OWNER (Admin User)
  // ─────────────────────────────────────────
  console.log("\nCreating Organization Owner...");
  const orgOwner = await prisma.user.upsert({
    where: { email: "owner@demobookkeeping.com" },
    update: {},
    create: {
      email: "owner@demobookkeeping.com",
      name: "Alice Owner",
      passwordHash: await hash("Owner@123"),
      role: "OWNER",
      isActive: true,
      emailVerified: true,
    },
  });
  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: orgOwner.id,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: orgOwner.id,
      role: "OWNER",
      isActive: true,
    },
  });
  console.log(`✅ Owner: ${orgOwner.email}`);

  // ─────────────────────────────────────────
  // 4. ADMIN
  // ─────────────────────────────────────────
  console.log("\nCreating Admin...");
  const admin = await prisma.user.upsert({
    where: { email: "admin@demobookkeeping.com" },
    update: {},
    create: {
      email: "admin@demobookkeeping.com",
      name: "Bob Admin",
      passwordHash: await hash("Admin@123"),
      role: "ADMIN",
      isActive: true,
      emailVerified: true,
    },
  });
  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: admin.id,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: admin.id,
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log(`✅ Admin: ${admin.email}`);

  // ─────────────────────────────────────────
  // 5. EMPLOYEES
  // ─────────────────────────────────────────
  console.log("\nCreating Employees...");
  const employeesData = [
    { name: "Carol Smith", email: "carol@demobookkeeping.com" },
    { name: "David Jones", email: "david@demobookkeeping.com" },
  ];
  const employees = [];
  for (const emp of employeesData) {
    const user = await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        email: emp.email,
        name: emp.name,
        passwordHash: await hash("Employee@123"),
        role: "EMPLOYEE",
        isActive: true,
        emailVerified: true,
      },
    });
    await prisma.organizationMember.upsert({
      where: {
        organizationId_userId: {
          organizationId: org.id,
          userId: user.id,
        },
      },
      update: {},
      create: {
        organizationId: org.id,
        userId: user.id,
        role: "EMPLOYEE",
        isActive: true,
      },
    });
    employees.push(user);
    console.log(`✅ Employee: ${user.email}`);
  }

  // ─────────────────────────────────────────
  // 6. CLIENTS + CLIENT USERS
  // ─────────────────────────────────────────
  console.log("\nCreating Clients...");
  const clientsData = [
    {
      name: "Acme Corporation",
      email: "acme@example.com",
      company: "Acme Corp",
      phone: "+1-555-111-2222",
      userEmail: "john@acmecorp.com",
      userName: "John Acme",
    },
    {
      name: "Blue Sky LLC",
      email: "bluesky@example.com",
      company: "Blue Sky LLC",
      phone: "+1-555-333-4444",
      userEmail: "jane@bluesky.com",
      userName: "Jane Blue",
    },
    {
      name: "Sunrise Retail",
      email: "sunrise@example.com",
      company: "Sunrise Retail Inc.",
      phone: "+1-555-555-6666",
      userEmail: "mark@sunrise.com",
      userName: "Mark Sunrise",
    },
  ];

  const createdClients = [];
  for (const cd of clientsData) {
    const client = await prisma.client.upsert({
      where: {
        // No unique on email+orgId in schema, use findFirst approach
        id: (
          await prisma.client.findFirst({
            where: { email: cd.email, organizationId: org.id },
          })
        )?.id ?? "new",
      },
      update: {},
      create: {
        organizationId: org.id,
        name: cd.name,
        email: cd.email,
        company: cd.company,
        phone: cd.phone,
        isActive: true,
      },
    });

    // Create client login user
    const clientUser = await prisma.user.upsert({
      where: { email: cd.userEmail },
      update: {},
      create: {
        email: cd.userEmail,
        name: cd.userName,
        passwordHash: await hash("Client@123"),
        role: "CLIENT",
        isActive: true,
        emailVerified: true,
      },
    });

    await prisma.clientUser.upsert({
      where: {
        clientId_userId: {
          clientId: client.id,
          userId: clientUser.id,
        },
      },
      update: {},
      create: {
        clientId: client.id,
        userId: clientUser.id,
        isPrimary: true,
      },
    });

    createdClients.push(client);
    console.log(`✅ Client: ${client.name} | Portal User: ${cd.userEmail}`);
  }

  // ─────────────────────────────────────────
  // 7. DOCUMENT TYPES (Default Library)
  // ─────────────────────────────────────────
  console.log("\nCreating Document Types...");
  const docTypes = [
    // Banking
    { name: "Bank Statement", category: "Banking", isDefault: true, description: "Monthly bank statement for all accounts" },
    { name: "Credit Card Statement", category: "Banking", isDefault: true, description: "Monthly credit card statement" },
    { name: "Loan Statement", category: "Banking", isDefault: false, description: "Loan account statement" },
    // Payroll
    { name: "Payroll Summary", category: "Payroll", isDefault: true, description: "Monthly payroll summary report" },
    { name: "Payroll Tax Filing", category: "Payroll", isDefault: false, description: "Quarterly payroll tax documents" },
    // Expenses
    { name: "Receipts & Invoices", category: "Expenses", isDefault: true, description: "All business receipts and vendor invoices" },
    { name: "Expense Report", category: "Expenses", isDefault: true, description: "Monthly expense summary" },
    // Tax
    { name: "Sales Tax Report", category: "Tax", isDefault: false, description: "Monthly/quarterly sales tax report" },
    { name: "Prior Year Tax Return", category: "Tax", isDefault: false, description: "Copy of prior year tax return" },
    // Revenue
    { name: "Sales Report", category: "Revenue", isDefault: true, description: "Monthly sales or revenue report" },
    { name: "Accounts Receivable", category: "Revenue", isDefault: false, description: "AR aging report" },
    // Other
    { name: "Other Document", category: "Other", isDefault: false, description: "Miscellaneous document" },
  ];

  for (const dt of docTypes) {
    await prisma.documentType.upsert({
      where: {
        id: (await prisma.documentType.findFirst({ where: { name: dt.name } }))?.id ?? "new",
      },
      update: {},
      create: dt,
    });
  }
  console.log(`✅ Created ${docTypes.length} document types`);

  // ─────────────────────────────────────────
  // 8. SAMPLE CHECKLIST for first client
  // ─────────────────────────────────────────
  console.log("\nCreating Sample Checklist...");
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const firstClient = createdClients[0];

  const bankStmt = await prisma.documentType.findFirst({ where: { name: "Bank Statement" } });
  const receipts = await prisma.documentType.findFirst({ where: { name: "Receipts & Invoices" } });
  const payroll = await prisma.documentType.findFirst({ where: { name: "Payroll Summary" } });

  const checklist = await prisma.checklist.create({
    data: {
      organizationId: org.id,
      clientId: firstClient.id,
      title: `Monthly Bookkeeping - ${now.toLocaleString("default", { month: "long" })} ${year}`,
      description: "Please upload all required documents for monthly bookkeeping.",
      month,
      year,
      dueDate: new Date(year, month - 1, 20),
      status: "ACTIVE",
      items: {
        create: [
          {
            label: "Bank Statement",
            description: "Upload all bank account statements for this month",
            documentTypeId: bankStmt?.id,
            isRequired: true,
            order: 1,
            documentRequest: {
              create: {
                clientId: firstClient.id,
                documentTypeId: bankStmt?.id,
                label: "Bank Statement",
                isRequired: true,
                status: "PENDING",
                dueDate: new Date(year, month - 1, 20),
              },
            },
          },
          {
            label: "Receipts & Invoices",
            description: "Upload all business receipts and vendor invoices",
            documentTypeId: receipts?.id,
            isRequired: true,
            order: 2,
            documentRequest: {
              create: {
                clientId: firstClient.id,
                documentTypeId: receipts?.id,
                label: "Receipts & Invoices",
                isRequired: true,
                status: "PENDING",
                dueDate: new Date(year, month - 1, 20),
              },
            },
          },
          {
            label: "Payroll Summary",
            description: "Upload payroll summary for the month",
            documentTypeId: payroll?.id,
            isRequired: false,
            order: 3,
            documentRequest: {
              create: {
                clientId: firstClient.id,
                documentTypeId: payroll?.id,
                label: "Payroll Summary",
                isRequired: false,
                status: "PENDING",
                dueDate: new Date(year, month - 1, 20),
              },
            },
          },
        ],
      },
    },
  });
  console.log(`✅ Sample Checklist created for ${firstClient.name}`);

  // ─────────────────────────────────────────────
  // 9. SAMPLE TRANSACTIONS + QUERY
  // ─────────────────────────────────────────────
  console.log("\nCreating Sample Transactions...");

  const txData = [
    { date: new Date(year, month - 1, 3),  amount: -1250.00, description: "Office Depot — supplies",        category: "Expenses", status: "CLEAR"   },
    { date: new Date(year, month - 1, 7),  amount: -480.50,  description: "Unknown vendor — POS #4421",     category: "Expenses", status: "UNCLEAR" },
    { date: new Date(year, month - 1, 10), amount: 8500.00,  description: "Client payment — Invoice #1042", category: "Revenue",  status: "CLEAR"   },
    { date: new Date(year, month - 1, 14), amount: -220.00,  description: "AWS — cloud services",           category: "Office",   status: "CLEAR"   },
    { date: new Date(year, month - 1, 18), amount: -1800.00, description: "Contractor payment — J.Smith",   category: "Payroll",  status: "RESOLVED"},
    { date: new Date(year, month - 1, 22), amount: -95.40,   description: "Uber receipt — no memo",         category: "Travel",   status: "UNCLEAR" },
  ];

  const createdTxs = [];
  for (const tx of txData) {
    const created = await prisma.transaction.create({
      data: {
        clientId:    firstClient.id,
        date:        tx.date,
        amount:      tx.amount,
        description: tx.description,
        category:    tx.category,
        source:      "MANUAL",
        status:      tx.status,
        createdById: orgOwner.id,
      },
    });
    createdTxs.push(created);
  }

  // Create a sample query on the first UNCLEAR transaction
  const unclearTx = createdTxs.find((t) => t.status === "UNCLEAR");
  if (unclearTx) {
    await prisma.transactionQuery.create({
      data: {
        transactionId: unclearTx.id,
        question:      "Can you confirm what this payment was for? We need the vendor name and a business purpose.",
        context:       "This appeared on your bank statement on the 7th and we cannot identify the vendor from the POS terminal ID.",
        createdById:   orgOwner.id,
        status:        "PENDING",
      },
    });
  }

  console.log(`✅ Created ${txData.length} transactions with 1 sample query`);


  // ─────────────────────────────────────────
  // SUMMARY
  // ─────────────────────────────────────────
  console.log("\n────────────────────────────────────────");
  console.log("🎉 Seed complete! Login credentials:\n");
  console.log("🔐 SUPERADMIN");
  console.log("   Email   : superadmin@bookkeepingos.com");
  console.log("   Password: SuperAdmin@123\n");
  console.log("🏢 ORGANIZATION OWNER");
  console.log("   Email   : owner@demobookkeeping.com");
  console.log("   Password: Owner@123\n");
  console.log("👤 ADMIN");
  console.log("   Email   : admin@demobookkeeping.com");
  console.log("   Password: Admin@123\n");
  console.log("👷 EMPLOYEES");
  console.log("   carol@demobookkeeping.com / Employee@123");
  console.log("   david@demobookkeeping.com / Employee@123\n");
  console.log("🤝 CLIENT PORTAL USERS");
  console.log("   john@acmecorp.com    / Client@123  ← has pending query");
  console.log("   jane@bluesky.com     / Client@123");
  console.log("   mark@sunrise.com     / Client@123");
  console.log("────────────────────────────────────────\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
