// sockets/chatSocket.js
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected to socket: ${socket.user.userId}`);

    socket.on('sendMessage', async (data) => {
      const { conversationId, text } = data;
      const senderId = socket.user.userId;

      try {
        // 1. Save message to DB
        const message = await Message.create({
          conversationId,
          sender: senderId,
          text
        });

        // 2. Update the conversation's lastMessage
        const conversation = await Conversation.findByIdAndUpdate(
          conversationId,
          { lastMessage: message._id },
          { new: true }
        ).populate('participants', '_id');

        // 3. Emit the message to the OTHER user
        const recipientId = conversation.participants.find(
          p => p._id.toString() !== senderId.toString()
        );

        if (recipientId) {
          io.to(recipientId._id.toString()).emit('receiveMessage', message);
        }
        
        // Also emit to the sender so their UI updates
        socket.emit('receiveMessage', message);

      } catch (error) {
        console.error('Socket message error:', error);
      }
    });
  });
};