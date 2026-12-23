import { siteMetadata } from "@/data/siteMetadata";

/**
 * Structured data (schema.org, as JSON-LD) that describes a page to search engines.
 * Only facts the site already shows go in here.
 */

const siteUrl = siteMetadata.siteUrl;
const personId = `${siteUrl}/#person`;

export function personData() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": personId,
    name: "Kostas Georgiou",
    alternateName: "Konstantinos Georgiou",
    url: siteUrl,
    image: `${siteUrl}${siteMetadata.avatarImage}`,
    jobTitle: "ML Engineer",
    description: siteMetadata.description,
    sameAs: [siteMetadata.github, siteMetadata.linkedin, siteMetadata.scholar],
  };
}

interface Post {
  id: string;
  data: { title: string; summary: string; publishedAt: Date; imageName?: string };
}

export function blogPostData(post: Post) {
  const url = `${siteUrl}/blog/${post.id}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.data.title,
    description: post.data.summary,
    datePublished: post.data.publishedAt.toISOString(),
    url,
    mainEntityOfPage: url,
    ...(post.data.imageName && { image: encodeURI(`${siteUrl}/blog/${post.data.imageName}`) }),
    author: { "@type": "Person", "@id": personId, name: "Kostas Georgiou", url: siteUrl },
  };
}

/** The text of the script tag. A "<" is escaped, so no value can close the tag early. */
export function toJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
