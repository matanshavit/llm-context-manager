import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react', '@wxt-dev/unocss'],

  vite: () => ({
    plugins: [
      Icons({
        compiler: 'jsx',
        jsx: 'react',
        autoInstall: true,
      }),
    ],
  }),

  manifest: {
    name: 'LLM Context Manager',
    version: '0.0.1',
    permissions: ['storage', 'scripting'],
    host_permissions: ['https://claude.ai/*', 'https://api.anthropic.com/*'],
    content_scripts: [
      {
        matches: ['https://claude.ai/*'],
        js: ['content-main.js'],
        run_at: 'document_start',
        world: 'MAIN',
      },
    ],
  },
});
