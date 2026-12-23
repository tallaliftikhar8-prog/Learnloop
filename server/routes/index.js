const router = require('express').Router();
const { auth } = require('../middleware/auth');

router.use('/auth', require('./auth'));      // public: register / login / forgot / reset
router.use(auth);                            // everything below needs a valid session
router.use(require('./courses'));
router.use(require('./student'));
router.use(require('./instructor'));

module.exports = router;
