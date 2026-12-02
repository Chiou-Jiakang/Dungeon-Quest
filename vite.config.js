import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const qa = mode === 'qa';

  return {
    plugins: qa ? [{
      name: 'dungeon-quest-qa-observer',
      apply: 'build',
      enforce: 'post',
      transform(code, id) {
        const path = id.replace(/\\/g, '/').split('?')[0];

        if (path.endsWith('/src/main.js')) {
          return code + '\nwindow.__dqQaGame = game;\n';
        }
      }
    }] : [],

    build: {
      outDir: qa ? 'dist-qa' : 'dist',
      emptyOutDir: true,

      license: {
        fileName: 'THIRD_PARTY_LICENSES.md'
      },

      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{
              name: 'vendor',
              test: /[\\/]node_modules[\\/]/
            }]
          }
        }
      }
    }
  };
});
