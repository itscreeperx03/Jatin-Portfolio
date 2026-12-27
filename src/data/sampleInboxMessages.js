/**
 * Sample contact messages mirroring the Cloudflare D1 `contact_messages` schema
 * (`id`, `name`, `email`, `subject`, `message`, `submitted_at`) plus UI prototype state.
 */
export const SAMPLE_INBOX_MESSAGES = [
  {
    id: 12,
    name: "Ananya Bordoloi",
    email: "ananya.bordoloi@example.com",
    subject: "Project Collaboration — Agro-Climatic Map Layers",
    message:
      "Hi Jatin,\n\nI explored Assam Farm Analyzer on your portfolio and really liked how district-level Sentinel-2 NDVI and flood risk advisories are structured.\n\nWe are working on a student research visualization for upper Assam districts and would love to discuss how you handled zone filtering and multilingual advisories.",
    submitted_at: "2026-12-27T10:42:18.000Z",
    read: false,
    starred: true,
    tag: "Collaboration",
  },
  {
    id: 11,
    name: "Rohan Kalita",
    email: "rohan.kalita@techexample.in",
    subject: "Job Opportunity — Frontend & Workers Developer",
    message:
      "Hello Jatin,\n\nWe saw your portfolio and your React + Cloudflare Workers + D1 setup. Your UI polish and Space Bubble Shooter implementation stood out.\n\nAre you open to discussing a remote part-time internship starting next semester?",
    submitted_at: "2026-12-27T08:15:04.000Z",
    read: false,
    starred: false,
    tag: "Opportunity",
  },
  {
    id: 10,
    name: "Priya Sharma",
    email: "priya.fyugp@example.edu",
    subject: "Question about Akhor FYUGP Mock Tests",
    message:
      "Hi Jatin,\n\nOur batch has been using Akhor for Semester 5 revision. The KaTeX equation rendering works cleanly on mobile!\n\nIs there a way for department coordinators to contribute verified question sets for upcoming semesters?",
    submitted_at: "2026-12-26T16:30:45.000Z",
    read: false,
    starred: true,
    tag: "Akhor",
  },
  {
    id: 9,
    name: "Dr. B. Sarma",
    email: "faculty.review@pduam.example.ac.in",
    subject: "College Voting System Logic Documentation",
    message:
      "Dear Jatin,\n\nCould you share the state-transition diagram and test scenarios you designed for the college digital voting workflow?\n\nWe want to archive the logic specification ahead of the next academic session.",
    submitted_at: "2026-12-25T11:12:30.000Z",
    read: true,
    starred: false,
    tag: "College",
  },
  {
    id: 8,
    name: "Kabir Rabha",
    email: "kabir.rls@example.org",
    subject: "Rabha Literary Society — New Issue Upload",
    message:
      "Hey Jatin,\n\nWe have two updated literary pieces and an event notice ready for rls.pduamamjonga.ac.in.\n\nLet me know when you have a few minutes this week to push the update.",
    submitted_at: "2026-12-23T14:05:19.000Z",
    read: true,
    starred: false,
    tag: "RLS Live",
  },
  {
    id: 7,
    name: "Meera Nair",
    email: "meera.design@example.com",
    subject: "Just Say Hi",
    message:
      "Hi Jatin! The holographic planet above your portrait palm and the About space-journey checkpoints look super cohesive. Great work keeping animations smooth even on lightweight laptops.",
    submitted_at: "2026-12-20T19:48:00.000Z",
    read: true,
    starred: false,
    tag: "Feedback",
  },
];
