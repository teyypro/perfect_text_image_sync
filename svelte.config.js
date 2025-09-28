// svelte.config.js
import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
export default {
  kit: {
    adapter: adapter()    // chỉ adapter-node, không onListen, không vite config ở đây
  }
};
