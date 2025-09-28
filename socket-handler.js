import { Server } from "socket.io";
import { randomUUID } from 'crypto';

export default function injectSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ['GET', 'POST'],
      credentials: true
    },
    maxHttpBufferSize: 20 * 1024 * 1024, // 20MB max for images
    transports: ['websocket', 'polling'],
    allowEIO3: true
  });

  // Namespace for image transfers (giữ nguyên)
  const imageNamespace = io.of('/images');
  const images = new Map();

  imageNamespace.on('connection', socket => {
  //  console.log(`Images: User connected: ${socket.id}`);

    let sentInitialImages = false;
    socket.on('request-initial-images', () => {
      if (!sentInitialImages) {
        for (const [id, { name, type, data }] of images) {
          socket.emit('image-added', { id, name, type, data });
        }
        sentInitialImages = true;
      }
    });

    socket.on('new-image', ({ name, type, data }) => {
      if (!name || !type || !data) {
        console.error('Images: Invalid image data received');
        return;
      }
      const id = randomUUID();
      images.set(id, { name, type, data });
      imageNamespace.emit('image-added', { id, name, type, data });
    });

    socket.on('delete-image', id => {
      if (images.delete(id)) {
        imageNamespace.emit('image-deleted', id);
      }
    });

    socket.on('disconnect', () => {
     // console.log(`Images: User disconnected: ${socket.id}`);
    });
  });

  // Namespace for text transfers
  const textNamespace = io.of('/text');
  const texts = new Map();

  textNamespace.on('connection', socket => {
 //   console.log(`Texts: User connected: ${socket.id}`);

    let sentInitialTexts = false;
    socket.on('request-initial-texts', () => {
      if (!sentInitialTexts) {
        for (const [id, { html }] of texts) {
          socket.emit('text-added', { id, html });
        }
        sentInitialTexts = true;
      }
    });

    socket.on('new-text', ({ html }) => {
      if (!html) {
        console.error('Texts: Invalid HTML data received');
        return;
      }
      const id = randomUUID();
      texts.set(id, { html });
      textNamespace.emit('text-added', { id, html });
    });

    socket.on('update-text', ({ id, html }) => {
      if (texts.has(id) && html) {
        texts.set(id, { html });
        textNamespace.emit('text-updated', { id, html });
      }
    });

    socket.on('delete-text', id => {
      if (texts.delete(id)) {
        textNamespace.emit('text-deleted', id);
      }
    });

    socket.on('disconnect', () => {
     // console.log(`Texts: User disconnected: ${socket.id}`);
    });
  });
}