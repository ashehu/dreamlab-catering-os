import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const distDir = join(root, 'dist')

mkdirSync(join(distDir, 'server'), { recursive: true })
mkdirSync(join(distDir, '.openai'), { recursive: true })
copyFileSync(join(root, '.openai', 'hosting.json'), join(distDir, '.openai', 'hosting.json'))

writeFileSync(
  join(distDir, 'server', 'index.js'),
  `const INDEX_PATH = '/index.html';

export default {
  async fetch(request, env) {
    if (env?.ASSETS?.fetch) {
      const response = await env.ASSETS.fetch(request);
      if (response.status !== 404) {
        return response;
      }

      const indexUrl = new URL(INDEX_PATH, request.url);
      return env.ASSETS.fetch(new Request(indexUrl, request));
    }

    return new Response('DreamLab Catering OS deployment is missing its static asset binding.', {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  },
};
`,
)
