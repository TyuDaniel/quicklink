/**
 * "Music & sleep mode" guide: setting up a Quick Link as an NFC trigger in
 * Apple's Shortcuts app. Shown in the dialog behind the third Handy tip
 * (src/components/sections/Tutorial.astro).
 *
 * Sources checked (December 2026):
 *  - Apple, Shortcuts User Guide, "Create a new personal automation" (iOS 18 and iOS 26 editions):
 *    Automation tab, add button, choose a trigger, Next, Add Action, Done.
 *    https://support.apple.com/guide/shortcuts/create-a-new-personal-automation-apdfbdbd7123/8.0/ios/18.0
 *    https://support.apple.com/guide/shortcuts/create-a-new-personal-automation-apdfbdbd7123/9.0/ios/26
 *  - Apple, Shortcuts User Guide, "Add automations" (iOS 27 edition): automations are now part of a
 *    shortcut (Edit, then Automation, choose a trigger; Info, Privacy, Allow Running When Locked).
 *    NFC is in Apple's list of triggers that can run without asking.
 *    https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/ios
 *  - MacMost, "Using NFC Tags and Tap Automations To Trigger Shortcuts" (Dec 2025): + button, NFC, Scan,
 *    name the tag, Run Immediately / Run After Confirmation, notify option, Next.
 *    https://macmost.com/using-nfc-tags-and-tap-automations-to-trigger-shortcuts.html
 *  - MakeUseOf, AirTag/NFC automation guide: "Ready to Scan" card, "Name This Tag" alert with OK,
 *    Add Action; "sometimes NFC automations don't run unless the iPhone is unlocked".
 *    https://www.makeuseof.com/how-to-use-apple-airtags-as-nfc-triggers-shortcuts-automation-iphone/
 *  - Apple Community thread 255189808: Play Music action, tap "Music", find the playlist in the
 *    Library, tap + to add it, Done.  https://discussions.apple.com/thread/255189808
 *  - Homey blog (bedtime automation): Set Focus, choose Sleep, "Turn Sleep On until Turned Off".
 *    https://homey.app/en-us/blog/start-iphone-automations-from-flows/
 *  - MacStories iOS 27 review (Shortcuts chapter) and iOSHacker "Use NFC tags on iPhone running iOS 27":
 *    the iOS 27 flow in `newer` below.
 *    https://www.macstories.net/stories/ios-and-ipados-27-review/13/
 *    https://ioshacker.com/how-to/use-nfc-tags-on-iphone-running-ios-27
 *  - 9to5Mac / How-To Geek: tags are read in the background on iPhone XS and newer, with the screen on.
 *
 * Not confirmed, so not claimed: a simple Spotify route, an Android route, and the exact wording of
 * the first-automation button (sources say "New Automation" or "Create Personal Automation").
 * The illustrated screens follow iOS 17, 18 and 26. iOS 27 moved automations inside shortcuts,
 * so those steps are given in words only.
 */

/** Which drawn screen a step shows. One screen per step, in this order. */
export type ScreenId = 'automation' | 'triggers' | 'scan' | 'name' | 'run' | 'start' | 'search' | 'action' | 'saved' | 'test';

export type GuideStep = {
  title: string;
  text: string;
  screen: ScreenId;
};

export type Routine = {
  id: 'music' | 'sleep';
  /** Toggle label */
  label: string;
  /** What to type in the action search, and the action's name in the results */
  action: string;
  /** The finished action as it reads in the editor: plain words and tappable "tokens" */
  sentence: { word: string; token?: boolean; press?: boolean }[];
  /** What the pale token says before it is changed */
  placeholder: string;
  /** What the phone shows after a successful tap */
  result: { title: string; line: string };
  steps: GuideStep[];
};

/** The name typed into "Name This Tag" (and shown on later screens). */
export const tagName = 'Quick Link';

/** Triggers around NFC in the list, so the screen can be matched to a real phone. */
export const triggerRows = ['Wi-Fi', 'Bluetooth', 'NFC', 'App', 'Airplane Mode', 'Low Power Mode'];

/** Steps 1 to 6 are the same for both routines. */
const setup: GuideStep[] = [
  {
    screen: 'automation',
    title: 'Open Automation',
    text: 'Open the Shortcuts app and tap Automation at the bottom, then + in the top corner. First one? Tap the “New Automation” button in the middle instead (older versions say “Create Personal Automation”).',
  },
  {
    screen: 'triggers',
    title: 'Choose NFC',
    text: 'You’ll get a list of things that can start an automation. Scroll down and tap NFC.',
  },
  {
    screen: 'scan',
    title: 'Scan your keychain',
    text: 'Tap Scan. When “Ready to Scan” pops up, hold your Quick Link against the top of the back of your iPhone.',
  },
  {
    screen: 'name',
    title: 'Name it',
    text: 'Your iPhone asks you to name the tag. Type something you’ll recognise, like “Quick Link”, and tap OK.',
  },
  {
    screen: 'run',
    title: 'Pick “Run Immediately”',
    text: 'Choose Run Immediately so it works the moment you tap, without asking first. Leave “Notify When Run” off if you don’t want a pop-up each time. Then tap Next.',
  },
  {
    screen: 'start',
    title: 'Start a blank one',
    text: 'Tap “New Blank Automation”. This is where you tell it what to do.',
  },
];

export const routines: Routine[] = [
  {
    id: 'music',
    label: 'Play music',
    action: 'Play Music',
    sentence: [{ word: 'Play' }, { word: 'My playlist', token: true, press: true }],
    placeholder: 'Music',
    result: { title: 'My playlist', line: 'Playing now' },
    steps: [
      ...setup,
      {
        screen: 'search',
        title: 'Find “Play Music”',
        text: 'Tap Add Action (or the search bar), type “Play Music” and tap it in the results.',
      },
      {
        screen: 'action',
        title: 'Pick your playlist',
        text: 'Tap the pale word “Music”. Find your playlist in your Library, tap + to add it, then tap Done. This uses Apple’s Music app.',
      },
      {
        screen: 'saved',
        title: 'Check it saved',
        text: 'You’re back on the Automation screen and your new one is in the list. Tap it any time to change the playlist or switch it off.',
      },
      {
        screen: 'test',
        title: 'Test it',
        text: 'Unlock your iPhone and hold the top of it against your Quick Link. Your playlist should start. A locked phone with the screen off won’t read the tag.',
      },
    ],
  },
  {
    id: 'sleep',
    label: 'Sleep mode',
    action: 'Set Focus',
    sentence: [
      { word: 'Turn' },
      { word: 'Sleep', token: true, press: true },
      { word: 'On', token: true },
      { word: 'until' },
      { word: 'Turned Off', token: true },
    ],
    placeholder: 'Do Not Disturb',
    result: { title: 'Sleep', line: 'On' },
    steps: [
      ...setup,
      {
        screen: 'search',
        title: 'Find “Set Focus”',
        text: 'Tap Add Action (or the search bar), type “Set Focus” and tap it in the results.',
      },
      {
        screen: 'action',
        title: 'Set it to Sleep',
        text: 'Tap the blue words until it reads “Turn Sleep On until Turned Off”, then tap Done. No Sleep in the list? Set up the Sleep Focus on your iPhone first.',
      },
      {
        screen: 'saved',
        title: 'Check it saved',
        text: 'You’re back on the Automation screen and your new one is in the list. Tap it to add more, like “Set Low Power Mode” or “Set Brightness”.',
      },
      {
        screen: 'test',
        title: 'Test it',
        text: 'Unlock your iPhone and hold the top of it against your Quick Link. Sleep should switch on. A locked phone with the screen off won’t read the tag.',
      },
    ],
  },
];

/** Short facts shown under the steps. */
export const guideNotes = {
  versions: 'The screens shown are iOS 17, 18 and 26. You need an iPhone XS or newer. This guide is for iPhone.',
  newerTitle: 'On iOS 27? The steps moved',
  newerIntro: 'In iOS 27 an automation lives inside a shortcut, so the screens look different. The idea is the same:',
  newer: [
    'Open Shortcuts and make a new shortcut (or open one you have).',
    'Tap Edit, then Automation, and choose NFC.',
    'Tap “NFC tag” beside “When” and scan your Quick Link.',
    'Add the action: “Play Music” or “Set Focus”, set up the same way as above.',
    'Check the automation is switched on. To let it run without asking, tap Edit, the info button, Privacy, then turn on “Allow Running When Locked”.',
  ],
};
