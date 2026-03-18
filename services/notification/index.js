/**
 * Notification Service
 * Node.js only — never import in Edge Runtime files.
 */

const { createLogger } = require("../logger");
const log = createLogger("notification-service");

function getDb() { return require("../db"); }

async function createNotification({ userId, clientId, type, title, body, data = {}, channel = "IN_APP" }) {
  if (!userId) return null;
  try {
    return await getDb().notification.create({
      data: { userId, clientId: clientId || null, type, title, body, data, channel },
    });
  } catch (err) {
    log.error("createNotification failed", { userId, type, error: err.message });
    return null;
  }
}

async function notifyDocumentUploaded({ document, client, organization }) {
  try {
    const members = await getDb().organizationMember.findMany({
      where: { organizationId: organization.id, isActive: true, role: { in: ["OWNER","ADMIN","EMPLOYEE"] } },
    });
    await Promise.all(members.map((m) =>
      createNotification({
        userId: m.userId, clientId: client.id,
        type: "DOCUMENT_UPLOADED",
        title: "New document uploaded",
        body: `${client.name} uploaded "${document.originalName}"`,
        data: { documentId: document.id, clientId: client.id },
      })
    ));
  } catch (err) { log.warn("notifyDocumentUploaded failed", { error: err.message }); }
}

async function notifyDocumentApproved({ document, client, organization, clientUsers }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    await Promise.all((clientUsers || []).map(async (cu) => {
      await createNotification({
        userId: cu.userId, clientId: client.id,
        type: "DOCUMENT_APPROVED",
        title: "Document approved",
        body: `"${document.originalName}" has been approved.`,
        data: { documentId: document.id },
      });
      try {
        const email = require("../email");
        await email.sendDocumentApproved({ to: cu.user?.email, clientName: cu.user?.name, documentName: document.originalName, orgName: organization.name });
      } catch (e) { log.warn("Approval email failed", { error: e.message }); }
    }));
  } catch (err) { log.warn("notifyDocumentApproved failed", { error: err.message }); }
}

async function notifyDocumentRejected({ document, client, organization, clientUsers, reason }) {
  const portalUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/portal`;
  try {
    await Promise.all((clientUsers || []).map(async (cu) => {
      await createNotification({
        userId: cu.userId, clientId: client.id,
        type: "DOCUMENT_REJECTED",
        title: "Document needs attention",
        body: `"${document.originalName}" was returned. ${reason || ""}`.trim(),
        data: { documentId: document.id, reason },
      });
      try {
        const email = require("../email");
        await email.sendDocumentRejected({ to: cu.user?.email, clientName: cu.user?.name, documentName: document.originalName, orgName: organization.name, reason, portalUrl });
      } catch (e) { log.warn("Rejection email failed", { error: e.message }); }
    }));
  } catch (err) { log.warn("notifyDocumentRejected failed", { error: err.message }); }
}

async function sendMissingDocumentReminders({ checklistId }) {
  const portalUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/portal`;
  try {
    const prisma = getDb();
    const checklist = await prisma.checklist.findUnique({
      where: { id: checklistId },
      include: {
        client: { include: { clientUsers: { include: { user: true } }, organization: true } },
        items: { include: { documentRequest: true } },
      },
    });
    if (!checklist) return null;

    const missingItems = checklist.items
      .filter((i) => ["PENDING","MISSING"].includes(i.documentRequest?.status))
      .map((i) => i.label);
    if (!missingItems.length) return { sent: 0, missingCount: 0 };

    const { client } = checklist;
    const org = client.organization;

    await Promise.all(client.clientUsers.map(async (cu) => {
      await createNotification({
        userId: cu.userId, clientId: client.id,
        type: "REMINDER_SENT",
        title: "Documents still needed",
        body: `${missingItems.length} document(s) pending for "${checklist.title}"`,
        data: { checklistId, missingItems },
      });
      try {
        const email = require("../email");
        await email.sendDocumentReminder({ to: cu.user.email, clientName: cu.user.name, orgName: org.name, checklistTitle: checklist.title, dueDate: checklist.dueDate, portalUrl, missingItems });
      } catch (e) { log.warn("Reminder email failed", { error: e.message }); }
    }));

    const requestIds = checklist.items.filter((i) => i.documentRequest).map((i) => i.documentRequest.id);
    if (requestIds.length) {
      await prisma.documentRequest.updateMany({
        where: { id: { in: requestIds }, status: { in: ["PENDING","MISSING"] } },
        data:  { reminderSentAt: new Date() },
      });
    }

    return { sent: client.clientUsers.length, missingCount: missingItems.length };
  } catch (err) {
    log.error("sendMissingDocumentReminders failed", { checklistId, error: err.message });
    return null;
  }
}

module.exports = { createNotification, notifyDocumentUploaded, notifyDocumentApproved, notifyDocumentRejected, sendMissingDocumentReminders };
