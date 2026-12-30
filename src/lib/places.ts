/** Pages of the club that are not rooms. */
export const PLACES = [
  { href: "/weekly", name: "Topic of the week", about: "One question for everyone." },
  { href: "/top", name: "What the club loves", about: "Films, books and the rest, from S to D." },
  { href: "/social/feed?tag=recommend&sort=useful", name: "Recommendations", about: "What members swear by, the most useful first." },
  { href: "/events", name: "Events", about: "Evenings together. Opens at a hundred men." },
  { href: "/magazine", name: "The magazine", about: "Coming when we are a hundred." },
  { href: "/badges", name: "Badges", about: "What they mean and how they are earned." },
  { href: "/words", name: "Dictionary", about: "Our words and what they mean here." },
  { href: "/founders", name: "Founders", about: "The first hundred men." },
] as const;
