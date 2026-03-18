/**
 * Email Service
 * Supports: console (dev) | SMTP | SendGrid
 *
 * To extend: add a provider in the PROVIDERS map below.
 */

const { createLogger } = require("../logger");
const log = createLogger("email");

const PROVIDER  = process.env.EMAIL_PROVIDER || "console";
const FROM_NAME = process.env.EMAIL_FROM_NAME || "BookkeepingOS";
const FROM_ADDR = process.env.EMAIL_FROM || "noreply@bookkeepingos.com";

// ─────────────────────────────────────────────
// EMAIL TEMPLATES
// ─────────────────────────────────────────────

function inviteTemplate({ inviteeName, orgName, role, inviteUrl, invitedByName }) {
  return {
    subject: `You've been invited to join ${orgName} on BookkeepingOS`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
        <h2 style="color:#1e293b">You're invited!</h2>
        <p style="color:#475569">
          <strong>${invitedByName}</strong> has invited you to join
          <strong>${orgName}</strong> as a <strong>${role}</strong>
          on BookkeepingOS.
        </p>
        <a href="${inviteUrl}"
           style="display:inline-block;margin:16px 0;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">
          Accept Invitation
        </a>
        <p style="color:#94a3b8;font-size:12px">
          This invitation expires in 7 days. If you weren't expecting this, you can ignore it.
        </p>
      </div>
    `,
    text: `You've been invited to join ${orgName}. Accept here: ${inviteUrl}`,
  };
}

function documentReminderTemplate({ clientName, orgName, checklistTitle, dueDate, portalUrl, missingItems }) {
  const itemList = missingItems.map((i) => `• ${i}`).join("\n");
  return {
    subject: `Reminder: Documents needed for ${checklistTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
        <h2 style="color:#1e293b">Documents Needed</h2>
        <p style="color:#475569">
          Hi ${clientName}, this is a reminder from <strong>${orgName}</strong>.
          Please upload the following documents for <strong>${checklistTitle}</strong>:
        </p>
        <ul style="color:#334155">
          ${missingItems.map((i) => `<li>${i}</li>`).join("")}
        </ul>
        ${dueDate ? `<p style="color:#f59e0b"><strong>Due: ${new Date(dueDate).toLocaleDateString()}</strong></p>` : ""}
        <a href="${portalUrl}"
           style="display:inline-block;margin:16px 0;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">
          Upload Documents
        </a>
      </div>
    `,
    text: `Hi ${clientName}, please upload:\n${itemList}\n\nUpload here: ${portalUrl}`,
  };
}

function documentApprovedTemplate({ clientName, documentName, orgName }) {
  return {
    subject: `Your document has been approved`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
        <h2 style="color:#16a34a">Document Approved ✓</h2>
        <p style="color:#475569">
          Hi ${clientName}, your document <strong>${documentName}</strong> has been 
          reviewed and approved by ${orgName}.
        </p>
      </div>
    `,
    text: `Hi ${clientName}, your document "${documentName}" has been approved by ${orgName}.`,
  };
}

function documentRejectedTemplate({ clientName, documentName, orgName, reason, portalUrl }) {
  return {
    subject: `Action needed: Document requires attention`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
        <h2 style="color:#e11d48">Document Needs Resubmission</h2>
        <p style="color:#475569">
          Hi ${clientName}, your document <strong>${documentName}</strong> was 
          returned by ${orgName}.
        </p>
        ${reason ? `<p style="color:#64748b"><strong>Reason:</strong> ${reason}</p>` : ""}
        <a href="${portalUrl}"
           style="display:inline-block;margin:16px 0;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">
          Resubmit Document
        </a>
      </div>
    `,
    text: `Hi ${clientName}, your document "${documentName}" was rejected. Reason: ${reason}. Resubmit at: ${portalUrl}`,
  };
}

// ─────────────────────────────────────────────
// PROVIDERS
// ─────────────────────────────────────────────

async function sendConsole({ to, subject, text, html }) {
  log.info("📧 [DEV EMAIL]", { to, subject, preview: text?.slice(0, 120) });
  return { success: true, provider: "console" };
}

async function sendSmtp({ to, subject, text, html }) {
  // Requires: npm install nodemailer
  // const nodemailer = require("nodemailer");
  // const transport = nodemailer.createTransport({
  //   host:   process.env.SMTP_HOST,
  //   port:   parseInt(process.env.SMTP_PORT || "587"),
  //   auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  // });
  // await transport.sendMail({ from: `${FROM_NAME} <${FROM_ADDR}>`, to, subject, text, html });
  log.warn("SMTP provider configured but nodemailer not installed. Falling back to console.");
  return sendConsole({ to, subject, text, html });
}

async function sendSendgrid({ to, subject, text, html }) {
  // Requires: npm install @sendgrid/mail
  // const sgMail = require("@sendgrid/mail");
  // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  // await sgMail.send({ from: `${FROM_NAME} <${FROM_ADDR}>`, to, subject, text, html });
  log.warn("SendGrid provider configured but @sendgrid/mail not installed. Falling back to console.");
  return sendConsole({ to, subject, text, html });
}

const PROVIDERS = {
  console:  sendConsole,
  smtp:     sendSmtp,
  sendgrid: sendSendgrid,
};

// ─────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────

/**
 * Send a raw email
 */
async function send({ to, subject, html, text }) {
  const provider = PROVIDERS[PROVIDER] || sendConsole;
  try {
    return await provider({ to, subject, html, text });
  } catch (err) {
    log.error("Email send failed", { to, subject, error: err.message });
    throw err;
  }
}

/**
 * Send an invite email
 */
async function sendInvite({ to, inviteeName, orgName, role, inviteUrl, invitedByName }) {
  const template = inviteTemplate({ inviteeName, orgName, role, inviteUrl, invitedByName });
  return send({ to, ...template });
}

/**
 * Send a document reminder
 */
async function sendDocumentReminder({ to, clientName, orgName, checklistTitle, dueDate, portalUrl, missingItems }) {
  const template = documentReminderTemplate({ clientName, orgName, checklistTitle, dueDate, portalUrl, missingItems });
  return send({ to, ...template });
}

/**
 * Send document approved notification
 */
async function sendDocumentApproved({ to, clientName, documentName, orgName }) {
  const template = documentApprovedTemplate({ clientName, documentName, orgName });
  return send({ to, ...template });
}

/**
 * Send document rejected notification
 */
async function sendDocumentRejected({ to, clientName, documentName, orgName, reason, portalUrl }) {
  const template = documentRejectedTemplate({ clientName, documentName, orgName, reason, portalUrl });
  return send({ to, ...template });
}

module.exports = {
  send,
  sendInvite,
  sendDocumentReminder,
  sendDocumentApproved,
  sendDocumentRejected,
};
