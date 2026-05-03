const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const devices = {};

app.get('/', (req, res) => {
  res.send('Device Controller Server Running! ✅');
});

io.on('connection', (socket) => {
  console.log('Connected: ' + socket.id);

  socket.on('register-device', (deviceInfo) => {
    devices[socket.id] = {
      id: socket.id,
      name: deviceInfo.name,
      type: deviceInfo.type,
      battery: deviceInfo.battery || 'N/A',
      network: deviceInfo.network || 'N/A',
      connectedAt: new Date().toLocaleString()
    };
    io.emit('devices-list', Object.values(devices));
  });

  socket.on('send-command', (data) => {
    const { targetId, command } = data;
    if (devices[targetId]) {
      io.to(targetId).emit('receive-command', {
        command: command,
        from: socket.id
      });
    }
  });

  socket.on('command-response', (data) => {
    const { targetId, response } = data;
    io.to(targetId).emit('receive-response', response);
  });

  socket.on('notification', (data) => {
    Object.values(devices).forEach(device => {
      if (device.type === 'controller') {
        io.to(device.id).emit('new-notification', {
          from: devices[socket.id]?.name, ...data
        });
      }
    });
  });

  socket.on('disconnect', () => {
    delete devices[socket.id];
    io.emit('devices-list', Object.values(devices));
  });
});

server.listen(3001, () => {
  console.log('✅ Server chal raha hai port 3001 pe');
  console.log('✅ Open karo: http://localhost:3001');
});