/**
 * Shared Constants
 * Single source of truth for enums used across frontend and backend
 */

export const ROLES = {
  SUPERADMIN: "SUPERADMIN",
  OWNER:      "OWNER",
  ADMIN:      "ADMIN",
  EMPLOYEE:   "EMPLOYEE",
  CLIENT:     "CLIENT",
};

export const ROLE_LABELS = {
  SUPERADMIN: "Super Admin",
  OWNER:      "Owner",
  ADMIN:      "Admin",
  EMPLOYEE:   "Employee",
  CLIENT:     "Client",
};

export const DOCUMENT_STATUS = {
  PENDING:  "PENDING",
  UPLOADED: "UPLOADED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  MISSING:  "MISSING",
};

export const DOCUMENT_STATUS_LABELS = {
  PENDING:  "Pending",
  UPLOADED: "Uploaded",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  MISSING:  "Missing",
};

export const CHECKLIST_STATUS = {
  ACTIVE:    "ACTIVE",
  COMPLETED: "COMPLETED",
  OVERDUE:   "OVERDUE",
  ARCHIVED:  "ARCHIVED",
};

export const INVITE_STATUS = {
  PENDING:  "PENDING",
  ACCEPTED: "ACCEPTED",
  EXPIRED:  "EXPIRED",
  REVOKED:  "REVOKED",
};

export const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

export const MONTHS_SHORT = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
];

export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const DOCUMENT_CATEGORIES = [
  "Banking",
  "Payroll",
  "Expenses",
  "Tax",
  "Revenue",
  "Other",
];

// Default document checklist for monthly bookkeeping
export const DEFAULT_MONTHLY_DOCUMENTS = [
  { label: "Bank Statement",         category: "Banking",  isRequired: true },
  { label: "Credit Card Statement",  category: "Banking",  isRequired: false },
  { label: "Payroll Summary",        category: "Payroll",  isRequired: false },
  { label: "Receipts & Invoices",    category: "Expenses", isRequired: true },
  { label: "Sales Report",           category: "Revenue",  isRequired: false },
];
