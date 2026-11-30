const express = require('express');
const router = express.Router();
const deliveryZoneController = require('../controllers/deliveryZoneController');

router.get('/', deliveryZoneController.getActiveDeliveryZones);

module.exports = router;
