#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const postsData = JSON.parse(await readFile(resolve(ROOT, 'content/posts.json'), 'utf8'));

// Helper to convert HTML inside .prose to clean Markdown/MDX
function htmlToMdx(html) {
  let content = html.replace(/\r\n/g, '\n');

  // Handle pre.mermaid
  content = content.replace(/<pre class="mermaid">([\s\S]*?)<\/pre>/g, (match, code) => {
    return `\n\`\`\`mermaid\n${code.trim()}\n\`\`\`\n`;
  });

  // Handle pre/code blocks with syntax classes
  content = content.replace(/<pre><code class="language-([a-zA-Z0-9_-]+)">([\s\S]*?)<\/code><\/pre>/g, (match, lang, code) => {
    const unescaped = code
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"');
    return `\n\`\`\`${lang}\n${unescaped.trim()}\n\`\`\`\n`;
  });

  // Handle plain pre/code
  content = content.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (match, code) => {
    const unescaped = code
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"');
    return `\n\`\`\`\n${unescaped.trim()}\n\`\`\`\n`;
  });

  // Inline code
  content = content.replace(/<code>(.*?)<\/code>/g, (m, c) => `\`${c.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')}\``);

  // Headings
  content = content.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, '\n## $1\n');
  content = content.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, '\n### $1\n');
  content = content.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/g, '\n#### $1\n');

  // Horizontal rules
  content = content.replace(/<hr\s*\/?>/g, '\n---\n');

  // Images - fix relative image paths to root-relative /assets/images/
  content = content.replace(/<img\s+src="([^"]+)"\s+alt="([^"]*)"[^>]*\/?>/g, (m, src, alt) => {
    let cleanSrc = src;
    if (cleanSrc.includes('assets/images/')) {
      cleanSrc = '/assets/images/' + cleanSrc.split('assets/images/')[1];
    }
    return `\n![${alt}](${cleanSrc})\n`;
  });

  // Links - fix relative links to /
  content = content.replace(/<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, text) => {
    let cleanHref = href;
    if (cleanHref.startsWith('../../') || cleanHref.startsWith('../')) {
      cleanHref = cleanHref.replace(/^(\.\.\/)+/, '/');
    }
    return `[${text.trim()}](${cleanHref})`;
  });

  // Bold & Italic
  content = content.replace(/<strong>([\s\S]*?)<\/strong>/g, '**$1**');
  content = content.replace(/<b>([\s\S]*?)<\/b>/g, '**$1**');
  content = content.replace(/<em>([\s\S]*?)<\/em>/g, '*$1*');
  content = content.replace(/<i>([\s\S]*?)<\/i>/g, '*$1*');

  // Blockquotes
  content = content.replace(/<blockquote>([\s\S]*?)<\/blockquote>/g, (m, quote) => {
    const lines = quote.trim().split('\n').map(l => `> ${l.trim()}`).join('\n');
    return `\n${lines}\n`;
  });

  // Lists
  content = content.replace(/<ul>([\s\S]*?)<\/ul>/g, (m, list) => {
    const items = list.match(/<li>([\s\S]*?)<\/li>/g) || [];
    const mdItems = items.map(it => {
      const text = it.replace(/<\/?li>/g, '').trim();
      return `- ${text}`;
    }).join('\n');
    return `\n${mdItems}\n`;
  });

  content = content.replace(/<ol>([\s\S]*?)<\/ol>/g, (m, list) => {
    const items = list.match(/<li>([\s\S]*?)<\/li>/g) || [];
    const mdItems = items.map((it, idx) => {
      const text = it.replace(/<\/?li>/g, '').trim();
      return `${idx + 1}. ${text}`;
    }).join('\n');
    return `\n${mdItems}\n`;
  });

  // Paragraphs
  content = content.replace(/<p>([\s\S]*?)<\/p>/g, (m, p) => `\n${p.trim()}\n`);

  // Unescape standard HTML entities in prose
  content = content
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');

  // Clean lines: trim leading/trailing whitespace outside code blocks
  const lines = content.split('\n');
  let inCode = false;
  const cleanedLines = lines.map(line => {
    if (line.startsWith('```')) {
      inCode = !inCode;
      return line.trim();
    }
    if (inCode) return line;
    return line.trim();
  });

  content = cleanedLines.join('\n');
  content = content.replace(/\n{3,}/g, '\n\n');

  return content.trim();
}

async function migrate() {
  console.log(`Migrating ${postsData.posts.length} posts...`);
  await mkdir(resolve(ROOT, 'src/content/blogs/personal'), { recursive: true });

  for (const post of postsData.posts) {
    const postHtmlPath = resolve(ROOT, 'blogs', post.path, 'index.html');
    if (!existsSync(postHtmlPath)) {
      console.warn(`File not found: ${postHtmlPath}`);
      continue;
    }

    const html = await readFile(postHtmlPath, 'utf8');

    // Extract tags from HTML
    const tagMatches = [...html.matchAll(/<span class="post-tag">([^<]+)<\/span>/g)].map(m => m[1]);
    const tags = tagMatches.length ? tagMatches : [];

    // Extract prose section
    const startIdx = html.indexOf('<div class="prose">');
    const endIdx = html.indexOf('<footer class="post-footer">');
    let body = '';
    if (startIdx !== -1 && endIdx !== -1) {
      const rawProse = html.substring(startIdx + '<div class="prose">'.length, endIdx);
      const lastDiv = rawProse.lastIndexOf('</div>');
      const proseContent = lastDiv !== -1 ? rawProse.substring(0, lastDiv) : rawProse;
      body = htmlToMdx(proseContent);
    } else {
      console.warn(`Could not extract prose from ${postHtmlPath}`);
    }

    // Build frontmatter
    const frontmatter = [
      '---',
      `title: ${JSON.stringify(post.title)}`,
      `excerpt: ${JSON.stringify(post.excerpt)}`,
      post.excerptHome ? `excerptHome: ${JSON.stringify(post.excerptHome)}` : null,
      `datetime: ${JSON.stringify(post.datetime)}`,
      `dateDisplay: ${JSON.stringify(post.dateDisplay)}`,
      `lastmod: ${JSON.stringify(post.lastmod)}`,
      `readingTime: ${JSON.stringify(post.readingTime)}`,
      `category: ${JSON.stringify(post.category || 'technical')}`,
      `tags: ${JSON.stringify(tags)}`,
      '---',
      '',
      body,
      ''
    ].filter(line => line !== null).join('\n');

    const targetMdxPath = resolve(ROOT, 'src/content/blogs', `${post.path}.mdx`);
    await mkdir(dirname(targetMdxPath), { recursive: true });
    await writeFile(targetMdxPath, frontmatter, 'utf8');
    console.log(`  ✓ Migrated -> src/content/blogs/${post.path}.mdx`);
  }

  console.log('Migration complete!');
}

migrate().catch(console.error);
