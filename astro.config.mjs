import { defineConfig } from 'astro/config';
import tableLabels from './src/integrations/table-labels.mjs';

// 机场综合 jichangzh.blog
// 全站静态 HTML 输出；统一 HTTPS、非 www、尾部斜杠。
export default defineConfig({
  site: 'https://jichangzh.blog',
  trailingSlash: 'always',
  output: 'static',
  compressHTML: true,
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
  integrations: [tableLabels()],
});
