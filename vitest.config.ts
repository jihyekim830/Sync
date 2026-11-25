import path from 'path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    execArgv: ['--no-webstorage'],
    globals: true,
    setupFiles: './vitest.setup.ts',
    alias: {
      '@': path.resolve(__dirname, './src'),
      // server-only 패키지 미설치로 인한 Vitest 정적 모듈 해석 오류를 방지하기 위한 우회(stub) 매핑
      'server-only': path.resolve(__dirname, './src/shared/lib/test-utils.ts'),
    },
  },
});
