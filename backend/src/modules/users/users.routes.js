const express = require("express");
const router = express.Router();
const authenticate = require("../../middleware/authenticate");
const { authorizePermissions } = require("../../middleware/authorize");
const {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateUserStatus,
  assignRoles,
} = require("./users.controller");

router.use(authenticate);

router.get("/", authorizePermissions("USER_VIEW"), listUsers);
router.get("/:id", authorizePermissions("USER_VIEW"), getUser);
router.post("/", authorizePermissions("USER_CREATE"), createUser);
router.patch("/:id", authorizePermissions("USER_UPDATE"), updateUser);
router.patch("/:id/status", authorizePermissions("USER_UPDATE"), updateUserStatus);
router.post("/:id/roles", authorizePermissions("ROLE_MANAGE"), assignRoles);

module.exports = router;