#!/usr/bin/env node
/**
 * Verification script to guarantee 100% backward compatibility of all routes in dist/
 */

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST = resolve(ROOT, 'dist');

const REQUIRED_ROUTES = [
  { path: 'index.html', desc: 'Home page (/)' },
  { path: 'about/index.html', desc: 'About page (/about/)' },
  { path: 'blogs/index.html', desc: 'Blogs index (/blogs/)' },
  { path: 'blogs/understanding-2-and-1-bash-redirection/index.html', desc: 'Post: Understanding 2>&1' },
  { path: 'blogs/workflow-ai-assisted-development/index.html', desc: 'Post: AI-Assisted Development' },
  { path: 'blogs/personal/returning-to-myself/index.html', desc: 'Post: Returning to Myself (personal)' },
  { path: 'blogs/shanashma-claude-code-plugin-azure-devops/index.html', desc: 'Post: Shanashma Plugin' },
  { path: 'blogs/claude-agent-continuous-codebase-improvement/index.html', desc: 'Post: Claude Continuous Improvement' },
  { path: 'blogs/teaching-machines-find-right-reviewers/index.html', desc: 'Post: Teaching Machines' },
  { path: 'blogs/understanding-authentication-openid/index.html', desc: 'Post: OpenID Connect' },
  { path: 'blogs/understanding-authentication-oauth/index.html', desc: 'Post: OAuth 2.0' },
  { path: '404.html', desc: '404 page (/404.html)' },
  { path: 'feed.xml', desc: 'RSS 2.0 feed (/feed.xml)' },
  { path: 'robots.txt', desc: 'Robots config (/robots.txt)' },
  { path: 'favicon.svg', desc: 'Favicon (/favicon.svg)' },
];

async function verify() {
  console.log('\n--- Verifying Static Build Routes in dist/ ---');
  let passed = 0;
  let failed = 0;

  if (!existsSync(DIST)) {
    console.error('Error: dist/ directory does not exist. Run `npm run build` first.');
    process.exit(1);
  }

  for (const route of REQUIRED_ROUTES) {
    const fullPath = resolve(DIST, route.path);
    if (existsSync(fullPath)) {
      console.log(`  ✓ PASS: ${route.desc.padEnd(45)} -> dist/${route.path}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${route.desc.padEnd(45)} -> Missing dist/${route.path}`);
      failed++;
    }
  }

  // Validate RSS feed content
  const feedPath = resolve(DIST, 'feed.xml');
  if (existsSync(feedPath)) {
    const feedXml = await readFile(feedPath, 'utf8');
    const itemCount = (feedXml.match(/<item>/g) || []).length;
    if (itemCount === 8) {
      console.log(`  ✓ PASS: RSS Feed item count verification     -> 8/8 posts in feed.xml`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: Expected 8 items in feed.xml, got ${itemCount}`);
      failed++;
    }
  }

  // Validate sitemap exists
  const sitemapExists = existsSync(resolve(DIST, 'sitemap-index.xml')) || existsSync(resolve(DIST, 'sitemap-0.xml')) || existsSync(resolve(DIST, 'sitemap.xml'));
  if (sitemapExists) {
    console.log(`  ✓ PASS: Sitemap generated                     -> sitemap found in dist/`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: Sitemap missing in dist/`);
    failed++;
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed.\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

verify().catch(console.error);
