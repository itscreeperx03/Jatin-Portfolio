/**
 * Profile & Contact Configuration
 * Centralized contact addresses and social profile URLs.
 */
export const profile = {
  email: "itscreeperx03@gmail.com",
  collegeEmail: "jatinrabha@csc.pduamamjonga.ac.in",
  github: "https://github.com/itscreeperx03",
  linkedin: "https://www.linkedin.com/in/jatin-rabha-63b4b63a1",
  discord: "https://discord.com/users/1579127115524210690",
  instagram: "https://www.instagram.com/jatin_rabha_31/",
};

export const EMAIL_CHANNELS = [
  {
    id: "personal-email",
    label: "Personal email",
    badge: "Direct",
    address: profile.email,
    note: "Best for freelance inquiries, collaborations, and quick messages.",
  },
  {
    id: "college-email",
    label: "College email",
    badge: "Academic",
    address: profile.collegeEmail,
    note: "For academic, campus, and department-related communication.",
  },
];

export const SOCIAL_CHANNELS = [
  {
    id: "linkedin",
    name: "LinkedIn",
    handle: "jatin-rabha",
    description: "Experience, education, and professional updates.",
    href: profile.linkedin,
    accentGlow: "rgba(180, 150, 255, 0.24)",
  },
  {
    id: "github",
    name: "GitHub",
    handle: "@itscreeperx03",
    description: "Open-source code, commits, and project repositories.",
    href: profile.github,
    accentGlow: "rgba(199, 173, 255, 0.24)",
  },
  {
    id: "discord",
    name: "Discord",
    handle: "User Profile",
    description: "Real-time developer chat and community collaboration.",
    href: profile.discord,
    accentGlow: "rgba(167, 135, 255, 0.26)",
  },
  {
    id: "instagram",
    name: "Instagram",
    handle: "@jatin_rabha_31",
    description: "Creative snapshots and behind-the-scenes updates.",
    href: profile.instagram,
    accentGlow: "rgba(208, 186, 255, 0.24)",
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getValidHttpsUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function getContactLinks(profileData = profile) {
  const contacts = [];

  if (profileData.email && EMAIL_PATTERN.test(profileData.email)) {
    contacts.push({
      label: "Email me",
      href: `mailto:${profileData.email}`,
      isExternal: false,
    });
  }

  for (const [label, value] of [
    ["GitHub", profileData.github],
    ["LinkedIn", profileData.linkedin],
  ]) {
    const safeUrl = getValidHttpsUrl(value);
    if (safeUrl) {
      contacts.push({
        label,
        href: safeUrl,
        isExternal: true,
      });
    }
  }

  return contacts;
}
