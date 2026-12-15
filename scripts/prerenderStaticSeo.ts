import fs from 'node:fs';
import path from 'node:path';
import {
  applyStaticSeoHtmlMutations,
  getAllStaticPrerenderPaths,
} from '../src/utils/seoStaticHtml';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

function main() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    throw new Error(`Missing built dist/index.html at ${BASE_HTML_PATH}. Run vite build first.`);
  }

  const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf-8');
  const routes = getAllStaticPrerenderPaths().filter((r) => r !== '/');

  let writtenCount = 0;
  for (const routePath of routes) {
    const cleanRel = routePath.replace(/^\/+/, '');
    if (!cleanRel) continue;

    const targetDir = path.join(DIST_DIR, cleanRel);
    fs.mkdirSync(targetDir, { recursive: true });

    const rendered = applyStaticSeoHtmlMutations(baseHtml, routePath, false);
    const targetFile = path.join(targetDir, 'index.html');
    fs.writeFileSync(targetFile, rendered, 'utf-8');
    writtenCount += 1;
  }

  console.log(`[SEO Prerender] Generated ${writtenCount} static route HTML files under dist/.`);
}

main();
