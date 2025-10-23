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
    name: 'My Extension',
    version: '0.0.1',
    permissions: ['storage'],
  },
});
