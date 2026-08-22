import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const blogs = await getCollection('blogs');
  const sortedPosts = blogs.sort((a, b) => b.data.lastmod.localeCompare(a.data.lastmod));

  return rss({
    title: 'Niketan Rane',
    description: 'Personal blog and writings of Niketan Rane on developer productivity, AI systems, and machine learning.',
    site: context.site?.toString() || 'https://www.niketansrane.com',
    items: sortedPosts.map((post) => {
      const isoDate = /^\d{4}-\d{2}$/.test(post.data.datetime)
        ? `${post.data.datetime}-01`
        : post.data.datetime;
      return {
        title: post.data.title,
        pubDate: new Date(`${isoDate}T00:00:00Z`),
        description: post.data.excerpt,
        link: `/blogs/${post.slug}/`,
      };
    }),
    customData: `<language>en-us</language>`,
  });
}
