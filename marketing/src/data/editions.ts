export const EDITIONS = {
  studio: {
    name: "Wisa",
    eyebrow: "Wisa · Desktop edition",
    primaryAction: "Download Wisa",
    route: "/studio",
    recommendation: "Use Wisa for paid work.",
  },
  cloud: {
    name: "Wisa Cloud",
    navLabel: "Cloud (alpha)",
    eyebrow: "Wisa Cloud · Alpha preview",
    primaryAction: "Try Cloud (alpha)",
    route: "/cloud",
    appUrl: "https://app.nodetool.ai",
    recommendation: "For trying Wisa while it is in alpha.",
  },
} as const;
