import type { Conversation, Message, Person } from "./types";

export const people: Record<string, Person> = {
  you: { id: "you", name: "You", tone: "#40566b" },
  mira: { id: "mira", name: "Mira", tone: "#8a5a44" },
  dev: { id: "dev", name: "Dev", tone: "#4f6b57" },
  anika: { id: "anika", name: "Anika", tone: "#7a6436" },
};

const now = new Date();

function at(daysAgo: number, hour: number, minute: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function text(
  id: string,
  conversationId: string,
  senderId: string,
  body: string,
  timestamp: string,
  state: Message["state"] = "read",
  extra: Partial<Message> = {},
): Message {
  return {
    id,
    conversationId,
    senderId,
    senderName: people[senderId]?.name ?? senderId,
    body,
    timestamp,
    state,
    mine: senderId === "you",
    kind: "text",
    reactions: [],
    ...extra,
  };
}

export const seedConversations: Conversation[] = [
  {
    id: "family",
    name: "The Family Table",
    kind: "group",
    members: [people.you, people.mira, people.dev, people.anika],
    lastMessage: "I'll set the table.",
    lastAt: at(0, 9, 2),
    unread: 2,
    muted: false,
    pinned: true,
    tone: "#4f6b57",
    description: "Four people. One table.",
  },
  {
    id: "mira",
    name: "Mira",
    kind: "dm",
    members: [people.you, people.mira],
    lastMessage: "Perfect.",
    lastAt: at(0, 8, 42),
    unread: 0,
    muted: false,
    tone: "#8a5a44",
    description: "Sister · Toronto",
  },
  {
    id: "dev",
    name: "Dev",
    kind: "dm",
    members: [people.you, people.dev],
    lastMessage: "Sent the recipe.",
    lastAt: at(0, 9, 12),
    unread: 1,
    muted: false,
    tone: "#4f6b57",
    description: "Brother · Pune",
  },
  {
    id: "anika",
    name: "Anika",
    kind: "dm",
    members: [people.you, people.anika],
    lastMessage: "The photos are lovely.",
    lastAt: at(3, 17, 40),
    unread: 0,
    muted: true,
    tone: "#7a6436",
    description: "Cousin · Vancouver",
  },
];

export const seedMessages: Record<string, Message[]> = {
  family: [
    text(
      "sys-1",
      "family",
      "mira",
      "Mira added Anika to the table.",
      at(2, 18, 2),
      "read",
      { kind: "system", senderName: "Mira" },
    ),
    text(
      "fam-1",
      "family",
      "mira",
      "Reached home. The rain finally stopped.",
      at(2, 18, 5),
    ),
    text(
      "fam-2",
      "family",
      "you",
      "Good. How are the mangoes?",
      at(2, 18, 8),
    ),
    text(
      "fam-3",
      "family",
      "dev",
      "The mangoes survived the trip.",
      at(2, 18, 12),
      "read",
      {
        kind: "image",
        media: {
          alt: "A bowl of mangoes on a kitchen counter",
          simulated: true,
          width: 4,
          height: 3,
        },
      },
    ),
    text(
      "fam-4",
      "family",
      "anika",
      "A voice note",
      at(1, 9, 14),
      "read",
      {
        kind: "voice",
        media: { alt: "Voice message", durationSeconds: 14, simulated: true },
      },
    ),
    text(
      "fam-5",
      "family",
      "you",
      "Call Sunday? I can do 8 your time.",
      at(1, 9, 20),
    ),
    text(
      "fam-6",
      "family",
      "mira",
      "8 works. I'll bring the photos.",
      at(0, 8, 40),
      "read",
      {
        replyTo: {
          id: "fam-5",
          senderName: "You",
          excerpt: "Call Sunday? I can do 8 your time.",
        },
      },
    ),
    text(
      "fam-7",
      "family",
      "dev",
      "I'll set the table.",
      at(0, 9, 2),
      "read",
      { reactions: [{ emoji: "♥", count: 2, mine: false }] },
    ),
  ],
  mira: [
    text("mira-1", "mira", "mira", "Did you book the tickets?", at(1, 19, 10)),
    text("mira-2", "mira", "you", "Yes — window seats.", at(1, 19, 14)),
    text("mira-3", "mira", "mira", "Perfect.", at(0, 8, 42)),
  ],
  dev: [
    text(
      "dev-1",
      "dev",
      "dev",
      "Sent the recipe.",
      at(0, 9, 12),
      "read",
      {
        kind: "file",
        media: { alt: "Recipe", filename: "mango-chutney.txt", sizeLabel: "2 KB" },
      },
    ),
  ],
  anika: [
    text(
      "anika-1",
      "anika",
      "anika",
      "The photos are lovely.",
      at(3, 17, 40),
    ),
  ],
};
