/** The club's rooms. Add or rename one here; the id is what gets stored with a post. */
export const ROOMS = [
  { id: "lounge", name: "The Lounge", about: "Anything on your mind." },
  { id: "real-talk", name: "Real Talk", about: "The heavy stuff. Listen first." },
  { id: "training", name: "Training", about: "Lifting, running, recovering." },
  { id: "history", name: "History & Strategy", about: "Wars, empires, maps and what-ifs." },
  { id: "books-film", name: "Culture", about: "What you read, watched, played and heard." },
  { id: "work", name: "Work & Money", about: "Jobs, projects, bills." },
] as const;

export type RoomId = (typeof ROOMS)[number]["id"];

export const ROOM_IDS = ROOMS.map((r) => r.id) as [RoomId, ...RoomId[]];

export function findRoom(id: string | undefined) {
  return ROOMS.find((r) => r.id === id);
}
