const express = require('express');
const router = express.Router();

const controller = require('../controllers/orderDetailController');

router.get('/', controller.getAllOrderDetails);
router.get('/:id', controller.getOrderDetailById);
router.post('/', controller.createOrderDetail);
router.put('/:id', controller.updateOrderDetail);
router.delete('/:id', controller.deleteOrderDetail);

module.exports = router;