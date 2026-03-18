/**
 * Transaction Module — Public API
 * Import from here in API routes and other modules.
 *
 * @example
 * const { listTransactions, flagTransaction } = require("@/modules/transaction");
 */

const service = require("./service");
const { TRANSACTION_PERMISSIONS } = require("./rbac");

module.exports = {
  ...service,
  TRANSACTION_PERMISSIONS,
};
