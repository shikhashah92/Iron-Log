// What's new: every release, newest first. Add an entry with each user-facing change (the Home card shows the top one).
import type Ionicons from '@expo/vector-icons/Ionicons';
import { Capacitor } from '@capacitor/core';

export type ChangeKind = 'new' | 'better' | 'fixed';
export interface Change { kind: ChangeKind; icon: keyof typeof Ionicons.glyphMap; title: string; text: string }
/** `android`: only about the Android app, so only shown there. */
export interface Release { date: string; title: string; changes: Change[]; android?: true }

const ALL: Release[] = [
  { date: '2026-12-31', title: 'Made for your Android phone', android: true, changes: [
    { kind: 'new', icon: 'phone-portrait-outline', title: 'Log sets from the lock screen', text: 'Your next set waits there during a workout. Tap Done to log it as shown and start your rest, or +30s for a longer one. Turn it off in Settings.' },
    { kind: 'new', icon: 'notifications-outline', title: 'Reminders that know what you’ve done', text: 'Pick your training days in Settings: no reminder if you’ve already trained. When a weigh-in is due, type it right in the notification. Never more than one a day.' },
    { kind: 'new', icon: 'help-circle-outline', title: 'Still training?', text: 'Left a workout open? Uplift asks after an hour, so it doesn’t run all night.' },
    { kind: 'new', icon: 'shield-checkmark-outline', title: 'A safety copy, if you want one', text: 'Android can keep a copy of your log in your own Google account, encrypted with your screen lock, so a new phone brings it back. Off until you say yes. Photos aren’t in it.' },
    { kind: 'new', icon: 'flash-outline', title: 'Hold the app icon', text: 'Start your next workout or log your weight straight from your Home screen.' },
    { kind: 'new', icon: 'globe-outline', title: 'Bring your log from the web app', text: 'Settings has the steps. Online backup brings everything except photos; a backup file brings those too.' },
  ] },
  { date: '2026-12-30', title: 'A simpler workout screen', changes: [
    { kind: 'better', icon: 'list-outline', title: 'Your whole workout, open', text: 'Exercises still to come are open again. Finished ones still fold away.' },
    { kind: 'better', icon: 'checkmark-done-outline', title: 'Tick sets in the list', text: 'The Log set panel at the bottom is gone. The rest timer still shows there, and Finish is at the end of your workout.' },
  ] },
  { date: '2026-12-27', title: 'A whole new Uplift', changes: [
    { kind: 'new', icon: 'barbell-outline', title: 'Log a set with one thumb', text: 'Your next set waits at the bottom of the screen: − and + to adjust it, one big button to log it. Then it turns into a rest timer you can read from the bench.' },
    { kind: 'new', icon: 'home-outline', title: 'Home, rebuilt around today', text: 'Your next workout is the headline, one tap to start. Mid-workout, it’s your clock. Below it, your week and how it compares with the same days last week.' },
    { kind: 'new', icon: 'ribbon-outline', title: 'A proper finish', text: 'Your numbers, new personal bests and your week, all on one screen.' },
    { kind: 'new', icon: 'add-circle-outline', title: '23 more exercises', text: 'Pull-ups, chin-ups, dips, hack squat, sumo and trap bar deadlifts, Arnold press, kettlebell swings and more, each with a drawing and how to do it.' },
    { kind: 'better', icon: 'search-outline', title: 'Search the way you say it', text: 'Type RDL, OHP, DB bench or “pull up” and the right exercise comes up.' },
    { kind: 'better', icon: 'play-outline', title: 'Start any template in one tap', text: 'Tap play on Train. Plans fold away, and the one you’re following comes first.' },
    { kind: 'better', icon: 'stats-chart-outline', title: 'History as a scoreboard', text: 'Your week and month against the last one, bars against your goal, and a small chart for every lift.' },
    { kind: 'better', icon: 'scale-outline', title: 'Your weight, front and centre', text: 'Me opens on your weight trend and how far you are from your target, with a bigger chart.' },
    { kind: 'better', icon: 'body-outline', title: 'Your best on every exercise', text: 'Open an exercise to see how it’s done next to the best you’ve lifted.' },
    { kind: 'new', icon: 'trophy-outline', title: 'A wall of trophies', text: 'See every trophy at once and how close you are to the next. Tap one for its story. Challenges fill up a block at a time.' },
    { kind: 'better', icon: 'share-social-outline', title: 'A month worth sharing', text: 'Wrapped and the pictures you share have bigger numbers, with your bests up front.' },
    { kind: 'better', icon: 'arrow-up-circle-outline', title: 'Menus open at the bottom', text: 'Menus and confirmations slide up to where your thumb already is. Tap outside a menu to close it.' },
    { kind: 'better', icon: 'contract-outline', title: 'Top cards: calm or bold', text: 'You told us the cards at the top were too big and loud, so they’re smaller and lighter now. Liked them big? Pick Bold in Settings, under Top cards.' },
    { kind: 'better', icon: 'barbell-outline', title: 'Half-kilo steps', text: 'While you log a set, − and + now move the weight by 0.5 kg, so you can land on any plate or dumbbell. For a big jump, type it in the row above.' },
    { kind: 'better', icon: 'disc-outline', title: 'Simpler plates', text: 'The plate calculator now uses 20, 10, 5, 2.5 and 1.25 kg plates, so it no longer asks for 25s or 15s.' },
    { kind: 'fixed', icon: 'calendar-outline', title: 'One meaning of “this week”', text: 'The weekly goal and the numbers on Home now both count from Monday, so they always agree.' },
  ] },
  { date: '2026-12-26', title: 'A bolder Uplift, step one', changes: [
    { kind: 'better', icon: 'color-palette-outline', title: 'Mint means go', text: 'Mint now marks the next thing to do and your gains. The tab or filter you’ve picked is dark instead, so the main button stands out.' },
    { kind: 'better', icon: 'text-outline', title: 'Bolder headings and numbers', text: 'Titles, figures and buttons are heavier and quicker to read at a glance. More screens follow in the next updates.' },
    { kind: 'fixed', icon: 'contrast-outline', title: 'Easier to read', text: 'Planned numbers in a workout, grey text and red buttons are darker, so you can read them in daylight.' },
  ] },
  { date: '2026-12-25', title: 'Swipe, log, relax', changes: [
    { kind: 'new', icon: 'trash-outline', title: 'Swipe a set away', text: 'Not doing that last set? Swipe it left to remove it, and tap Undo if you didn’t mean to. Sets you’ve ticked stay put.' },
    { kind: 'better', icon: 'time-outline', title: 'End times fill themselves in', text: 'Log a past swim that started at 6:30 and took 74 minutes, and it ends at 7:44. Set the end yourself and Uplift leaves it alone.' },
    { kind: 'fixed', icon: 'sparkles-outline', title: 'Old news stays gone', text: 'Updates you’ve already seen no longer come back on Home, and a new one shows for a week at most. They’re all still in Settings.' },
    { kind: 'fixed', icon: 'cloud-done-outline', title: 'No false backup warnings', text: 'Being offline no longer counts as a failed online backup. Uplift tries again when you’re back online, and only warns you if backups have really been failing for over a day.' },
    { kind: 'fixed', icon: 'log-in-outline', title: 'Stay signed in to online backup', text: 'Having Uplift open in two tabs could sign you out. It doesn’t any more.' },
    { kind: 'better', icon: 'refresh-outline', title: 'Updates reach you sooner', text: 'If you leave Uplift open in the background, it picks up a new version when you come back to Home. Never during a workout.' },
  ] },
  { date: '2026-12-05', title: 'Backed up while you sleep', changes: [
    { kind: 'new', icon: 'cloud-outline', title: 'Online backup (optional)', text: 'Turn it on in Settings with your email and a 6-digit code. Uplift then backs up once a day when you open it. On a new phone, sign in to restore. Photos stay on your phone.' },
  ] },
  { date: '2026-11-27', title: 'Take a breather', changes: [
    { kind: 'new', icon: 'pause-outline', title: 'Pause a workout', text: 'Started a workout but not training yet? Tap Pause by the clock. Resume when you begin, and the wait won’t count.' },
    { kind: 'fixed', icon: 'cellular-outline', title: 'Opens after an update, even on a weak signal', text: 'Right after an update, Uplift could sit on its logo at the gym. It now keeps using the version it has until the new one is fully downloaded.' },
  ] },
  { date: '2026-11-10', title: 'Plans, your way', changes: [
    { kind: 'better', icon: 'list-outline', title: 'See every day of a plan', text: 'Each plan on Train lists all its workouts. Next up is marked, but you can open and start any day.' },
    { kind: 'better', icon: 'albums-outline', title: 'No doubles', text: 'Workouts that belong to a plan now sit only under that plan, so Single workouts is shorter.' },
    { kind: 'new', icon: 'calendar-outline', title: 'Upper / Lower A-B plan', text: 'A new 4-day plan for a lean phase: Upper A, Lower A, Upper B, Lower B, each with its own lifts.' },
    { kind: 'new', icon: 'swap-horizontal', title: 'Pick one of two', text: 'Some template slots offer two lifts. Uplift starts the one you did less recently. Tap “or …” to switch.' },
    { kind: 'new', icon: 'barbell-outline', title: 'Five new exercises', text: 'Smith machine squat and hip thrust, dumbbell pullover, kettlebell lateral raise and underhand lat pulldown.' },
  ] },
  { date: '2026-10-14', title: 'Steadier starts', changes: [
    { kind: 'fixed', icon: 'flash-outline', title: 'Opens on a weak signal', text: 'With a poor connection, Uplift opens from your phone in a few seconds instead of sitting on a blank screen.' },
    { kind: 'fixed', icon: 'refresh-outline', title: 'No more silent blank page', text: 'If a screen ever fails to load, you’ll see what went wrong and a Reload button. Your data stays safe.' },
    { kind: 'fixed', icon: 'water-outline', title: 'Swimming picture removed', text: 'Swimming showed a swim-bench machine that jumped around. It has no picture now, like other activities.' },
  ] },
  { date: '2026-10-11', title: 'A cleaner, smarter Uplift', changes: [
    { kind: 'better', icon: 'flag-outline', title: 'Targets in one tap', text: 'Pick 8, 12, 16 or 24 weeks for your target weight. It starts from your trend, and you can change it if you need to.' },
    { kind: 'better', icon: 'list-outline', title: 'Weigh-ins by month', text: 'Every weigh-in shows its change on the one before, grouped by month.' },
    { kind: 'better', icon: 'trophy-outline', title: 'See how close you are', text: 'Trophies you haven’t earned yet show a progress bar, and challenges show how long they run.' },
    { kind: 'better', icon: 'apps-outline', title: 'Four tabs, not five', text: 'Workout and Exercises are now one Train tab: your workouts and the exercise library side by side.' },
    { kind: 'new', icon: 'timer-outline', title: 'Your workout lives in the tab bar', text: 'While you train, the Train tab shows the clock. Tap it to jump back in. A slim strip says what’s next.' },
    { kind: 'fixed', icon: 'calculator-outline', title: 'Totals you can trust', text: 'This week, This month and Wrapped no longer count sets from a workout you haven’t finished yet.' },
    { kind: 'fixed', icon: 'scale-outline', title: 'No accidental weigh-ins', text: 'A new weigh-in starts empty, with your last weight as a hint, so Save can’t log yesterday’s number again.' },
    { kind: 'fixed', icon: 'time-outline', title: 'Clearer times', text: 'Workouts say 52m or 1h 05m, not 52:09. Reminder times use your phone’s time picker.' },
    { kind: 'better', icon: 'list-outline', title: 'Find exercises faster', text: 'The picker has the same filters as Exercises, puts your favourites and recent ones first, and keeps yoga and sports apart from lifts.' },
    { kind: 'better', icon: 'eye-outline', title: 'Know what’s coming', text: 'A template shows total sets, about how long it takes, the muscles it works and your last numbers on each lift.' },
    { kind: 'better', icon: 'ribbon-outline', title: 'A real finish', text: 'After a workout: your time, sets, volume and change on last time come first, then how it felt.' },
    { kind: 'better', icon: 'rocket-outline', title: 'Quicker to start', text: 'New here? Two questions, your name and your goal, and you’re in.' },
    { kind: 'better', icon: 'calendar-outline', title: 'History you can scan', text: 'This week as a strip (open the month when you need it), workouts grouped by month with totals, and clearer cards.' },
    { kind: 'new', icon: 'repeat', title: 'Do it again', text: 'Open any past workout and tap Do again to start the same one, with last time’s numbers filled in.' },
    { kind: 'fixed', icon: 'logo-youtube', title: 'Back from YouTube', text: 'On iPhone, coming back from a video no longer leaves an empty page in front of Uplift.' },
    { kind: 'new', icon: 'copy-outline', title: 'Same again, one tap', text: 'Tick a set and its weight and reps fill in the next empty one. Tap ✓ to log it again.' },
    { kind: 'better', icon: 'timer-outline', title: 'A clearer workout screen', text: 'A big clock, a progress bar and sets left. Finished exercises fold away, and Finish lights up once everything’s ticked.' },
    { kind: 'better', icon: 'layers-outline', title: 'Your extra sets stick', text: 'Did 4 sets where the template says 3? Next time you’ll get 4.' },
    { kind: 'better', icon: 'home-outline', title: 'A focused Home', text: 'Start your next planned workout in one tap. Setup tips come one at a time, and your weight only shows up when a weigh-in is due.' },
    { kind: 'better', icon: 'barbell-outline', title: 'A tidier Workout tab', text: 'Empty, activity and past workouts sit side by side, and the ready-made list is shorter, with See all for the rest.' },
    { kind: 'better', icon: 'play-circle-outline', title: 'Start from any exercise', text: 'On an exercise’s page, Start a workout sits right under the picture, with Watch how and Your photo beside it.' },
    { kind: 'better', icon: 'stats-chart-outline', title: 'Trends, reordered', text: 'Muscles worked and your weekly bars come first. Your streak now sits in This month.' },
    { kind: 'fixed', icon: 'trending-down-outline', title: 'Weight chart, future days', text: 'Touching a day ahead of today shows only your plan, not your last weigh-in. 3M and 1Y stay mostly in the past, with a Today line.' },
    { kind: 'fixed', icon: 'construct-outline', title: 'Small fixes', text: 'Clearer month-on-month changes, short workouts no longer show 0 minutes, and the goblet squat says One dumbbell.' },
    { kind: 'better', icon: 'person-circle-outline', title: 'A calmer Me tab', text: 'Your weight, its chart and Log weigh-in now sit together, with your target, trophies and challenges as single rows.' },
    { kind: 'new', icon: 'analytics-outline', title: 'Touch a chart to read it', text: 'Drag along the weight or exercise charts to see each day’s numbers.' },
    { kind: 'better', icon: 'settings-outline', title: 'Settings, sorted', text: 'Grouped into workouts, reminders, your data and help. Units and weigh-in reminders live here now.' },
    { kind: 'new', icon: 'body-outline', title: 'Exercises for each muscle', text: 'In History → Trends, tap a muscle on the body map to see exercises that work it. Your favourites and recent ones come first.' },
    { kind: 'new', icon: 'logo-youtube', title: 'Watch how on YouTube', text: 'Every exercise page has a button that finds form videos for it on YouTube.' },
    { kind: 'new', icon: 'information-circle-outline', title: 'Look before you lift', text: 'Open an exercise’s page from a template preview, or from the ⓘ in the exercise picker.' },
    { kind: 'fixed', icon: 'calculator-outline', title: 'Goblet squat volume', text: 'One dumbbell is no longer counted twice. Your own dumbbell exercises can be set to one or two dumbbells.' },
    { kind: 'better', icon: 'flag-outline', title: 'A smoother finish', text: 'No more questions about sets you never filled in. Uplift only offers to update a template when you changed it on purpose, and saving takes you to History.' },
    { kind: 'better', icon: 'sparkles-outline', title: 'A friendlier first workout', text: 'Empty fields say kg and reps, there’s a tip for choosing a starting weight, and the tour closes when you tap outside it.' },
    { kind: 'better', icon: 'barbell-outline', title: 'Plates, one tap away', text: 'Tap kg on any barbell lift to open the plate calculator. The rest timer no longer covers your next set.' },
  ] },
  { date: '2026-10-07', title: 'Times you can fix', changes: [
    { kind: 'new', icon: 'time-outline', title: 'Edit when you trained', text: 'Change a workout’s start and end time, during it or afterwards.' },
    { kind: 'new', icon: 'calendar-outline', title: 'Log a past workout', text: 'Forgot to log one? Add it from the Workout tab, then fill in what you did.' },
    { kind: 'better', icon: 'checkmark-done-outline', title: 'Finish at the bottom', text: 'The Finish button now waits at the end of your workout too. If you forgot to close one, Uplift asks when you really finished.' },
  ] },
  { date: '2026-10-05', title: 'Your body, mapped', changes: [
    { kind: 'new', icon: 'body-outline', title: 'Muscle map', text: 'See the muscles you’ve worked, shaded on a front and back body, over 7 days to a year.' },
    { kind: 'better', icon: 'swap-horizontal-outline', title: 'Pounds everywhere', text: 'Pick lb in Me and the whole app follows: lifts, plates, records, charts and sharing.' },
    { kind: 'fixed', icon: 'cloud-download-outline', title: 'Strong import', text: 'Imports that have exercises with similar names now load properly.' },
  ] },
  { date: '2026-10-04', title: 'Drag, drop, open', changes: [
    { kind: 'new', icon: 'reorder-three-outline', title: 'Drag to reorder', text: 'Hold and drag to put exercises in a different order.' },
    { kind: 'new', icon: 'color-wand-outline', title: 'A new opening', text: 'An animated Uplift splash every time the app opens.' },
    { kind: 'better', icon: 'lock-closed-outline', title: 'Locked down tighter', text: 'Stricter browser security rules, so only Uplift’s own code can run in the app.' },
    { kind: 'better', icon: 'mail-outline', title: 'Say hello', text: 'Feedback and support now go to hello@getuplift.pro.' },
  ] },
  { date: '2026-09-30', title: 'Small fixes, big relief', changes: [
    { kind: 'fixed', icon: 'eye-outline', title: 'No more blank screen', text: 'Saving your details in Me no longer leaves an empty screen behind.' },
    { kind: 'better', icon: 'cloud-download-outline', title: 'Newer Strong exports', text: 'Strong’s newer export files import too, units and all.' },
    { kind: 'better', icon: 'calendar-number-outline', title: 'Type your birthday', text: 'Enter your date of birth by typing it, not scrolling.' },
  ] },
  { date: '2026-09-29', title: 'Reasons to come back', changes: [
    { kind: 'new', icon: 'radio-button-on-outline', title: 'Weekly goal', text: 'Pick 2–6 workouts a week and watch the ring fill. Rest days never break your streak.' },
    { kind: 'new', icon: 'trophy-outline', title: 'Milestones', text: '36 trophies, from your first workout to a blue whale’s worth of tonnes lifted.' },
    { kind: 'new', icon: 'trending-up', title: 'Beat last time', text: 'A suggestion for each exercise: a step up when it went well, hold when it was a grind.' },
    { kind: 'new', icon: 'gift-outline', title: 'Monthly Wrapped', text: 'Your month in a few swipes, plus reminders on your training days.' },
    { kind: 'new', icon: 'people-outline', title: 'Challenges', text: 'Join a challenge, or dare a friend to match your best lift.' },
  ] },
  { date: '2026-09-28', title: 'Hello, Uplift', changes: [
    { kind: 'new', icon: 'rocket-outline', title: 'Iron Log is now Uplift', text: 'A new name, a new look, and every Iron Log backup still restores.' },
    { kind: 'new', icon: 'phone-portrait-outline', title: 'Everything stays on your phone', text: 'No account, no cloud. Your log lives on this phone, with locked backups you keep yourself.' },
    { kind: 'new', icon: 'list-outline', title: 'Workouts, the Strong way', text: 'Templates fill in last session’s numbers. Tick each set as you go and the rest timer starts.' },
    { kind: 'new', icon: 'albums-outline', title: 'Ready-made templates', text: 'Full body, Push, Pull, Legs and more, plus plans that rotate them through your week.' },
    { kind: 'new', icon: 'stats-chart-outline', title: 'History and trends', text: 'A calendar of your training, month-on-month numbers, streaks and charts for every exercise.' },
    { kind: 'new', icon: 'medal-outline', title: 'Personal bests and sharing', text: 'See every record you beat, and share a workout as a story picture.' },
    { kind: 'new', icon: 'scale-outline', title: 'The Me tab', text: 'Weigh-ins, a smoothed trend, measurements, and a target weight with a steady plan.' },
    { kind: 'new', icon: 'leaf-outline', title: 'Yoga and activities', text: '41 asanas, Surya Namaskar and pranayama, plus runs, classes and sports, with calories.' },
    { kind: 'new', icon: 'cloud-download-outline', title: 'Import from Strong', text: 'Bring your whole Strong history over from its CSV export.' },
    { kind: 'new', icon: 'map-outline', title: 'Install first, then a tour', text: 'Add Uplift to your Home Screen, set up in a few steps, then take a quick tour of the app.' },
  ] },
  { date: '2026-09-16', title: 'Iron Log grows up', changes: [
    { kind: 'new', icon: 'copy-outline', title: 'Templates and favourites', text: 'Save workouts as templates and star the exercises you use most.' },
    { kind: 'new', icon: 'stopwatch-outline', title: 'Workout timer and feelings', text: 'Start and end a workout, then note how it felt.' },
    { kind: 'new', icon: 'people-circle-outline', title: 'Profiles', text: 'Keep logs for several people on one phone.' },
  ] },
  { date: '2026-09-11', title: 'Day one', changes: [
    { kind: 'new', icon: 'flash-outline', title: 'Iron Log begins', text: 'The first version: log your lifts, set by set, from your phone.' },
  ] },
];
export const RELEASES = ALL.filter((r) => !r.android || Capacitor.isNativePlatform());
export const LATEST = RELEASES[0].date;

