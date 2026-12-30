export const LIMITS = {
  title: 120,
  thread: 4000,
  reply: 2000,
  bio: 200,
  city: 40,
  askMe: 120,
  workTitle: 150,
  creator: 100,
  note: 2000,
  favourites: 4,
  motivationMin: 100,
  motivation: 2000,
  reason: 300,
} as const;

export const REPORT_REASONS = [
  "Written by AI",
  "Harassment or threats",
  "Hate",
  "Spam or selling",
  "Someone may be in danger",
] as const;
