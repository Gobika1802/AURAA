// Static content used before the database was connected.
// These are fallbacks: public pages show them when Supabase has no rows yet.

export type NewsPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
};

export const NEWS_POSTS: NewsPost[] = [
  {
    slug: "welcome-to-aura7f",
    title: "Welcome to AURA7F",
    excerpt:
      "AURA7F is now live as our clan community hub. Follow clan events, member projects, and achievements in one place.",
    content:
      "Welcome to AURA7F — our clan community hub.\n\nHere you can follow clan events and participation, see what members are building, and stay up to date with clan announcements.\n\nClan events are managed by Captain Basher. If you want to take part in an event or share your work, reach out through the Join or Contact page.",
    date: "2026-12-22",
  },
  {
    slug: "clan-events-are-live",
    title: "Clan events are live",
    excerpt:
      "Clan events and member participation are now posted publicly. Check the Clan Events page to see what is coming up.",
    content:
      "Clan events are now listed publicly on the Clan Events page.\n\nEach event shows the work members completed for it, including project titles and links where available.\n\nNew events are added and updated by Captain Basher.",
    date: "2026-12-22",
  },
  {
    slug: "roadmaps-and-domains",
    title: "Learning roadmaps and domains",
    excerpt:
      "Members are picking domains like Web Development, AI/ML, and Design, and following branch roadmaps from the basics.",
    content:
      "A core part of AURA7F is learning together.\n\nMembers choose a domain (for example Web Development, AI / Machine Learning, or UI/UX Design) and a branch inside it, then follow a roadmap from the basics to advanced topics.\n\nShare your progress, projects, and certificates with the clan as you complete each stage.",
    date: "2026-12-21",
  },
];

export type StaticMember = {
  handle: string;
  displayName: string;
  role: string;
  title: string;
  favoriteGame: string;
  bio: string;
};

export const STATIC_MEMBERS: StaticMember[] = [
  {
    handle: "basher",
    displayName: "Captain Basher",
    role: "CAPTAIN",
    title: "Clan Captain",
    favoriteGame: "Valorant",
    bio: "Clan captain. Manages clan events, announcements, and community coordination.",
  },
  {
    handle: "nova",
    displayName: "Nova",
    role: "BASHER",
    title: "Basher",
    favoriteGame: "Valorant",
    bio: "AURA7F Basher (core clan member).",
  },
  {
    handle: "razekit",
    displayName: "RazeKit",
    role: "BASHER",
    title: "Basher",
    favoriteGame: "Apex Legends",
    bio: "AURA7F Basher (core clan member).",
  },
];

export type StaticEvent = {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  location: string;
};

export const STATIC_EVENTS: StaticEvent[] = [
  {
    id: "static-1",
    title: "Clan Kickoff Meetup",
    description:
      "Our opening clan meetup. Introductions, goals for the season, and picking domains and branches for member roadmaps.",
    event_date: "2026-12-28",
    location: "Online",
  },
  {
    id: "static-2",
    title: "Weekend Scrim Session",
    description:
      "Casual weekend scrims for members. Teams, roles, and post-game review together as a clan.",
    event_date: "2027-01-04",
    location: "Online",
  },
];

export const CLAN_RULES: { title: string; rules: string[] }[] = [
  {
    title: "Respect",
    rules: [
      "Treat every member with respect — no harassment, hate speech, or personal attacks.",
      "Keep clan chats friendly. Disagreements are fine, disrespect is not.",
    ],
  },
  {
    title: "Fair play",
    rules: [
      "No cheating, hacking, exploiting bugs for advantage, or boosting accounts.",
      "Play fair in scrims and events; results are reviewed by the captain when needed.",
    ],
  },
  {
    title: "Activity & events",
    rules: [
      "Clan events and participation records are managed by Captain Basher.",
      "If you cannot join an event you signed up for, inform the captain in advance.",
      "Share your completed work (projects, links) so it can be recorded.",
    ],
  },
  {
    title: "Content",
    rules: [
      "Keep posts and shared links appropriate for the community.",
      "Do not spam advertisements or unrelated promotions in clan channels.",
    ],
  },
  {
    title: "Accounts",
    rules: [
      "Use your own account. Sharing accounts inside the clan is not allowed.",
      "Report fake accounts or impersonation of Captain Basher to the staff immediately.",
    ],
  },
];
