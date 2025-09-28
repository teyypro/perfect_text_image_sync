// src/lib/realtime.js
import { io } from 'socket.io-client';
import { browser } from '$app/environment';

export let textSocket = null;
export let imageSocket = null;

if (browser) {
  textSocket = io(window.location.origin + '/text', {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    upgrade: true,
    forceNew: false
  });

  textSocket.on('connect', () => {
    console.log('Connected to /video namespace');
  });
  textSocket.on('connect_error', (err) => {
    console.error('Video Socket.IO connect_error:', err.message);
  });
  textSocket.on('error', (err) => {
    console.error('Video Socket.IO error:', err);
  });

  imageSocket = io(window.location.origin + '/images', {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    upgrade: true,
    forceNew: false
  });

  imageSocket.on('connect', () => {
    console.log('Connected to /images namespace');
    imageSocket.emit('request-initial-images');
  });
  imageSocket.on('connect_error', (err) => {
    console.error('Images Socket.IO connect_error:', err.message);
  });
  imageSocket.on('error', (err) => {
    console.error('Images Socket.IO error:', err);
  });
}