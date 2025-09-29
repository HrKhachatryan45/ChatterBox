import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
  ].filter(Boolean),
  server: {
    port: 5173,
    proxy:{
      '/auth':{
        target: 'http://localhost:8000',
        changeOrigin: true
      },
      '/user':{
        target: 'http://localhost:8000',
        changeOrigin: true
      },
    },
    allowedHosts:[
      'v05j1kbk-5173.uks1.devtunnels.ms'
    ]
  },
  

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
