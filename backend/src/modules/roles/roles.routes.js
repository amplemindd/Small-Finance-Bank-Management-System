const express = require("express");
const router = express.Router();
const authenticate = require("../../middleware/authenticate");
const { authorizePermissions } = require("../../middleware/authorize");
const {
  listRoles,
  createRole,
  updateRole,
  assignPermissions,
} = require("./roles.controller");

router.use(authenticate);

router.get("/", authorizePermissions("ROLE_VIEW"), listRoles);
router.post("/", authorizePermissions("ROLE_CREATE"), createRole);
router.patch("/:id", authorizePermissions("ROLE_MANAGE"), updateRole);
router.put("/:id/permissions", authorizePermissions("ROLE_MANAGE"), assignPermissions);

module.exports = router;