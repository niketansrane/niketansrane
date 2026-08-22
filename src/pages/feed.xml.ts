import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPublishedPosts, postUrl } from "../lib/posts";

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: "Niketan Rane",
    description:
      "Writing on developer productivity, authentication, machine learning, and building tools that make engineers' lives easier.",
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.excerpt,
      pubDate: post.data.pubDate,
      link: postUrl(post),
    })),
    customData: "<language>en-us</language>",
  });
}
