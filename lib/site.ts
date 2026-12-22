// Facts below are taken from the official website (cfapak.org); contact details match the
// official member portal (members.cfapak.org). Do not add unverified content.
export const OFFICIAL_SITE = "https://www.cfapak.org";

// Canonical address of this portal (sitemap, share links, structured data). Set NEXT_PUBLIC_SITE_URL for a custom domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://members.cfapak.org").replace(/\/+$/, "");

// Signed Android app offered to visitors (android/sign.ps1 copies each new build here).
export const APK_URL = "/download/CFA-Pakistan.apk";

export const officialPages = {
  about: `${OFFICIAL_SITE}/about-food-and-agriculture`,
  objectives: `${OFFICIAL_SITE}/our-objectives`,
  scope: `${OFFICIAL_SITE}/scope-of-work`,
  leadership: `${OFFICIAL_SITE}/our-leadership`,
  executiveCouncil: `${OFFICIAL_SITE}/central-executive-council`,
  partners: `${OFFICIAL_SITE}/our-partners`,
  projects: `${OFFICIAL_SITE}/projects`,
  chambers: `${OFFICIAL_SITE}/our-chambers`,
  contact: `${OFFICIAL_SITE}/contact-us`,
};

export const contact = {
  emails: [
    "chamberoffoodandagriculturepk@gmail.com",
    "chamberoffoodandagriculture1@gmail.com",
  ],
  phone: { display: "042 35491348", href: "tel:+924235491348" },
  mobile: { display: "+92 342 2500004", href: "tel:+923422500004" },
  address: "560, Jasmine Block, Bahria Town, Lahore",
  facebook: "https://www.facebook.com/pakistankisanboard/",
};

export const FOUNDED = "2023";
export const TAGLINE = "Empowering Farmers, Feeding the Future.";

export const about = {
  summary:
    "The Chamber of Food and Agriculture (CFA) is a non-profit, independent organization based in Pakistan, working with farmers, food producers, agricultural professionals, and policy-makers across the globe.",
  belief:
    "At the heart of CFA is a deep belief that agriculture is not just a sector, it is the foundation of life, community, and sustainability.",
  founding:
    "Founded by agricultural experts, rural development practitioners, and food system advocates, the Chamber of Food and Agriculture was established to be a platform “by the farmers, for the farmers”.",
  purpose:
    "We exist to ensure that farmers, from the smallest landholders to the largest producers, are heard, supported, and equipped to face today’s challenges and tomorrow’s opportunities.",
  mission:
    "To act as a national resource center, think tank, and global platform for facilitating partnerships, driving policy advocacy, and fostering entrepreneurship in the food and agriculture sectors.",
  platform:
    "Chamber of Food and Agriculture is a platform that unites farmers, agribusinesses, industry experts, and stakeholders to promote sustainable agriculture, food security, and market development.",
  vision:
    "Our vision is to build a modern, sustainable, and prosperous agriculture sector in Pakistan. We aim to empower farmers, encourage innovation, and strengthen the entire food and agriculture value chain.",
};

export const leadership = [
  {
    name: "Shaukat Ali Chadhar",
    title: "President",
    photo: "/images/leadership-shaukat-ali-chadhar-portrait-v2.webp",
    objectPosition: "50% 20%",
  },
  {
    name: "Syed Waqar Hussain Rizvi Kazmi",
    title: "Secretary General",
    photo: "/images/leadership-syed-waqar-hussain-rizvi-kazmi.webp",
    objectPosition: "50% 30%",
  },
];

// "long" is shown in the phone menu, where there is room; the top bar uses the short label.
export const navLinks: { href: string; label: string; long?: string }[] = [
  { href: "/",           label: "Home" },
  { href: "/members",    label: "Members Directory" },
  { href: "/verify",     label: "Verify Member" },
  { href: "/join",       label: "Join", long: "Become a Member" },
  { href: "/about",      label: "About CFA" },
  { href: "/leadership", label: "Leadership" },
  { href: "/contact",    label: "Contact" },
];
