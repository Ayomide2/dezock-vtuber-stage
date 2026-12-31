import type { DjClipId } from './spiderversePack';
import type { Mood } from './types';

export type ScriptCategoryId = 'launch' | 'votes' | 'welcome' | 'genres' | 'venues' | 'cover' | 'nye';

export interface HostScriptCategory {
  id: ScriptCategoryId;
  label: string;
}

export interface HostScriptLine {
  id: string;
  category: ScriptCategoryId;
  label: string;
  text: string;
  mood: Mood;
  clip?: DjClipId;
}

export const SCRIPT_CATEGORIES: HostScriptCategory[] = [
  { id: 'launch', label: 'Launch Intro' },
  { id: 'votes', label: '5× Votes' },
  { id: 'welcome', label: 'Hype & Welcome' },
  { id: 'genres', label: 'Genre Shifts' },
  { id: 'venues', label: 'Venues' },
  { id: 'cover', label: 'Crate Cover' },
  { id: 'nye', label: 'NYE Midnight' },
];

/**
 * TTS-ready Launch Party Opening Script (5 sequential cues) + 26 reusable stream lines
 * for Team Blue Kitsune (Jen · Fish Audio voice). Zero stage brackets in spoken text.
 */
export const HOST_SCRIPT_LINES: HostScriptLine[] = [
  // Launch Party Opening Script (5 sequential cues)
  {
    id: 'launch-1',
    category: 'launch',
    label: '1 · Terminal Welcome',
    text: "Welcome to Terminal 2027, everybody! You are locked in with Kitsune on re_kitsune for the official 1M1 Stories New Year's Eve Launch Party.",
    mood: 'warm',
    clip: 'IDLE_GROOVE',
  },
  {
    id: 'launch-2',
    category: 'launch',
    label: '2 · What Is 1M1 Stories',
    text: 'If you are new here, 1M1 Stories is where audiences stop just watching and start steering the show. Anime, campaigns, live sets — your vote decides what happens next.',
    mood: 'hype',
    clip: 'TALK_CYCLE',
  },
  {
    id: 'launch-3',
    category: 'launch',
    label: '3 · How 5× Voting Works',
    text: 'Here is the game tonight. Every five minutes, you pick the next drop. Twitch chat counts one point, but voting on 1m1stories.com/c/dezock hits with five-x voting power.',
    mood: 'hype',
    clip: 'REACT_POINT_QR',
  },
  {
    id: 'launch-4',
    category: 'launch',
    label: '4 · Open-Format Roadmap',
    text: 'We are running full open-format all the way to midnight. Starting with Hip-Hop and R&B bounce, climbing through Afrobeats and House, and peaking into pure EDM for 2027.',
    mood: 'warm',
    clip: 'CUE_MIX',
  },
  {
    id: 'launch-5',
    category: 'launch',
    label: '5 · Opener Track Drop',
    text: 'Poll one is live right now on 1m1stories.com/c/dezock. Grab a drink, lock in your five-x vote, and let us kick off the 1M1 Stories era together!',
    mood: 'hype',
    clip: 'DROP_HYPE',
  },

  // 5× Votes & Polls (5 lines)
  {
    id: 'votes-1',
    category: 'votes',
    label: 'New Poll Open',
    text: 'New five-minute track battle is live! Drop A or B in Twitch chat, or hit 1m1stories.com/c/dezock for five-x voting power.',
    mood: 'hype',
    clip: 'REACT_POINT_BATTLE',
  },
  {
    id: 'votes-2',
    category: 'votes',
    label: '60-Second Warning',
    text: 'Sixty seconds left on the clock! If you want your track on the turntable next, lock in that five-x vote at 1m1stories.com/c/dezock right now.',
    mood: 'hype',
    clip: 'REACT_POINT_QR',
  },
  {
    id: 'votes-3',
    category: 'votes',
    label: 'Close Race Push',
    text: 'Hold on, this vote is neck and neck! One five-x power vote on 1m1stories.com/c/dezock can flip the whole room right now.',
    mood: 'hype',
  },
  {
    id: 'votes-4',
    category: 'votes',
    label: 'Winner Locked',
    text: 'Votes are locked and the crowd has spoken! Swapping the vinyl right now — let us see what you picked.',
    mood: 'celebrate',
    clip: 'VINYL_SWAP',
  },
  {
    id: 'votes-5',
    category: 'votes',
    label: 'Auto-Pilot Groove',
    text: 'Chat is vibing heavy right now, so I am letting the curated launch set roll straight into the next record. Jump into the poll anytime!',
    mood: 'chill',
  },

  // Hype & Welcome (5 lines)
  {
    id: 'welcome-1',
    category: 'welcome',
    label: 'New Viewers Welcome',
    text: 'Welcome in to everyone just pulling up to Terminal 2027! You are live at the 1M1 Stories Launch Party on re_kitsune.',
    mood: 'warm',
  },
  {
    id: 'welcome-2',
    category: 'welcome',
    label: 'City Roll Call',
    text: 'Where are you ringing in 2027 from tonight? Drop your city in Twitch chat so we can light up the departures board for you.',
    mood: 'warm',
  },
  {
    id: 'welcome-3',
    category: 'welcome',
    label: 'Follow / Sub Shoutout',
    text: 'Massive love for the support! Thank you for joining the crew — you are officially part of the 1M1 Stories launch night.',
    mood: 'celebrate',
  },
  {
    id: 'welcome-4',
    category: 'welcome',
    label: 'Custom Shoutout [NAME]',
    text: 'Big shoutout to [NAME] in the building tonight! Appreciate you rocking with us on the way to 2027.',
    mood: 'hype',
  },
  {
    id: 'welcome-5',
    category: 'welcome',
    label: '1M1 Website Plug',
    text: 'Want to explore interactive anime, branching stories, and five-x live voting? Head to 1m1stories.com/c/dezock and join in free.',
    mood: 'warm',
  },

  // Genre Shifts (5 lines)
  {
    id: 'genres-1',
    category: 'genres',
    label: 'Hip-Hop Bounce',
    text: 'Keeping the bass heavy and the pocket tight — pure Hip-Hop bounce right here on the launch floor.',
    mood: 'hype',
  },
  {
    id: 'genres-2',
    category: 'genres',
    label: 'R&B Pocket',
    text: 'Slowing the pulse just a touch for the R&B groove. Catch your breath, grab a sip, and ride this wave.',
    mood: 'chill',
  },
  {
    id: 'genres-3',
    category: 'genres',
    label: 'Afrobeats & Amapiano',
    text: 'Turning up the percussion now — Afrobeats and Amapiano log drums taking over Terminal 2027!',
    mood: 'warm',
  },
  {
    id: 'genres-4',
    category: 'genres',
    label: 'House 4×4 Lock',
    text: 'Four on the floor, tempo climbing! House groove is locked in and the energy is only going up from here.',
    mood: 'hype',
  },
  {
    id: 'genres-5',
    category: 'genres',
    label: 'EDM Peak Build',
    text: 'Hands up in chat! We are crossing into festival EDM peak hours — get ready for this drop!',
    mood: 'celebrate',
    clip: 'DROP_HYPE',
  },

  // Scene Shatter & Venues (3 lines)
  {
    id: 'venues-1',
    category: 'venues',
    label: 'Venue Vote Call',
    text: 'Should we shatter the room and switch venues? Tell me in chat — Snowy Transit Terminal, Concert Stage, or Midnight Rooftop!',
    mood: 'hype',
  },
  {
    id: 'venues-2',
    category: 'venues',
    label: 'Shatter Transition',
    text: 'Brace yourself — shattering the room right now! See you on the other side!',
    mood: 'celebrate',
    clip: 'SHATTER_REACT',
  },
  {
    id: 'venues-3',
    category: 'venues',
    label: 'New Venue Landing',
    text: 'Welcome to the new stage! Fresh lights, fresh booth, same five-x voting power at 1m1stories.com/c/dezock.',
    mood: 'warm',
  },

  // Crate Digging / Brief Pause Covers (3 lines)
  {
    id: 'cover-1',
    category: 'cover',
    label: 'Crate Digging',
    text: 'Give me ten seconds while I dig deep in the vinyl crates for this next blend. Lock in your next vote on 1m1stories.com/c/dezock while I cue it up!',
    mood: 'chill',
  },
  {
    id: 'cover-2',
    category: 'cover',
    label: 'Hydration & Check-In',
    text: 'Quick hydration check for the whole chat! Stretch, grab water, and tell me what track you need to hear before midnight.',
    mood: 'warm',
  },
  {
    id: 'cover-3',
    category: 'cover',
    label: 'Deck Calibration',
    text: 'Warming up the next platter on Deck B right now. Keep the chat moving — big transition coming in hot.',
    mood: 'chill',
  },

  // NYE 2027 Checkpoints & Midnight Speech (5 lines)
  {
    id: 'nye-1',
    category: 'nye',
    label: 'Global Midnight Toast',
    text: 'Another city on our departures board just crossed into 2027! Happy New Year to everyone celebrating over there right now!',
    mood: 'celebrate',
  },
  {
    id: 'nye-2',
    category: 'nye',
    label: '10-Minute Warning',
    text: 'Ten minutes left in 2026! Thank you to every creator, voter, and viewer who showed up for the 1M1 Stories launch tonight.',
    mood: 'hype',
  },
  {
    id: 'nye-3',
    category: 'nye',
    label: '1-Minute Launch Speech',
    text: 'Sixty seconds until 2027. Tonight was day one of 1M1 Stories — a home where communities build worlds together. Ready to make history?',
    mood: 'warm',
  },
  {
    id: 'nye-4',
    category: 'nye',
    label: 'Live 10-Sec Countdown',
    text: 'Ten! Nine! Eight! Seven! Six! Five! Four! Three! Two! One! Happy New Year 2027! Welcome to 1M1 Stories!',
    mood: 'celebrate',
    clip: 'NYE_CELEBRATE',
  },
  {
    id: 'nye-5',
    category: 'nye',
    label: 'Post-Midnight Encore',
    text: 'We made it to 2027! Raise your glasses, drop those emotes in chat, and let us ride this midnight drop all night long!',
    mood: 'celebrate',
    clip: 'NYE_CELEBRATE',
  },
];
