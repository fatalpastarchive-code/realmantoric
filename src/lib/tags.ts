/** What kind of post it is. `reply` tells the others what the writer is hoping for. Add or rename one here. */
export const TAGS = [
  { id: "advice", name: "Advice wanted", reply: "He is asking for advice. Say what you would do, and why." },
  { id: "listen", name: "Just listen", reply: "He wants to be heard, not fixed. Leave the advice out." },
  { id: "confession", name: "Confession", reply: "This was not easy to write. Answer with care." },
  { id: "regret", name: "Regret", reply: "He knows it went wrong. Tell him about yours, if you have one." },
  { id: "lesson", name: "Lesson learned", reply: "" },
  { id: "recommend", name: "Recommendation", reply: "Tried it? Say how it went." },
  { id: "question", name: "Question", reply: "" },
  { id: "debate", name: "Change my mind", reply: "He wants the best case against him. Go for the idea, not the man." },
  { id: "story", name: "Story", reply: "" },
  { id: "progress", name: "Progress", reply: "" },
  { id: "win", name: "Small win", reply: "" },
  { id: "venting", name: "Venting", reply: "Let him get it out. Solutions can wait." },
  /** Only admins can open one. It gets its own page. */
  { id: "weekly", name: "Topic of the week", reply: "" },
] as const;

export type TagId = (typeof TAGS)[number]["id"];

export const MEMBER_TAGS = TAGS.filter((t) => t.id !== "weekly");

export function findTag(id: string | undefined) {
  return TAGS.find((t) => t.id === id);
}
