import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để cùng một bản build chạy được trên GitHub Pages (thư mục con) và trong app Android.
export default defineConfig({ plugins: [react()], base: './' });
