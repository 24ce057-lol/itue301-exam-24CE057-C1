const router = require('express').Router();
const controller = require('../controllers/hubController');
const auth = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
router.get('/', controller.list);
router.patch('/:id', auth, authorize('agent'), controller.toggle);
module.exports = router;
