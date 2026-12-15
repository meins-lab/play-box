import { existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig } from 'vite';

const root = import.meta.dirname;
const NOT_PAGES = new Set(['dist', 'node_modules', 'public']);
// 아직 내보내지 않는 게임: 운영 빌드에서 페이지와 public 자산을 모두 뺀다. 개발 서버에서는 그대로 열린다
const UNRELEASED = new Set(['sword', 'takoyaki', 'waruru-mansion', 'pair-link', 'bubble-pop', 'brick-smash', 'jelly-merge']);

// 루트의 <게임>/index.html을 모두 입력으로 잡는다. 게임을 추가할 때 이 파일은 고치지 않는다
const games = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !NOT_PAGES.has(d.name) && !UNRELEASED.has(d.name))
  .filter((d) => existsSync(resolve(root, d.name, 'index.html')))
  .map((d) => [d.name, resolve(root, d.name, 'index.html')]);

export default defineConfig({
  plugins: [
    {
      name: 'drop-unreleased-assets',
      apply: 'build',
      closeBundle() {
        for (const name of UNRELEASED) {
          rmSync(resolve(root, 'dist', name), { recursive: true, force: true });
        }
      },
    },
  ],
  build: {
    rollupOptions: {
      input: { home: resolve(root, 'index.html'), ...Object.fromEntries(games) },
    },
  },
});
