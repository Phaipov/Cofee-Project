const express = require('express');
const router = express.Router();

const controller = require('../controllers/tableController');

router.get('/', controller.getAllTables);
router.get('/:id', controller.getTableById);
router.post('/', controller.createTable);
router.put('/:id', controller.updateTable);
router.delete('/:id', controller.deleteTable);

module.exports = router;