const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');
const qr = require('qrcode');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.static('public'));
app.use(express.json());
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/creator.html');
});

app.post('/events', (req, res) => {
  const eventId = db.createEvent();
  res.redirect(`/event-created.html?event=${eventId}`);
});

app.post('/events/:eventId/questions', (req, res) => {
  const { eventId } = req.params;
  const { question, urgent, raiseHand } = req.body;
  const newQuestion = db.addQuestion(eventId, { question, urgent, raiseHand });
  if (!newQuestion) {
    return res.status(404).send('Event not found');
  }
  io.to(eventId).emit('new_question', newQuestion);
  res.status(201).json(newQuestion);
});

app.get('/events/:eventId', (req, res) => {
    const { eventId } = req.params;
    const event = db.getEvent(eventId);
    if (!event) {
        return res.status(404).send('Event not found');
    }
    res.json(event);
});

io.on('connection', (socket) => {
  console.log('a user connected');

  socket.on('join_event', (eventId) => {
    socket.join(eventId);
    console.log(`a user joined event ${eventId}`);
  });

  socket.on('generate_qr_code', (url) => {
    qr.toDataURL(url, (err, dataUrl) => {
      if (err) {
        console.error('Error generating QR code', err);
        return;
      }
      socket.emit('qr_code', dataUrl);
    });
  });

  socket.on('pin_question', ({ eventId, questionId }) => {
    db.pinQuestion(eventId, questionId);
    io.to(eventId).emit('event_updated', db.getEvent(eventId));
  });

  socket.on('delete_question', ({ eventId, questionId }) => {
    db.deleteQuestion(eventId, questionId);
    io.to(eventId).emit('event_updated', db.getEvent(eventId));
  });

  socket.on('merge_questions', ({ eventId, questionIds }) => {
    db.mergeQuestions(eventId, questionIds);
    io.to(eventId).emit('event_updated', db.getEvent(eventId));
  });

  socket.on('disconnect', () => {
    console.log('user disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
