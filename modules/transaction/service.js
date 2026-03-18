/**
 * Transaction Service — Phase 2
 * Business logic for transaction management and clarification workflow
 */

const prisma   = require("../../services/db");
const { createLogger } = require("../../services/logger");
const notification = require("../../services/notification");

const log = createLogger("transaction-service");

// ─────────────────────────────────────────────
// TRANSACTIONS
// ─────────────────────────────────────────────

/**
 * List transactions for a client with filters + pagination
 */
async function listTransactions({ clientId, orgId, status, search, page = 1, limit = 20 }) {
  const skip = (page - 1) * limit;

  const where = {
    clientId,
    client: { organizationId: orgId },
    deletedAt: null,
    ...(status && status !== "ALL" && { status }),
    ...(search && {
      OR: [
        { description: { contains: search, mode: "insensitive" } },
        { reference:   { contains: search, mode: "insensitive" } },
        { category:    { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: "desc" },
      include: {
        createdBy: { select: { id: true, name: true } },
        queries: {
          orderBy: { createdAt: "desc" },
          include: {
            createdBy: { select: { id: true, name: true } },
            responses: {
              orderBy: { createdAt: "desc" },
              take: 1,
              include: {
                respondedBy: { select: { id: true, name: true } },
              },
            },
            _count: { select: { responses: true } },
          },
        },
        _count: { select: { queries: true } },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

/**
 * Get a single transaction
 */
async function getTransaction({ transactionId, clientId, orgId }) {
  return prisma.transaction.findFirst({
    where: {
      id: transactionId,
      clientId,
      client: { organizationId: orgId },
      deletedAt: null,
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      queries: {
        orderBy: { createdAt: "asc" },
        include: {
          createdBy: { select: { id: true, name: true } },
          responses: {
            orderBy: { createdAt: "asc" },
            include: {
              respondedBy: { select: { id: true, name: true, avatarUrl: true } },
            },
          },
        },
      },
    },
  });
}

/**
 * Create a transaction manually
 */
async function createTransaction({ clientId, orgId, userId, data }) {
  const { date, amount, description, reference, category, source = "MANUAL", notes } = data;

  const tx = await prisma.transaction.create({
    data: {
      clientId,
      date:        new Date(date),
      amount,
      description,
      reference:   reference || null,
      category:    category  || null,
      source,
      notes:       notes     || null,
      status:      "CLEAR",
      createdById: userId,
    },
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });

  log.info("Transaction created", { transactionId: tx.id, clientId, userId });
  return tx;
}

/**
 * Update a transaction
 */
async function updateTransaction({ transactionId, clientId, orgId, data }) {
  const tx = await prisma.transaction.findFirst({
    where: { id: transactionId, clientId, client: { organizationId: orgId }, deletedAt: null },
  });
  if (!tx) return null;

  return prisma.transaction.update({
    where: { id: transactionId },
    data: {
      ...(data.date        !== undefined && { date:        new Date(data.date) }),
      ...(data.amount      !== undefined && { amount:      data.amount }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.reference   !== undefined && { reference:   data.reference }),
      ...(data.category    !== undefined && { category:    data.category }),
      ...(data.notes       !== undefined && { notes:       data.notes }),
      ...(data.status      !== undefined && { status:      data.status }),
    },
    include: { createdBy: { select: { id: true, name: true } } },
  });
}

/**
 * Soft-delete a transaction
 */
async function deleteTransaction({ transactionId, clientId, orgId }) {
  const tx = await prisma.transaction.findFirst({
    where: { id: transactionId, clientId, client: { organizationId: orgId }, deletedAt: null },
  });
  if (!tx) return false;

  await prisma.transaction.update({
    where: { id: transactionId },
    data:  { deletedAt: new Date() },
  });
  log.info("Transaction deleted", { transactionId, clientId });
  return true;
}

/**
 * Flag a transaction as unclear + optionally create first query
 */
async function flagTransaction({ transactionId, clientId, orgId, userId, question, context }) {
  const tx = await prisma.transaction.findFirst({
    where: { id: transactionId, clientId, client: { organizationId: orgId }, deletedAt: null },
  });
  if (!tx) return null;

  // Mark as unclear + create query atomically
  const [updatedTx, query] = await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data:  { status: "UNCLEAR" },
    }),
    prisma.transactionQuery.create({
      data: {
        transactionId,
        question,
        context: context || null,
        createdById: userId,
        status: "PENDING",
      },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  log.info("Transaction flagged", { transactionId, queryId: query.id, userId });

  // Notify client
  await notifyClientQueryCreated({ transactionId, query, clientId, orgId });

  return { transaction: updatedTx, query };
}

// ─────────────────────────────────────────────
// QUERIES
// ─────────────────────────────────────────────

/**
 * List all pending queries for a client (used in client portal)
 */
async function listPendingQueries({ clientId, userId }) {
  // Verify this user belongs to the client
  const membership = await prisma.clientUser.findFirst({
    where: { clientId, userId },
  });
  if (!membership) return [];

  return prisma.transactionQuery.findMany({
    where: {
      status: "PENDING",
      transaction: { clientId, deletedAt: null },
    },
    orderBy: { createdAt: "desc" },
    include: {
      transaction: {
        select: {
          id: true, date: true, amount: true, description: true,
          reference: true, category: true, status: true,
        },
      },
      createdBy: { select: { id: true, name: true } },
      responses: {
        orderBy: { createdAt: "asc" },
        include: { respondedBy: { select: { id: true, name: true } } },
      },
    },
  });
}

/**
 * Add a query to an existing (already-unclear) transaction
 */
async function createQuery({ transactionId, clientId, orgId, userId, question, context }) {
  const tx = await prisma.transaction.findFirst({
    where: { id: transactionId, clientId, client: { organizationId: orgId }, deletedAt: null },
  });
  if (!tx) return null;

  const query = await prisma.transactionQuery.create({
    data: {
      transactionId,
      question,
      context: context || null,
      createdById: userId,
      status: "PENDING",
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      transaction: { select: { id: true, description: true, amount: true, date: true } },
    },
  });

  // Ensure transaction is marked unclear
  if (tx.status === "CLEAR") {
    await prisma.transaction.update({
      where: { id: transactionId },
      data:  { status: "UNCLEAR" },
    });
  }

  await notifyClientQueryCreated({ transactionId, query, clientId, orgId });

  log.info("Query created", { queryId: query.id, transactionId, userId });
  return query;
}

/**
 * Close a query (bookkeeper marks it resolved)
 */
async function closeQuery({ queryId, transactionId, orgId, userId }) {
  const query = await prisma.transactionQuery.findFirst({
    where: {
      id: queryId,
      transactionId,
      transaction: { client: { organizationId: orgId } },
    },
  });
  if (!query) return null;

  const updated = await prisma.transactionQuery.update({
    where: { id: queryId },
    data:  { status: "CLOSED", closedAt: new Date() },
  });

  // Check if all queries on this transaction are closed → resolve transaction
  const openQueries = await prisma.transactionQuery.count({
    where: { transactionId, status: { in: ["PENDING", "ANSWERED"] } },
  });

  if (openQueries === 0) {
    await prisma.transaction.update({
      where: { id: transactionId },
      data:  { status: "RESOLVED" },
    });
    log.info("Transaction auto-resolved", { transactionId });
  }

  log.info("Query closed", { queryId, closedBy: userId });
  return updated;
}

// ─────────────────────────────────────────────
// RESPONSES
// ─────────────────────────────────────────────

/**
 * Submit a response to a query (client action)
 */
async function submitResponse({ queryId, clientId, userId, responseText }) {
  // Verify query belongs to this client's transaction
  const query = await prisma.transactionQuery.findFirst({
    where: {
      id: queryId,
      status: "PENDING",
      transaction: { clientId, deletedAt: null },
    },
    include: {
      transaction: { select: { id: true, description: true, amount: true } },
      createdBy:   { select: { id: true, name: true, email: true } },
    },
  });
  if (!query) return null;

  const [response] = await prisma.$transaction([
    prisma.transactionResponse.create({
      data: {
        queryId,
        responseText,
        respondedById: userId,
      },
      include: {
        respondedBy: { select: { id: true, name: true } },
      },
    }),
    prisma.transactionQuery.update({
      where: { id: queryId },
      data:  { status: "ANSWERED" },
    }),
  ]);

  log.info("Response submitted", { queryId, responseId: response.id, userId });

  // Notify bookkeeper
  await notifyBookkeeperResponse({ query, response, clientId });

  return response;
}

// ─────────────────────────────────────────────
// NOTIFICATION HELPERS
// ─────────────────────────────────────────────

async function notifyClientQueryCreated({ transactionId, query, clientId, orgId }) {
  try {
    const clientUsers = await prisma.clientUser.findMany({
      where: { clientId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    const org = await prisma.organization.findFirst({
      where: { clients: { some: { id: clientId } } },
      select: { name: true },
    });

    for (const cu of clientUsers) {
      await notification.createNotification({
        userId:   cu.userId,
        clientId,
        type:     "DOCUMENT_MISSING", // reusing existing enum; extend in production
        title:    "New question about a transaction",
        body:     `Your bookkeeper has a question: "${query.question.slice(0, 80)}${query.question.length > 80 ? "…" : ""}"`,
        data:     { queryId: query.id, transactionId },
      });
    }
  } catch (e) {
    log.warn("Failed to notify client of new query", { queryId: query.id, error: e.message });
  }
}

async function notifyBookkeeperResponse({ query, response, clientId }) {
  try {
    // Notify the bookkeeper who created the query
    await notification.createNotification({
      userId:   query.createdById,
      clientId,
      type:     "DOCUMENT_UPLOADED",
      title:    "Client responded to your question",
      body:     `Response received: "${response.responseText.slice(0, 80)}${response.responseText.length > 80 ? "…" : ""}"`,
      data:     { queryId: query.id, responseId: response.id },
    });
  } catch (e) {
    log.warn("Failed to notify bookkeeper of response", { queryId: query.id, error: e.message });
  }
}

// ─────────────────────────────────────────────
// SUMMARY STATS
// ─────────────────────────────────────────────

async function getTransactionStats({ clientId, orgId }) {
  const [total, clear, unclear, resolved, pendingQueries] = await Promise.all([
    prisma.transaction.count({ where: { clientId, client: { organizationId: orgId }, deletedAt: null } }),
    prisma.transaction.count({ where: { clientId, client: { organizationId: orgId }, deletedAt: null, status: "CLEAR" } }),
    prisma.transaction.count({ where: { clientId, client: { organizationId: orgId }, deletedAt: null, status: "UNCLEAR" } }),
    prisma.transaction.count({ where: { clientId, client: { organizationId: orgId }, deletedAt: null, status: "RESOLVED" } }),
    prisma.transactionQuery.count({
      where: { status: "PENDING", transaction: { clientId, deletedAt: null } },
    }),
  ]);

  return { total, clear, unclear, resolved, pendingQueries };
}

module.exports = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  flagTransaction,
  listPendingQueries,
  createQuery,
  closeQuery,
  submitResponse,
  getTransactionStats,
};
