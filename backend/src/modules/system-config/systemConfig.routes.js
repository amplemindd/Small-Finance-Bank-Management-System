const express = require('express');
const router = express.Router();

const authenticate = require('../../middleware/authenticate');
const validate = require('../../middleware/validate');
const systemConfigController = require('./systemConfig.controller');
const {
  createParameterSchema,
  updateParameterSchema,
  listParametersSchema,
} = require('./systemConfig.validation');

router.use(authenticate);

router.get('/', validate(listParametersSchema), systemConfigController.listParameters);
router.post('/', validate(createParameterSchema), systemConfigController.createParameter);
router.patch('/:id', validate(updateParameterSchema), systemConfigController.updateParameter);

module.exports = router;