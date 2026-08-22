#!/usr/bin/env node
/**
 * Scaffolds a new MDX blog post in src/content/blogs/
 *
 * Usage:
 *   npm run new-post -- --slug my-post --title "My Title" \
 *     --excerpt "Short summary." --reading "5 min read" \
 *     [--category technical|personal] [--tags "AI, Web"]
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import readline from 'node:readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        out[key] = next;
        i++;
      } else {
        out[key] = true;
      }
    }
  }
  return out;
}

async function promptQuestion(rl, query, defaultVal = '') {
  return new Promise((res) => {
    const promptText = defaultVal ? `${query} [${defaultVal}]: ` : `${query}: `;
    rl.question(promptText, (ans) => {
      res(ans.trim() || defaultVal);
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  let title = args.title;
  let slug = args.slug;
  let excerpt = args.excerpt;
  let readingTime = args.reading || args.readingTime;
  let category = args.category || 'technical';
  let rawTags = args.tags || '';

  if (!title || !slug) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log('\n--- Create New Blog Post ---');
    if (!title) title = await promptQuestion(rl, 'Title');
    if (!slug) {
      const defaultSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      slug = await promptQuestion(rl, 'Slug', defaultSlug);
    }
    if (!category || category === true) category = await promptQuestion(rl, 'Category (technical/personal)', 'technical');
    if (!readingTime) readingTime = await promptQuestion(rl, 'Reading Time', '5 min read');
    if (!excerpt) excerpt = await promptQuestion(rl, 'Excerpt / Summary');
    if (!rawTags) rawTags = await promptQuestion(rl, 'Tags (comma-separated)', category === 'personal' ? 'Personal, Reflections' : 'Engineering');

    rl.close();
  }

  if (!title || !slug) {
    console.error('Error: Both --title and --slug are required.');
    process.exit(1);
  }

  const now = new Date();
  const yyyyMm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const yyyyMmDd = `${yyyyMm}-${String(now.getDate()).padStart(2, '0')}`;
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dateDisplay = `${months[now.getMonth()]} ${now.getFullYear()}`;

  const tags = typeof rawTags === 'string'
    ? rawTags.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  const subDir = category === 'personal' ? 'personal' : '';
  const postDir = subDir ? resolve(ROOT, 'src/content/blogs', subDir) : resolve(ROOT, 'src/content/blogs');
  const postPath = resolve(postDir, `${slug}.mdx`);

  if (existsSync(postPath)) {
    console.error(`Error: File already exists at ${postPath}`);
    process.exit(1);
  }

  const content = `---
title: ${JSON.stringify(title)}
excerpt: ${JSON.stringify(excerpt || '')}
datetime: ${JSON.stringify(yyyyMm)}
dateDisplay: ${JSON.stringify(dateDisplay)}
lastmod: ${JSON.stringify(yyyyMmDd)}
readingTime: ${JSON.stringify(readingTime || '5 min read')}
category: ${JSON.stringify(category)}
tags: ${JSON.stringify(tags)}
---

## Introduction

Write your post introduction here in Markdown.

## Deep Dive

Here is an example code block with syntax highlighting:

\`\`\`python
def example():
    print("Hello from MDX!")
\`\`\`

## Visualizations & Interactive Components

You can drop interactive React components or Mermaid diagrams anywhere:

\`\`\`mermaid
flowchart LR
    A[Start] --> B[Process]
    B --> C[Done]
\`\`\`
`;

  await mkdir(postDir, { recursive: true });
  await writeFile(postPath, content, 'utf8');

  console.log(`\n✓ Successfully created post at: src/content/blogs/${subDir ? subDir + '/' : ''}${slug}.mdx`);
  console.log('Run `npm run dev` to start writing with live preview!\n');
}

main().catch(console.error);
