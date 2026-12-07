//controllers/chatController.js

const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Auth = require('../models/authModel');

// Get all conversations for the logged-in user
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.userId
    })
    .populate('participants', 'name email username') // Don't send passwords!
    .populate('lastMessage')
    .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get messages for a specific conversation
exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    
    // Verify user is part of this conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.userId
    });

    if (!conversation) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });
    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ADD FRIEND / START CHAT BY EMAIL
exports.startConversationByEmail = async (req, res) => {
  try {
    const { email } = req.body;
    const senderId = req.user.userId;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    // 1. Find the recipient in the database
    const recipient = await Auth.findOne({ email: email.trim().toLowerCase() });
    
    if (!recipient) {
      return res.status(404).json({ success: false, error: 'No user found with that email' });
    }

    // 2. Prevent chatting with yourself
    if (recipient._id.toString() === senderId) {
      return res.status(400).json({ success: false, error: 'You cannot chat with yourself' });
    }

    // 3. Check if a conversation already exists between these two
    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, recipient._id] }
    }).populate('participants', 'name email username');

    // 4. If not, create a new one
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, recipient._id]
      });
      // Populate after creation
      conversation = await conversation.populate('participants', 'name email username');
    }

    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};