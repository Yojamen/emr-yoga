import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/emr-yoga/', // WAJIB ADA UNTUK GITHUB PAGES
})