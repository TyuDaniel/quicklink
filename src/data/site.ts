/**
 * Everything the Quick Link team is likely to change lives in this one file.
 * Edit here; the whole site updates.
 *
 * Items marked PLACEHOLDER were not in the brief. Replace them before launch.
 */

export const brand = {
  name: 'Quick Link',
  product: 'Personalised NFC keychain',
  tagline: 'Your keychain. Your choice.',
  signoff: 'Tap and go!',
  description:
    'Quick Link is a personalised, 3D-printed smart keychain powered by NFC. You choose what it does, we programme it, and one tap does the rest.',
};

/** Main navigation. Labels come straight from the team's heading list. */
export const nav = [
  { label: 'What it is', href: '/#what' },
  { label: 'What you can do', href: '/#uses' },
  { label: 'How we make it', href: '/#making' },
  { label: 'Tutorial', href: '/#tutorial' },
  { label: 'About us', href: '/#about' },
  { label: 'FAQs', href: '/#faqs' },
];

/** The pitch, verbatim from the team. */
export const pitch = {
  hook: 'Imagine being able to promote your business, share your contact details or access important emergency information with just one tap.',
  intro: 'Introducing Quick Link, our personalised, 3D-printed smart keychain powered by NFC technology.',
  business:
    'For businesses, Quick Link offers a simple way to share digital business cards, websites, social media and customer review pages.',
  personal:
    'For personal use, it can provide access to emergency contact details, help identify lost belongings or even open your favourite playlist.',
  difference:
    'What makes Quick Link different is that every keychain is programmed specifically to the customer’s needs. Our customers choose the function, and we take care of the programming.',
  practical:
    'With no batteries or charging required, Quick Link combines convenience, personalisation and modern technology into one compact product.',
  close: 'Quick Link — Your keychain. Your choice. Tap and go!',
};

export type Use = {
  id: string;
  group: 'personal' | 'business';
  label: string; // as on the poster
  short: string; // one-line benefit
  /** What the customer gives us so we can programme it */
  need: string;
  /** What the phone shows after a tap (used by the tap demo) */
  demo: { app: string; title: string; line: string };
};

/** The seven uses from the poster. */
export const uses: Use[] = [
  {
    id: 'emergency',
    group: 'personal',
    label: 'Emergency info',
    short: 'Emergency contacts and medical details, one tap away for whoever is helping you.',
    need: 'The contact names, numbers and any details you want shown',
    demo: { app: 'Emergency card', title: 'In case of emergency', line: 'Call Mum · Allergies: peanuts' },
  },
  {
    id: 'lost',
    group: 'personal',
    label: 'Lost property ID',
    short: 'Clip it to a bag or keys. Whoever finds them can tap to see how to get them back to you.',
    need: 'The return message and how to reach you',
    demo: { app: 'Found it?', title: 'This belongs to Alex', line: 'Tap to message the owner' },
  },
  {
    id: 'music',
    group: 'personal',
    label: 'Music & sleep mode',
    short: 'Tap to start your favourite playlist, or tap by your bed to switch your phone to sleep mode.',
    need: 'Your playlist link, or the routine you want to trigger',
    demo: { app: 'Now playing', title: 'Favourite playlist', line: 'Starting where you left off' },
  },
  {
    id: 'linktree',
    group: 'business',
    label: 'Linktree',
    short: 'All your links on one page, opened with a single tap.',
    need: 'Your Linktree (or any link-in-bio) address',
    demo: { app: 'Links', title: 'All your links', line: 'Shop · Menu · Socials · Contact' },
  },
  {
    id: 'socials',
    group: 'business',
    label: 'Websites + socials',
    short: 'Send customers straight to your website, Instagram or TikTok. No typing, no searching.',
    need: 'The website or profile link',
    demo: { app: 'Social profile', title: '@yourbusiness', line: 'Follow · See latest posts' },
  },
  {
    id: 'reviews',
    group: 'business',
    label: 'Reviews + bookings',
    short: 'Leave it on the counter. Happy customers tap to leave a review or book their next visit.',
    need: 'Your review page or booking link',
    demo: { app: 'Reviews', title: 'How did we do?', line: 'Tap a star to rate us' },
  },
  {
    id: 'card',
    group: 'business',
    label: 'Digital business cards',
    short: 'Share your name, number and email in a tap. It saves straight to their contacts.',
    need: 'The name, role, phone and email for the card',
    demo: { app: 'New contact', title: 'Save contact?', line: 'Name · Phone · Email' },
  },
];

/** The three steps along the bottom of the poster. */
export const steps = [
  { n: 1, title: 'Choose', text: 'Choose what you want your keychain to do.' },
  { n: 2, title: 'Programme', text: 'We programme it for you.' },
  { n: 3, title: 'Tap & go', text: 'Tap with your compatible smartphone.' },
];

/** Shop settings. */
export const shop = {
  currency: '€',
  /** Price per keychain. */
  price: 6.99,
  /**
   * The keychain design. There is one: the contactless symbol (four waves).
   * Add another entry here and a design picker appears in the shop again.
   */
  designs: [{ id: 'nfc', label: 'Contactless symbol' }],
  /**
   * Print colours. Only the poster's blue-on-white is confirmed.
   * Add more here and a colour picker appears in the shop automatically, e.g.
   * { id: 'pink', label: 'Bubblegum', body: '#ffffff', print: '#ff6fae' }
   */
  colours: [{ id: 'blue', label: 'Classic blue', body: '#ffffff', print: '#3c6fef' }],
  maxQuantity: 10,
  /** Shown under the order button. */
  orderNote: 'We’ll reply to confirm your order and sort out payment and collection.',
};

/** How orders and questions reach the team. */
export const contact = {
  /** Orders and questions are sent to this address. */
  email: 'quicklinkworks@gmail.com',
  /**
   * Where the order form posts. FormSubmit (formsubmit.co) forwards each order
   * to the inbox above, no account needed. The very first order sends an
   * "activate this form" email to that inbox: click it once and every order
   * after that arrives straight away.
   */
  orderEndpoint: 'https://formsubmit.co/ajax/quicklinkworks@gmail.com',
  /** PLACEHOLDER — leave empty ('') to hide the Instagram link. */
  instagram: '',
};

/** About us. */
export const about = {
  story: [
    'We’re a Transition Year enterprise team. Quick Link started with a simple question: why is sharing a link still so awkward? Spelling out usernames, squinting at QR codes, typing a number in wrong.',
    'So we built something you already carry. Every Quick Link is designed, 3D-printed and programmed by us, one keychain at a time, for the person who ordered it.',
  ],
  /**
   * PLACEHOLDER — add the team. Cards appear on the site once this has entries, e.g.
   * { name: 'Daria', role: 'Design & programming' }
   */
  team: [] as { name: string; role: string }[],
  /** PLACEHOLDER — school name, shown in About and the footer when filled in. */
  school: '',
};

/** How we make it: the four stages of one keychain. */
export const making = [
  {
    title: 'Design',
    text: 'We model the keychain on screen: a round tag with a raised rim, a loop for the chain, and space inside for the chip.',
  },
  {
    title: '3D print',
    text: 'The printer builds it up in thin layers of plastic, white first, then the blue design on top.',
  },
  {
    title: 'Add the chip',
    text: 'A paper-thin NFC chip goes inside. It has no battery. Your phone powers it for the split second it takes to tap.',
  },
  {
    title: 'Programme & test',
    text: 'We write your link or details to the chip, then tap it ourselves to check it does exactly what you asked for.',
  },
];

/** Tutorial: reprogramme your keychain yourself. */
export const tutorial = {
  intro:
    'Your Quick Link arrives programmed and ready. Want it to do something new later? You can rewrite it yourself in about a minute with a free app.',
  app: 'NFC Tools',
  appNote: 'NFC Tools is a free app for iPhone and Android.',
  steps: [
    { title: 'Get the app', text: 'Download NFC Tools from the App Store or Google Play and open it.' },
    { title: 'Tap “Write”', text: 'Choose Write, then “Add a record”.' },
    {
      title: 'Pick what it does',
      text: 'Choose URL / URI for a website or social link, Contact for a business card, or Text for a short message.',
    },
    { title: 'Type it in', text: 'Enter your link or details and press OK. Check the spelling. The keychain opens exactly what you type.' },
    {
      title: 'Write to the keychain',
      text: 'Press “Write”, then hold your Quick Link against the back of your phone, near the top, until you see the tick.',
    },
    { title: 'Test it', text: 'Close the app and tap the keychain to your phone. Your new link should pop up.' },
  ],
  tips: [
    'On iPhone, hold the keychain near the top edge. On most Android phones the sweet spot is the middle of the back.',
    'Thick or metal phone cases can block the tap. Try without the case if nothing happens.',
    'For music or sleep mode on iPhone, set up an automation once in the Shortcuts app, and your keychain starts it with a tap.',
  ],
};

export const faqs = [
  {
    q: 'What is NFC?',
    a: 'NFC stands for Near Field Communication. It’s the same technology behind contactless cards and phone payments. A tiny chip in the keychain passes a link or some details to a phone held right beside it.',
  },
  {
    q: 'Does it need batteries or charging?',
    a: 'No. There’s no battery inside. The phone powers the chip for the moment of the tap, so there’s nothing to charge and nothing to run out.',
  },
  {
    q: 'Which phones does it work with?',
    a: 'Most modern smartphones. iPhone XS and newer read NFC automatically, and so do most Android phones with NFC switched on. Older phones may need an NFC reader app. Device compatibility and setup may vary.',
  },
  {
    q: 'Do people need an app to tap my keychain?',
    a: 'No app needed for links, contact cards and most everyday uses. They hold their phone to the keychain and a notification pops up. Music and sleep-mode routines are set up once on your own phone.',
  },
  {
    q: 'Can I change what my keychain does later?',
    a: 'Yes. You can rewrite it yourself with a free app (see the tutorial above), or ask us and we’ll help.',
  },
  {
    q: 'How close does the phone need to be?',
    a: 'Very close, about a centimetre or two. That’s on purpose: nobody can read your keychain from across the room.',
  },
  {
    q: 'Is my information safe?',
    a: 'Anyone who taps the keychain can see what’s on it, so only put on details you’re happy to share, like you would on a luggage tag or a business card.',
  },
  {
    q: 'How do I order?',
    a: 'Pick what you want your keychain to do in the shop section, add your link or details, and press Send order. It comes straight to us, and we’ll email you to confirm it and arrange payment and collection.',
  },
];
