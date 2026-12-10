import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
    watch: {
      // 上传副本和构建产物不参与热更新，否则它们里面的 index.html / tsconfig 会被当成第二个项目
      ignored: ['**/github-upload/**', '**/dist/**', '**/.tmp/**', '**/*.zip'],
    },
  },
  build: {
    outDir: 'dist',
    target: 'es2022',
  },
});
