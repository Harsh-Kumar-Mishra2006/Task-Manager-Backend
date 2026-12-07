//routes/chatRoutes.js

const express = require('express');
const router = express.Router();
const { getConversations, getMessages, startConversationByEmail } = require('../controllers/chatController');
const authenticateToken = require('../middleware/authMiddleware');

router.use(authenticateToken); // All chat routes require login

router.get('/conversations', getConversations);
router.get('/messages/:conversationId', getMessages);
router.post('/start', startConversationByEmail);

module.exports = router;