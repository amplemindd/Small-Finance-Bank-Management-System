const express = require("express");
const router = express.Router();
const authenticate = require("../../middleware/authenticate");
const { authorizePermissions } = require("../../middleware/authorize");
const { listPermissions } = require("./permissions.controller");

router.use(authenticate);

router.get("/", authorizePermissions("ROLE_VIEW"), listPermissions);

module.exports = router;