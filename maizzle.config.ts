import { defineConfig } from '@maizzle/framework';

export default defineConfig({
  content: ['emails/letter.vue'],
  css: { inline: true, purge: false },
  plaintext: true,
  server: { host: '127.0.0.1', port: 4188 },
});
