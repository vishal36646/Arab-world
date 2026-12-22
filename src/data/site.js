// ─────────────────────────────────────────────────────────────
// Everything the client might want to change lives here.
// Items marked TODO need to be confirmed with the client.
// ─────────────────────────────────────────────────────────────

export const site = {
  // TODO: confirm spelling ("Biz" vs "Bizz") and the public brand name.
  name: 'Arab World Bizz',
  tagline: 'One Partner. Complete Solutions.',

  // Location reference. Per the brief: Dubai, UAE only. No street address and no free-zone wording.
  location: 'Dubai, UAE',

  // TODO: confirm numbers (taken from the brochure).
  phones: [
    { display: '+971 50 678 1415', digits: '971506781415' },
    { display: '+971 56 923 1415', digits: '971569231415' },
  ],
  whatsappDigits: '971506781415',
  whatsappMessage: 'Hello, I would like to enquire about your services.',

  // TODO: the brochure email is on the older firm's domain. Replace with the new domain's email.
  email: 'sales@arabworldfin.com',

  // Tours & Travel is not confirmed yet. Set to false to hide it everywhere.
  showTravel: true,

  // Sample testimonial layout (clearly labelled as sample). Set to false to hide the whole section.
  showSampleTestimonials: true,

  // Design-options panel for the client meeting (theme + hero visual switcher). Set to false before launch.
  showDesignPanel: true,

  // Forms: set these in a .env file (see README). Until then forms run in demo mode and send nothing.
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT ?? '',
  formAccessKey: import.meta.env.PUBLIC_FORM_ACCESS_KEY ?? '',
};

export const whatsappLink = (message = site.whatsappMessage) =>
  `https://wa.me/${site.whatsappDigits}?text=${encodeURIComponent(message)}`;

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services/' },
  ...(site.showTravel ? [{ label: 'Tours & Travel', href: '/tours-travel/' }] : []),
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];
