const { Server } = require('socket.io');
const Order = require('../models/Order');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const GroupCart = require('../models/GroupCart');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST', 'PATCH'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join room based on role/entity
    socket.on('join_room', (data) => {
      const { type, id } = data; // type: 'order', 'agent', 'restaurant'
      if (type && id) {
        const roomName = `${type}:${id}`;
        socket.join(roomName);
        console.log(`Socket ${socket.id} joined room: ${roomName}`);
      }
    });

    // Leave room
    socket.on('leave_room', (data) => {
      const { type, id } = data;
      if (type && id) {
        const roomName = `${type}:${id}`;
        socket.leave(roomName);
        console.log(`Socket ${socket.id} left room: ${roomName}`);
      }
    });

    // Agent emits location
    socket.on('agent:location_update', (data) => {
      const { orderId, lat, lng } = data;
      if (orderId && lat && lng) {
        // Broadcast to the specific order room
        io.to(`order:${orderId}`).emit('agent:location_update', { orderId, lat, lng });
      }
    });

    // Group Cart Events
    socket.on('groupcart:join', (data) => {
      const { token } = data;
      if (token) {
        socket.join(`groupcart:${token}`);
        console.log(`Socket ${socket.id} joined groupcart:${token}`);
      }
    });

    socket.on('groupcart:update', async (data) => {
      const { token } = data;
      if (token) {
        try {
          const cart = await GroupCart.findOne({ shareLink: token }).populate('participants.userId', 'name');
          io.to(`groupcart:${token}`).emit('groupcart:sync', cart);
        } catch (error) {
          console.error(error);
        }
      }
    });

    socket.on('groupcart:lock', (data) => {
      const { token } = data;
      io.to(`groupcart:${token}`).emit('groupcart:locked', { token });
    });

    socket.on('groupcart:payment_update', (data) => {
      const { token, mode, splitPayments } = data;
      io.to(`groupcart:${token}`).emit('groupcart:payment_sync', { mode, splitPayments });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  // Admin stats interval every 60s
  setInterval(async () => {
    try {
      const sockets = await io.in('admin').fetchSockets();
      if (sockets.length > 0) {
        const [activeUsers, pendingOrders, pendingRestaurants] = await Promise.all([
          io.engine.clientsCount,
          Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'preparing', 'ready', 'picked-up'] } }),
          Restaurant.countDocuments({ isApproved: false })
        ]);

        io.to('admin').emit('admin:stats_update', {
          activeUsers,
          ordersInProgress: pendingOrders,
          pendingApprovals: pendingRestaurants
        });
      }
    } catch (error) {
      console.error('Stats interval error:', error);
    }
  }, 60000);

  return io;
};

const getIo = () => {
  if (!io) {
    throw new Error('Socket.io is not initialized');
  }
  return io;
};

module.exports = { initSocket, getIo };
