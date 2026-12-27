// The built-in exercise library (ships with the app, never stored). Custom exercises live in the log.
import type { Exercise, Muscle, Muscles, Template, TemplateExercise } from "./model";
import { YOGA } from "./yoga.ts";

export const GROUPS = ["Chest", "Back", "Shoulders", "Legs", "Arms", "Core"] as const;

const STRENGTH: readonly Exercise[] = [
 {
  "id": "bench-press-bb",
  "name": "Barbell Bench Press",
  "group": "Chest",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Eyes under the bar; shoulder blades pinched back and down.",
   "Feet flat and driven into the floor; small natural arch.",
   "Grip a little wider than shoulder width, wrists stacked over elbows."
  ],
  "exec": [
   "Unrack to over the shoulders; lower under control to the lower-chest / nipple line.",
   "Keep elbows tucked ~45-75 degrees; touch lightly.",
   "Press up and slightly back toward the face; keep the upper back tight."
  ],
  "avoid": [
   "Flaring elbows out to 90 degrees.",
   "Bouncing the bar off the chest.",
   "Hips lifting off the bench / losing upper-back tightness."
  ]
 },
 {
  "id": "incline-barbell-press",
  "name": "Incline Barbell Press",
  "group": "Chest",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bench at about 30 degrees.",
   "Grip just outside shoulder width, wrists stacked over elbows.",
   "Shoulder blades retracted, feet planted."
  ],
  "exec": [
   "Unrack and lower under control to the upper chest / collarbone.",
   "Press up and slightly back; don't let it drift toward the face."
  ],
  "avoid": [
   "Setting the bench too steep - it becomes a shoulder press.",
   "Bouncing the bar off the chest.",
   "Flaring the elbows out to 90 degrees."
  ]
 },
 {
  "id": "incline-db-press",
  "name": "Incline Dumbbell Press",
  "group": "Chest",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Bench at about 30 degrees.",
   "Sit back with the dumbbells on your thighs, then kick them to shoulder level as you lie back.",
   "Shoulder blades retracted, wrists over elbows."
  ],
  "exec": [
   "Press up and slightly together without clashing the bells.",
   "Lower until the elbows are just below shoulder level; feel the upper-chest stretch."
  ],
  "avoid": [
   "Setting the bench too steep - it becomes a shoulder press.",
   "Letting the wrists bend back.",
   "Clanking the dumbbells together at the top."
  ]
 },
 {
  "id": "flat-db-press",
  "name": "Dumbbell Bench Press",
  "group": "Chest",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Lie flat, dumbbells over the lower chest.",
   "Shoulder blades retracted and 'set', feet planted."
  ],
  "exec": [
   "Lower with elbows ~45 degrees until level with the torso.",
   "Press up in a slight arc until the arms are nearly straight."
  ],
  "avoid": [
   "Over-lowering past a comfortable shoulder stretch.",
   "Bridging the hips up.",
   "Pushing the weights toward the head."
  ]
 },
 {
  "id": "machine-chest-press",
  "name": "Chest Press Machine",
  "group": "Chest",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Set the seat so the handles line up with mid-chest.",
   "Back and head against the pad, blades pulled back."
  ],
  "exec": [
   "Press smoothly to near-lockout.",
   "Return under control until the hands are level with the chest."
  ],
  "avoid": [
   "Seat too low (handles at the neck) or too high (at the belly).",
   "Shrugging the shoulders up to press.",
   "Letting the stack slam down."
  ]
 },
 {
  "id": "pec-deck",
  "name": "Pec Deck / Machine Fly",
  "group": "Chest",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Seat height so the forearms meet the pads at mid-chest with a soft elbow bend.",
   "Back flat on the pad, feet planted."
  ],
  "exec": [
   "Bring the pads together in a hugging arc; squeeze for a beat.",
   "Return slowly to a comfortable chest stretch."
  ],
  "avoid": [
   "Yanking with straight, locked arms.",
   "Overstretching the arms behind the torso.",
   "Rounding the shoulders forward at the finish."
  ]
 },
 {
  "id": "cable-fly",
  "name": "Cable Chest Fly",
  "group": "Chest",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Pulleys set high, staggered stance, slight forward lean from the hips.",
   "Soft, fixed elbow bend held throughout."
  ],
  "exec": [
   "Sweep the handles down and together in front of the hips / navel.",
   "Cross the hands slightly, squeeze, return slowly to a stretch."
  ],
  "avoid": [
   "Bending and extending the elbows (turns it into a press).",
   "Standing bolt upright.",
   "Using so much weight it pulls you backward."
  ]
 },
 {
  "id": "push-up",
  "name": "Push-Ups",
  "group": "Chest",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hands just outside the shoulders, wrists under shoulders.",
   "Body in one straight line head to heels; glutes and abs braced."
  ],
  "exec": [
   "Lower until the chest is about a fist's height off the floor, elbows ~45 degrees.",
   "Press away and think about pushing the floor down."
  ],
  "avoid": [
   "Hips sagging or piking up.",
   "Head craning forward toward the floor.",
   "Half-reps that never reach the bottom."
  ]
 },
 {
  "id": "deadlift",
  "name": "Conventional Deadlift",
  "group": "Back",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bar over mid-foot, shins about 2 cm away, hip-width stance.",
   "Hinge and grip just outside the knees; chest up, lats tight, flat back.",
   "Take the slack out of the bar before you pull."
  ],
  "exec": [
   "Push the floor away; keep the bar dragging up the legs.",
   "Hips and shoulders rise together; stand tall and lock the hips.",
   "Hinge back down under control, bar close to the legs."
  ],
  "avoid": [
   "Rounding the lower back or jerking the bar off the floor.",
   "Hips shooting up first (turns it into a stiff-leg pull).",
   "Leaning back / hyperextending at the top."
  ]
 },
 {
  "id": "bb-bent-row",
  "name": "Barbell Bent-Over Row",
  "group": "Back",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Hip-hinge to about 45 degrees or lower with a flat back.",
   "Bar hanging under the shoulders, shins vertical, core braced."
  ],
  "exec": [
   "Pull the bar to the lower ribs / navel, elbows past the torso.",
   "Squeeze the shoulder blades; lower fully under control."
  ],
  "avoid": [
   "Standing up more upright to heave the weight.",
   "Rounding or over-arching the back.",
   "Biceps-only tugs where the elbows barely move."
  ]
 },
 {
  "id": "t-bar-row",
  "name": "T-Bar Row",
  "group": "Back",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Straddle the bar (or landmine handle), hip-hinge to about 45 degrees with a flat back, chest up."
  ],
  "exec": [
   "Pull the handle to the lower chest / upper belly, elbows driving back and up.",
   "Squeeze the blades; lower under control."
  ],
  "avoid": [
   "Standing up to heave the weight.",
   "Rounding the back.",
   "Short, bouncing reps that never stretch out."
  ]
 },
 {
  "id": "lat-pulldown",
  "name": "Lat Pulldown",
  "group": "Back",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Thighs locked under the pad, grip slightly wider than the shoulders.",
   "Arms fully extended; hold a small constant backward lean of the torso."
  ],
  "exec": [
   "Drive the elbows down and back, bar to the upper chest.",
   "Squeeze the lats, then return to a full overhead stretch."
  ],
  "avoid": [
   "Leaning way back and using momentum.",
   "Pulling the bar behind the neck.",
   "Shoulders shrugging up at the top of the stretch."
  ]
 },
 {
  "id": "seated-cable-row",
  "name": "Seated Cable Row",
  "group": "Back",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Knees soft, feet braced, sit tall with a natural spine.",
   "Arms extended without letting the shoulders round forward."
  ],
  "exec": [
   "Pull the handle to the lower abdomen, elbows close to the body.",
   "Squeeze the blades; return smoothly to a controlled stretch."
  ],
  "avoid": [
   "Big torso swing back and forth.",
   "Rounding forward on the stretch.",
   "Shrugging the shoulders toward the ears."
  ]
 },
 {
  "id": "cable-row-close",
  "name": "Cable Row - Close Grip",
  "group": "Back",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Close (V-bar) handle, seated tall with a natural spine, arms extended."
  ],
  "exec": [
   "Pull the handle to the belly, elbows brushing the sides.",
   "Squeeze the mid-back; return to a controlled stretch."
  ],
  "avoid": [
   "Leaning far back to move more weight.",
   "Shrugging up at the finish.",
   "Letting the shoulders round forward on the stretch."
  ]
 },
 {
  "id": "single-arm-cable-row",
  "name": "Single-Arm Cable Row",
  "group": "Back",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "One hand on the handle, tall seated or standing stance, brace against the machine if standing."
  ],
  "exec": [
   "Row the handle to the ribs, elbow close to the body, squeeze.",
   "Return to a full stretch with no torso rotation."
  ],
  "avoid": [
   "Twisting the torso to help finish the rep.",
   "Shrugging the working shoulder.",
   "Using the free hand to cheat the pull."
  ]
 },
 {
  "id": "one-arm-db-row",
  "name": "Single-Arm Dumbbell Row",
  "group": "Back",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "One hand and knee on the bench, other foot planted.",
   "Back flat and roughly parallel to the floor; dumbbell hanging straight down."
  ],
  "exec": [
   "Row the dumbbell to the hip / lower ribs, elbow tight to the side.",
   "Squeeze, then lower to a full stretch with no torso rotation."
  ],
  "avoid": [
   "Twisting the torso open to lift more.",
   "Shrugging the working shoulder up.",
   "Jerking the weight off the bottom."
  ]
 },
 {
  "id": "pull-up",
  "name": "Assisted Pull-Up",
  "group": "Back",
  "equip": "Bodyweight / Machine",
  "weightType": "bodyweight",
  "setup": [
   "Grip shoulder-width or slightly wider.",
   "On an assisted machine, kneel/stand on the platform with just enough support to complete clean reps.",
   "Shoulders 'set' down and back before you pull; core braced."
  ],
  "exec": [
   "Pull the chest toward the bar, leading with the elbows.",
   "Chin clears the bar, then lower all the way to straight arms."
  ],
  "avoid": [
   "Kipping or swinging the legs for momentum.",
   "Stopping half-way up or not fully extending at the bottom.",
   "Using so much assistance that the last few reps stop being hard."
  ]
 },
 {
  "id": "chest-supported-row",
  "name": "Chest-Supported Row",
  "group": "Back",
  "equip": "Dumbbell / Machine",
  "weightType": "machine",
  "setup": [
   "Chest on the pad, feet planted, grip the handles with arms extended.",
   "Let the shoulders relax forward at the start."
  ],
  "exec": [
   "Row the handles back, elbows driving past the ribs.",
   "Squeeze the blades together; return to a full controlled stretch."
  ],
  "avoid": [
   "Peeling the chest off the pad to cheat.",
   "Using only the arms with no blade movement.",
   "Slamming the stack on the return."
  ]
 },
 {
  "id": "straight-arm-pulldown",
  "name": "Straight-Arm Pulldown",
  "group": "Back",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "High pulley; stand tall then hinge slightly forward.",
   "Arms nearly straight (soft elbow), bar at about forehead height."
  ],
  "exec": [
   "Sweep the bar down to the thighs in an arc using the lats.",
   "Keep the arms straight; return under control to the stretch."
  ],
  "avoid": [
   "Bending the elbows into a triceps pushdown.",
   "Rounding the back as you pull.",
   "Shrugging the shoulders."
  ]
 },
 {
  "id": "db-shrug",
  "name": "Dumbbell Shrug",
  "group": "Back",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall holding dumbbells at the sides, arms straight, shoulders relaxed."
  ],
  "exec": [
   "Shrug the shoulders straight up toward the ears, pause, then lower slowly under control."
  ],
  "avoid": [
   "Rolling the shoulders in a circle.",
   "Using the biceps to help lift.",
   "Bouncing at the bottom instead of a controlled stretch."
  ]
 },
 {
  "id": "bb-shrug",
  "name": "Barbell Shrug",
  "group": "Back",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Stand tall holding the bar in front of the thighs with a shoulder-width grip."
  ],
  "exec": [
   "Shrug straight up toward the ears, squeeze at the top, lower slowly."
  ],
  "avoid": [
   "Bending the elbows to help.",
   "Rolling the shoulders.",
   "Using leg drive / momentum to jerk the bar up."
  ]
 },
 {
  "id": "back-extension",
  "name": "Back Extension",
  "group": "Back",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hips on the pad of a hyperextension bench, ankles locked under the rollers, body hinged forward at the hips."
  ],
  "exec": [
   "Raise the torso until it is in line with the legs - a slight extension, not a big backbend.",
   "Lower back down under control."
  ],
  "avoid": [
   "Hyperextending past neutral at the top.",
   "Rounding the back at the bottom.",
   "Using momentum to whip up."
  ]
 },
 {
  "id": "ohp-bb",
  "name": "Barbell Overhead Press",
  "group": "Shoulders",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bar resting on the front delts, hands just outside the shoulders.",
   "Elbows slightly in front of the bar; glutes and abs braced, ribs down."
  ],
  "exec": [
   "Press straight up, moving the head back slightly to clear the chin.",
   "Then push 'through' so the bar finishes over the mid-foot, biceps by the ears."
  ],
  "avoid": [
   "Leaning back into a standing incline press.",
   "Flaring the ribs / over-arching the lower back.",
   "Pressing around the face instead of clearing it."
  ]
 },
 {
  "id": "seated-db-press",
  "name": "Dumbbell Shoulder Press",
  "group": "Shoulders",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Upright bench with back support (or standing).",
   "Dumbbells at shoulder height just outside the delts, wrists over elbows."
  ],
  "exec": [
   "Press up and slightly in until the bells nearly touch.",
   "Lower under control to ear level."
  ],
  "avoid": [
   "Bouncing out of the bottom.",
   "Clashing the dumbbells overhead.",
   "Arching the back off the pad."
  ]
 },
 {
  "id": "machine-shoulder-press",
  "name": "Machine Shoulder Press",
  "group": "Shoulders",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Seat height so the handles start level with the shoulders, back flat against the pad."
  ],
  "exec": [
   "Press up until the arms are extended without locking out hard.",
   "Lower under control back to shoulder level."
  ],
  "avoid": [
   "Seat too low or high, changing the pressing angle.",
   "Shrugging up to press.",
   "Bouncing the weight at the bottom."
  ]
 },
 {
  "id": "lateral-raise",
  "name": "Dumbbell Lateral Raise",
  "group": "Shoulders",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall with a slight forward lean, soft elbows.",
   "Dumbbells at the sides, thumbs tipped slightly down."
  ],
  "exec": [
   "Raise out to the sides to about shoulder height, leading with the elbows.",
   "Pause, then lower slowly."
  ],
  "avoid": [
   "Swinging with the hips / using momentum.",
   "Going well above shoulder height and shrugging.",
   "Turning it into a front raise."
  ]
 },
 {
  "id": "db-front-raise",
  "name": "Dumbbell Front Raise",
  "group": "Shoulders",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall, dumbbells in front of the thighs, slight bend in the elbows held throughout."
  ],
  "exec": [
   "Raise one or both dumbbells forward to about shoulder height, leading with the hands.",
   "Lower slowly."
  ],
  "avoid": [
   "Swinging the torso or using momentum.",
   "Raising above shoulder height and shrugging.",
   "Locking the elbows fully straight."
  ]
 },
 {
  "id": "rear-delt-fly",
  "name": "Reverse / Rear-Delt Fly",
  "group": "Shoulders",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Hinge forward with a flat back, or rest the chest on an incline pad.",
   "Soft elbows, weights hanging down, traps relaxed."
  ],
  "exec": [
   "Open the arms out and back in a wide arc to shoulder level.",
   "Squeeze the rear delts; lower slowly."
  ],
  "avoid": [
   "Rowing with sharply bent elbows.",
   "Using the lower back to swing the weight up.",
   "Shrugging the traps toward the ears."
  ]
 },
 {
  "id": "face-pull",
  "name": "Face Pull",
  "group": "Shoulders",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Rope set at upper-chest / face height; step back for tension.",
   "Arms extended, thumbs pointing back."
  ],
  "exec": [
   "Pull the rope toward the forehead, elbows high and wide.",
   "Let the hands separate; squeeze, return under control."
  ],
  "avoid": [
   "Dropping the elbows into a straight row.",
   "Using so much weight the torso gets dragged forward.",
   "Jerky, snatched reps."
  ]
 },
 {
  "id": "upright-row",
  "name": "Cable Upright Row",
  "group": "Shoulders",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Grip about shoulder-width, arms straight, stand tall, core braced."
  ],
  "exec": [
   "Lead with the elbows, pulling the bar to about lower-chest height.",
   "Keep the elbows no higher than the shoulders; lower under control."
  ],
  "avoid": [
   "Narrow grip pulled to the chin (shoulder pinch).",
   "Shrugging and using body momentum.",
   "Letting the wrists roll far forward."
  ]
 },
 {
  "id": "back-squat",
  "name": "Barbell Back Squat",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bar on the upper traps or rear delts, hands snug.",
   "Feet about shoulder-width, toes slightly out, whole foot planted.",
   "Take a big breath and brace the trunk hard before you descend."
  ],
  "exec": [
   "Break at the hips and knees together, knees tracking over the toes.",
   "Descend to at least parallel with a neutral spine.",
   "Drive up through the mid-foot, hips and chest rising together."
  ],
  "avoid": [
   "Knees caving inward.",
   "Heels lifting / weight shifting onto the toes.",
   "Lower back rounding at the bottom ('butt wink')."
  ]
 },
 {
  "id": "front-squat",
  "name": "Front Squat",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bar on the front delts in a clean grip or crossed-arm rack.",
   "Elbows high, torso tall, feet about shoulder-width."
  ],
  "exec": [
   "Descend straight down, keeping the elbows up and torso upright.",
   "Hit depth, then drive up without the chest folding forward."
  ],
  "avoid": [
   "Elbows dropping so the bar rolls forward.",
   "Heels rising off the floor.",
   "Rounding the upper back."
  ]
 },
 {
  "id": "goblet-squat",
  "name": "Goblet Squat",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "oneDb": true,
  "setup": [
   "Hold one dumbbell vertically at the chest, both hands cupping the top plate.",
   "Feet shoulder-width, toes slightly out."
  ],
  "exec": [
   "Squat down between the knees, elbows brushing the inside of the knees near the bottom.",
   "Drive up through the whole foot, keeping the chest tall."
  ],
  "avoid": [
   "Letting the dumbbell drift away from the chest.",
   "Knees caving in.",
   "Rounding the upper back to keep the weight close."
  ]
 },
 {
  "id": "rdl",
  "name": "Romanian Deadlift",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Stand tall holding the bar at the hips, knees softly bent and fixed.",
   "Shoulder blades set, bar against the thighs."
  ],
  "exec": [
   "Push the hips back, sliding the bar down the thighs.",
   "Go until you feel a strong hamstring stretch (~mid-shin), back flat.",
   "Drive the hips forward to stand tall."
  ],
  "avoid": [
   "Bending the knees more (turns it into a deadlift).",
   "Rounding the back / letting the bar drift away from the legs.",
   "Over-arching and thrusting the hips at the top."
  ]
 },
 {
  "id": "leg-press",
  "name": "Leg Press",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Feet mid-platform, about shoulder-width, whole foot in contact.",
   "Hips and lower back flat against the pad."
  ],
  "exec": [
   "Lower the sled until the knees reach about 90 degrees, or just before the hips tuck.",
   "Press through the mid-foot without hard-locking the knees."
  ],
  "avoid": [
   "Lower back rounding off the pad at the bottom.",
   "Slamming into full lockout.",
   "Knees caving inward under load."
  ]
 },
 {
  "id": "bulgarian-split-squat",
  "name": "Bulgarian Split Squat",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Rear foot up on a bench behind you, laces down.",
   "Front foot far enough forward that the shin stays fairly vertical at the bottom."
  ],
  "exec": [
   "Lower straight down until the back knee nearly touches the floor.",
   "Drive up through the front heel; most of the work is the front leg."
  ],
  "avoid": [
   "Front foot too close to the bench (steep shin, knee strain).",
   "Pushing off the back leg.",
   "Torso collapsing forward."
  ]
 },
 {
  "id": "walking-lunge",
  "name": "Walking Lunge",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Dumbbells at the sides, tall posture, core braced, eyes forward."
  ],
  "exec": [
   "Step forward into a lunge; front shin near-vertical, back knee toward the floor.",
   "Push through the front heel to bring the back leg through into the next step."
  ],
  "avoid": [
   "Front knee collapsing inward or shooting far past the toes.",
   "Torso pitching forward.",
   "Tiny steps that crunch the front knee."
  ]
 },
 {
  "id": "reverse-lunge",
  "name": "Reverse Lunge",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Dumbbells at the sides, tall posture, feet hip-width."
  ],
  "exec": [
   "Step backward into a lunge, lowering the back knee toward the floor with the front shin near-vertical.",
   "Push through the front heel to return to standing."
  ],
  "avoid": [
   "Letting the front knee drift past the toes and stay there under load.",
   "Leaning the torso forward.",
   "Rushing the step back off-balance."
  ]
 },
 {
  "id": "step-up",
  "name": "Step-Up",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Dumbbells at the sides, box or bench about knee height, whole foot planted on top."
  ],
  "exec": [
   "Drive through the top foot to stand fully on the box, hips finishing level.",
   "Step down under control."
  ],
  "avoid": [
   "Pushing off the bottom foot to 'jump' up.",
   "Box too high, forcing the knee to cave.",
   "Leaning the torso forward for momentum."
  ]
 },
 {
  "id": "leg-extension",
  "name": "Leg Extension",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Back against the pad, knee joint aligned with the machine's pivot.",
   "Shin pad on the lower shin, just above the ankle."
  ],
  "exec": [
   "Extend to nearly straight; pause and squeeze the quads.",
   "Lower under control without letting the stack rest."
  ],
  "avoid": [
   "Kicking explosively and swinging.",
   "Hips lifting off the seat.",
   "So much weight that only the top few degrees move."
  ]
 },
 {
  "id": "seated-leg-curl",
  "name": "Seated Leg Curl",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Sit with the back against the pad, the ankle pad resting just above the heels, knee aligned with the machine's pivot."
  ],
  "exec": [
   "Curl the heels back and down toward the seat, squeezing the hamstrings.",
   "Return slowly to a full stretch."
  ],
  "avoid": [
   "Lower back rounding to muscle the weight.",
   "Fast, bouncy reps.",
   "Toes pointed hard through the whole set."
  ]
 },
 {
  "id": "lying-leg-curl",
  "name": "Lying Leg Curl",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Knee aligned with the pivot, ankle pad just above the heel.",
   "Hips pressed into the pad, light grip on the handles."
  ],
  "exec": [
   "Curl the heels toward the glutes as far as possible; squeeze.",
   "Lower slowly to a full stretch."
  ],
  "avoid": [
   "Hips rising / lower back arching to yank the weight.",
   "Fast, partial reps.",
   "Pointing the toes hard and cramping - keep the feet neutral."
  ]
 },
 {
  "id": "hip-thrust",
  "name": "Barbell Hip Thrust",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Upper back on a bench, bar over the hips with a pad.",
   "Feet flat, shins about vertical at the top; chin tucked."
  ],
  "exec": [
   "Drive through the heels to full hip extension - torso and thighs in a line.",
   "Squeeze the glutes hard at the top; lower under control."
  ],
  "avoid": [
   "Over-arching the lower back instead of extending the hips.",
   "Pushing through the toes.",
   "Feet too far out or too close to the hips."
  ]
 },
 {
  "id": "glute-bridge",
  "name": "Glute Bridge",
  "group": "Legs",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Lie on your back, knees bent, feet flat close to the glutes, arms at the sides."
  ],
  "exec": [
   "Drive through the heels to lift the hips until the torso and thighs form a line.",
   "Squeeze the glutes at the top."
  ],
  "avoid": [
   "Over-arching the lower back.",
   "Pushing through the toes.",
   "Feet too far from the glutes, making it hamstring-only."
  ]
 },
 {
  "id": "calf-raise",
  "name": "Standing Calf Raise",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Balls of the feet on the platform, heels free to drop.",
   "Knees straight but not locked, torso tall."
  ],
  "exec": [
   "Rise onto the toes as high as possible; pause at the top.",
   "Lower slowly to a deep stretch below the platform."
  ],
  "avoid": [
   "Bouncing through a tiny range.",
   "Bending the knees to cheat the movement.",
   "No pause at the top or stretch at the bottom."
  ]
 },
 {
  "id": "bb-curl",
  "name": "Barbell Biceps Curl",
  "group": "Arms",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Shoulder-width grip, elbows pinned to the sides.",
   "Tall posture, core braced, shoulders back."
  ],
  "exec": [
   "Curl the bar up by flexing the elbows only.",
   "Stop just short of the forearms going vertical; lower under control to straight arms."
  ],
  "avoid": [
   "Swinging the torso / using the hips.",
   "Elbows drifting forward at the top.",
   "Cutting the bottom range short."
  ]
 },
 {
  "id": "ez-bar-curl",
  "name": "EZ-Bar Curl",
  "group": "Arms",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "EZ-bar with an angled grip, elbows pinned to the sides, tall posture."
  ],
  "exec": [
   "Curl the bar up by flexing the elbows only; squeeze, lower under control to straight arms."
  ],
  "avoid": [
   "Swinging the torso.",
   "Elbows drifting forward at the top.",
   "Only doing the top half of the rep."
  ]
 },
 {
  "id": "db-biceps-curl",
  "name": "Dumbbell Biceps Curl",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall, a dumbbell in each hand at the sides, elbows pinned close to the body."
  ],
  "exec": [
   "Curl both dumbbells up together, rotating the palms up as they rise; squeeze, lower under control."
  ],
  "avoid": [
   "Swinging the torso for momentum.",
   "Elbows drifting forward.",
   "Cutting the bottom stretch short."
  ]
 },
 {
  "id": "alt-db-curl",
  "name": "Alternating Dumbbell Curl",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall, a dumbbell in each hand, elbows at the sides."
  ],
  "exec": [
   "Curl one arm up while the other stays extended; alternate sides with a controlled tempo."
  ],
  "avoid": [
   "Using the free arm's swing to help the working arm.",
   "Twisting the torso side to side.",
   "Rushing the alternation."
  ]
 },
 {
  "id": "hammer-curl",
  "name": "Dumbbell Hammer Curl",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Neutral grip, palms facing in, elbows at the sides, tall posture."
  ],
  "exec": [
   "Curl straight up keeping the palms neutral; squeeze.",
   "Lower slowly; alternate arms or both together."
  ],
  "avoid": [
   "Rocking the body for momentum.",
   "Letting the elbows travel forward.",
   "Rotating into a normal supinated curl."
  ]
 },
 {
  "id": "incline-db-curl",
  "name": "Incline Dumbbell Curl",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Bench at about 45-60 degrees.",
   "Sit back so the arms hang straight down behind the torso line; shoulders relaxed."
  ],
  "exec": [
   "Curl up without letting the elbows swing forward; squeeze at the top.",
   "Lower to a full stretch with the arms hanging."
  ],
  "avoid": [
   "Shrugging the shoulders forward to start each rep.",
   "Bouncing at the bottom.",
   "Half-reps that skip the stretch."
  ]
 },
 {
  "id": "cable-biceps-curl",
  "name": "Cable Biceps Curl",
  "group": "Arms",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Low pulley, straight or EZ handle, stand tall with elbows pinned to the sides."
  ],
  "exec": [
   "Curl the handle up under constant tension; squeeze, then lower slowly."
  ],
  "avoid": [
   "Stepping back and leaning to add momentum.",
   "Elbows drifting forward.",
   "Letting the weight stack slam between reps."
  ]
 },
 {
  "id": "preacher-curl",
  "name": "Preacher Curl",
  "group": "Arms",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Armpits over the top of the pad, upper arms flat on it, chest against it.",
   "Feet planted."
  ],
  "exec": [
   "Curl up to just short of vertical forearms to keep tension; squeeze.",
   "Lower slowly to nearly straight without slamming the elbows."
  ],
  "avoid": [
   "Fully relaxing / hyperextending at the bottom under load.",
   "Lifting the elbows off the pad.",
   "Using the shoulders to swing up."
  ]
 },
 {
  "id": "triceps-pushdown",
  "name": "Cable Triceps Pushdown",
  "group": "Arms",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "High pulley, bar attachment, elbows pinned to the sides, slight forward lean, core braced."
  ],
  "exec": [
   "Extend the arms fully down.",
   "Squeeze the triceps; return under control to about 90 degrees."
  ],
  "avoid": [
   "Elbows drifting out or up.",
   "Leaning over and using body weight to push.",
   "Short reps that never lock out."
  ]
 },
 {
  "id": "rope-pushdown",
  "name": "Rope Triceps Pushdown",
  "group": "Arms",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Rope attachment on a high pulley, elbows pinned to the sides, slight forward lean."
  ],
  "exec": [
   "Push down and apart, spreading the rope ends at the bottom and turning the palms in.",
   "Squeeze, return under control."
  ],
  "avoid": [
   "Elbows drifting away from the body.",
   "Leaning on the weight instead of the triceps.",
   "Letting the rope snap back up."
  ]
 },
 {
  "id": "overhead-triceps-ext",
  "name": "Overhead Triceps Extension",
  "group": "Arms",
  "equip": "Cable / Dumbbell",
  "weightType": "cable",
  "setup": [
   "Rope from a low pulley, or a single dumbbell in both hands, held behind the head.",
   "Elbows pointing forward and close; upper arms fixed."
  ],
  "exec": [
   "Extend the elbows to straighten the arms overhead; squeeze.",
   "Lower slowly to a deep stretch behind the head."
  ],
  "avoid": [
   "Elbows flaring wide.",
   "Moving the upper arms / hinging at the shoulders.",
   "Over-arching the lower back."
  ]
 },
 {
  "id": "close-grip-bench",
  "name": "Close-Grip Bench Press",
  "group": "Arms",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Grip about shoulder-width - not narrower.",
   "Blades retracted, feet planted, wrists stacked."
  ],
  "exec": [
   "Lower the bar to the lower chest with the elbows tucked close.",
   "Press up and slightly back, locking out with the triceps."
  ],
  "avoid": [
   "Gripping so narrow the wrists hurt.",
   "Elbows flaring out wide.",
   "Bouncing the bar off the chest."
  ]
 },
 {
  "id": "ez-skull-crusher",
  "name": "EZ-Bar Skull Crushers",
  "group": "Arms",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Lie on a flat bench, EZ-bar held with a narrow grip, upper arms vertical and fixed over the shoulders."
  ],
  "exec": [
   "Lower the bar toward the forehead / just behind it by bending the elbows only.",
   "Extend back up without moving the upper arms."
  ],
  "avoid": [
   "Letting the elbows flare or drift back over the face.",
   "Moving the upper arms instead of just the forearms.",
   "Using so much weight the elbows get hammered."
  ]
 },
 {
  "id": "bench-dips",
  "name": "Bench Dips",
  "group": "Arms",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hands on the edge of a bench behind you, fingers forward, legs extended out in front, hips close to the bench."
  ],
  "exec": [
   "Bend the elbows to lower the hips straight down, then press back up to straight arms."
  ],
  "avoid": [
   "Letting the hips drift forward away from the bench.",
   "Shoulders rolling forward into a pinched position.",
   "Flaring the elbows out wide."
  ]
 },
 {
  "id": "plank",
  "name": "Plank",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "metric": "secs",
  "setup": [
   "Forearms under the shoulders, elbows about 90 degrees.",
   "Feet together or hip-width; body in one straight line."
  ],
  "exec": [
   "Brace the abs as if about to be punched; squeeze the glutes.",
   "Tuck the ribs down and breathe normally; hold for time."
  ],
  "avoid": [
   "Hips sagging toward the floor or piking up.",
   "Head dropping / neck craning.",
   "Holding your breath."
  ]
 },
 {
  "id": "hanging-leg-raise",
  "name": "Hanging Leg Raise",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Dead hang from the bar, shoulders lightly 'set', legs together.",
   "Start with a slight backward tilt of the pelvis."
  ],
  "exec": [
   "Curl the pelvis and lift the legs to at least parallel (or knees to chest).",
   "Lower slowly with no swing."
  ],
  "avoid": [
   "Kipping / swinging to build momentum.",
   "Only raising the knees with a flat pelvis (hip-flexor-only).",
   "Dropping the legs fast at the end."
  ]
 },
 {
  "id": "cable-crunch",
  "name": "Cable Crunch",
  "group": "Core",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Kneel below a high pulley, rope beside the head / neck.",
   "Hips fixed, slight forward hinge."
  ],
  "exec": [
   "Crunch by rounding the spine, bringing the ribs toward the pelvis.",
   "Squeeze the abs hard; return under control."
  ],
  "avoid": [
   "Turning it into a hip hinge (bowing from the hips).",
   "Pulling with the arms.",
   "Letting the weight yank you back upright."
  ]
 },
 {
  "id": "russian-twist",
  "name": "Russian Twist",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Sit with knees bent, heels down or feet raised.",
   "Lean the torso back ~45 degrees with a flat, not rounded, back; hands or a plate at the chest."
  ],
  "exec": [
   "Rotate the shoulders and ribcage to one side, reach or tap.",
   "Rotate to the other side; move from the trunk, not just the arms."
  ],
  "avoid": [
   "Rounding the lower back.",
   "Only swinging the arms while the torso stays still.",
   "Rushing until it becomes flailing."
  ]
 },
 {
  "id": "dead-bug",
  "name": "Dead Bug",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Lie on your back, arms straight up over the shoulders.",
   "Hips and knees bent to 90 degrees; press the lower back gently into the floor."
  ],
  "exec": [
   "Slowly lower the opposite arm and leg toward the floor, back staying flat.",
   "Return and switch sides."
  ],
  "avoid": [
   "Letting the lower back arch up off the floor.",
   "Holding your breath.",
   "Moving fast and losing control."
  ]
 },
 {
  "id": "ab-wheel",
  "name": "Ab Wheel Rollout",
  "group": "Core",
  "equip": "Wheel",
  "weightType": "bodyweight",
  "setup": [
   "Kneel with the wheel under the shoulders.",
   "Hips slightly tucked, back flat, abs and glutes braced hard."
  ],
  "exec": [
   "Roll forward as far as you can keep a flat, braced spine.",
   "Pull back with the abs - not the hips."
  ],
  "avoid": [
   "Letting the lower back sag as you extend.",
   "Rolling out further than you can control.",
   "Piking back with the hips instead of the abs."
  ]
 },
 {
  "id": "smith-squat",
  "name": "Smith Machine Squat",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "art": false,
  "setup": [
   "Bar across the upper back, feet a little in front of the bar, shoulder width.",
   "Unhook by twisting the bar; brace before you go down."
  ],
  "exec": [
   "Sit down and back until the thighs are about parallel.",
   "Drive up through the whole foot, knees tracking over the toes."
  ],
  "avoid": [
   "Feet right under the bar, which loads the knees and lower back.",
   "Knees caving in.",
   "Bouncing out of the bottom."
  ]
 },
 {
  "id": "smith-hip-thrust",
  "name": "Smith Machine Hip Thrust",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "art": false,
  "setup": [
   "Upper back on a bench, bar padded across the hip crease.",
   "Feet flat, about shoulder width, shins vertical at the top."
  ],
  "exec": [
   "Tuck the chin, drive through the heels and squeeze the glutes to lift the hips level.",
   "Pause at the top, lower under control."
  ],
  "avoid": [
   "Arching the lower back to finish the rep.",
   "Pushing through the toes.",
   "Rushing the top squeeze."
  ]
 },
 {
  "id": "db-pullover",
  "name": "Dumbbell Pullover",
  "group": "Back",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "oneDb": true,
  "art": false,
  "setup": [
   "Lie on a bench holding one dumbbell over the chest with both hands, elbows softly bent.",
   "Feet planted, ribs down."
  ],
  "exec": [
   "Lower the dumbbell back behind the head in an arc until you feel a stretch in the lats.",
   "Pull it back over the chest with the same elbow bend."
  ],
  "avoid": [
   "Bending and straightening the elbows (that turns it into a triceps lift).",
   "Arching the lower back at the bottom.",
   "Going deeper than your shoulders allow."
  ]
 },
 {
  "id": "kb-lateral-raise",
  "name": "Kettlebell Lateral Raise",
  "group": "Shoulders",
  "equip": "Kettlebell",
  "weightType": "dumbbell",
  "art": false,
  "setup": [
   "Stand tall with a kettlebell by each side, handles in a neutral grip.",
   "Slight bend at the elbows, shoulders down."
  ],
  "exec": [
   "Raise the arms out to the sides to shoulder height, leading with the elbows.",
   "Lower slowly; the bell's offset weight makes the way down count."
  ],
  "avoid": [
   "Swinging the body to get the bells up.",
   "Shrugging the shoulders toward the ears.",
   "Raising above shoulder height."
  ]
 },
 {
  "id": "underhand-pulldown",
  "name": "Underhand Lat Pulldown",
  "group": "Back",
  "equip": "Cable",
  "weightType": "cable",
  "art": false,
  "setup": [
   "A lat pulldown with palms facing you, hands about shoulder width.",
   "Thighs under the pads, chest up, slight lean back."
  ],
  "exec": [
   "Pull the bar to the upper chest, driving the elbows down to your sides.",
   "Let it rise under control to a full stretch."
  ],
  "avoid": [
   "Leaning far back and rowing the weight down.",
   "Pulling with the arms only; think elbows down.",
   "Letting the stack crash at the top."
  ]
 },
 {
  "id": "pull-up-strict",
  "name": "Pull-Up",
  "group": "Back",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hang from the bar with palms facing away, hands a little wider than the shoulders.",
   "Ribs down, legs still, shoulders pulled away from the ears."
  ],
  "exec": [
   "Drive the elbows down toward your ribs until the chin clears the bar.",
   "Lower all the way to straight arms under control."
  ],
  "avoid": [
   "Kicking or swinging to get up.",
   "Stopping short of straight arms at the bottom.",
   "Craning the neck to reach the bar."
  ]
 },
 {
  "id": "chin-up",
  "name": "Chin-Up",
  "group": "Back",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hang from the bar with palms facing you, hands about shoulder width.",
   "Brace the abs and set the shoulders down."
  ],
  "exec": [
   "Pull the elbows down and in until the chin clears the bar.",
   "Lower slowly to straight arms."
  ],
  "avoid": [
   "Swinging the legs for momentum.",
   "Shrugging up at the top.",
   "Dropping fast into the bottom."
  ]
 },
 {
  "id": "inverted-row",
  "name": "Inverted Row",
  "group": "Back",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Set a bar at about waist height and hang under it, hands just outside the shoulders.",
   "Heels on the floor, body in one straight line."
  ],
  "exec": [
   "Pull the chest to the bar, squeezing the shoulder blades together.",
   "Lower until the arms are straight. Bend the knees or raise the bar to make it easier."
  ],
  "avoid": [
   "Letting the hips sag.",
   "Reaching for the bar with the chin instead of the chest.",
   "Shrugging toward the ears."
  ]
 },
 {
  "id": "dips",
  "name": "Parallel Bar Dips",
  "group": "Chest",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Support yourself on straight arms, shoulders down, legs crossed behind you.",
   "Lean the chest slightly forward; stay more upright to shift work to the triceps."
  ],
  "exec": [
   "Bend the elbows and lower until the upper arms are about parallel to the floor.",
   "Press back up to straight arms without swinging."
  ],
  "avoid": [
   "Sinking deeper than your shoulders are comfortable with.",
   "Flaring the elbows wide.",
   "Letting the shoulders creep up to the ears."
  ]
 },
 {
  "id": "decline-barbell-press",
  "name": "Decline Barbell Press",
  "group": "Chest",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Lock your legs under the pads before you lie back; a slight decline is enough.",
   "Grip just outside shoulder width, shoulder blades pinched. Use a spotter or safety arms."
  ],
  "exec": [
   "Lower the bar under control to the bottom of the chest.",
   "Press straight up until it is over the shoulders."
  ],
  "avoid": [
   "Bringing the bar down toward the neck.",
   "Bouncing it off the chest.",
   "Unracking heavy weight with no one to help."
  ]
 },
 {
  "id": "sumo-deadlift",
  "name": "Sumo Deadlift",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Stand wide with the toes turned out, shins close to the bar.",
   "Grip inside the knees with straight arms; chest up, back flat, hips close to the bar."
  ],
  "exec": [
   "Push the floor apart and stand up, keeping the bar against the legs.",
   "Finish tall with the glutes squeezed, then lower it along the same path."
  ],
  "avoid": [
   "Knees caving in.",
   "Hips shooting up before the bar moves.",
   "Rounding the lower back."
  ]
 },
 {
  "id": "trap-bar-deadlift",
  "name": "Trap Bar Deadlift",
  "group": "Legs",
  "equip": "Trap bar",
  "weightType": "barbell",
  "setup": [
   "Stand in the middle of the bar, feet about hip width.",
   "Hinge and bend the knees to take the handles; back flat, arms straight, brace."
  ],
  "exec": [
   "Push the floor away until you stand tall.",
   "Send the hips back and lower the bar under control."
  ],
  "avoid": [
   "Rounding the back to reach the handles.",
   "Jerking the bar off the floor.",
   "Leaning back at the top."
  ]
 },
 {
  "id": "db-rdl",
  "name": "Dumbbell Romanian Deadlift",
  "group": "Legs",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Stand tall with a dumbbell in each hand in front of the thighs.",
   "Feet hip width, knees soft, shoulders back."
  ],
  "exec": [
   "Push the hips back and slide the dumbbells down the legs until the hamstrings are stretched.",
   "Drive the hips forward to stand up."
  ],
  "avoid": [
   "Turning it into a squat by bending the knees more.",
   "Letting the dumbbells drift away from the legs.",
   "Rounding the back to go lower."
  ]
 },
 {
  "id": "good-morning",
  "name": "Good Morning",
  "group": "Legs",
  "equip": "Barbell",
  "weightType": "barbell",
  "setup": [
   "Bar across the upper back as for a squat, feet hip width, knees soft.",
   "Start light and brace the abs."
  ],
  "exec": [
   "Push the hips straight back until the chest is close to parallel with the floor.",
   "Drive the hips forward to stand tall."
  ],
  "avoid": [
   "Rounding the back.",
   "Going lower than your hamstrings allow.",
   "Adding weight before the hinge feels solid."
  ]
 },
 {
  "id": "hack-squat",
  "name": "Hack Squat Machine",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Back and hips flat on the pad, shoulders under the supports.",
   "Feet about shoulder width in the middle of the plate; release the safety handles."
  ],
  "exec": [
   "Lower until the thighs are at least parallel to the plate, or as deep as your hips stay on the pad.",
   "Push through the whole foot to just short of locking the knees."
  ],
  "avoid": [
   "Heels lifting off the plate.",
   "Hips curling off the pad at the bottom.",
   "Snapping the knees straight."
  ]
 },
 {
  "id": "kb-swing",
  "name": "Kettlebell Swing",
  "group": "Legs",
  "equip": "Kettlebell",
  "weightType": "machine",
  "setup": [
   "Kettlebell a step in front of you, feet a little wider than the hips.",
   "Hinge at the hips, take the handle with both hands, back flat."
  ],
  "exec": [
   "Hike the bell back between the legs, then snap the hips forward so it floats to chest height.",
   "Let it fall, and hinge only when it reaches your hips."
  ],
  "avoid": [
   "Squatting the bell up instead of hinging.",
   "Lifting it with the arms.",
   "Leaning back at the top."
  ]
 },
 {
  "id": "nordic-curl",
  "name": "Nordic Hamstring Curl",
  "group": "Legs",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Kneel on a pad with the ankles locked down by a partner or a support.",
   "Straight line from knees to head, hands ready in front of you."
  ],
  "exec": [
   "Lower yourself forward as slowly as you can.",
   "Catch yourself with the hands, then push off lightly and pull back up."
  ],
  "avoid": [
   "Bending at the hips to make it easier.",
   "Dropping through the bottom half.",
   "Doing lots of them on day one; they leave you very sore."
  ]
 },
 {
  "id": "seated-calf-raise",
  "name": "Seated Calf Raise",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Balls of the feet on the platform, pads snug just above the knees.",
   "Release the safety and let the heels sink into a stretch."
  ],
  "exec": [
   "Push up onto the toes as high as you can and hold for a beat.",
   "Lower slowly back to the full stretch."
  ],
  "avoid": [
   "Bouncing out of the bottom.",
   "Short half reps.",
   "Rolling onto the outside of the feet."
  ]
 },
 {
  "id": "hip-abduction",
  "name": "Hip Abduction Machine",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Sit with the pads on the outside of the knees, back against the seat.",
   "Hold the handles and brace so the hips stay still."
  ],
  "exec": [
   "Push the knees apart as far as you comfortably can and pause.",
   "Bring them back slowly without letting the stack touch."
  ],
  "avoid": [
   "Throwing the weight open with momentum.",
   "Rocking the upper body.",
   "Letting the stack slam shut."
  ]
 },
 {
  "id": "hip-adduction",
  "name": "Hip Adduction Machine",
  "group": "Legs",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Sit with the pads on the inside of the knees; start at a width that feels comfortable.",
   "Back against the seat, hands on the handles."
  ],
  "exec": [
   "Squeeze the knees together and pause.",
   "Open slowly until you feel a light stretch."
  ],
  "avoid": [
   "Starting too wide and straining the groin.",
   "Letting the weight pull the legs open.",
   "Jerking into each rep."
  ]
 },
 {
  "id": "arnold-press",
  "name": "Arnold Press",
  "group": "Shoulders",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Dumbbells in front of the shoulders, palms facing you, elbows down.",
   "Sit or stand tall with the ribs down."
  ],
  "exec": [
   "Open the elbows out and turn the palms forward as you press overhead.",
   "Reverse the turn on the way down to finish with the palms facing you."
  ],
  "avoid": [
   "Rushing the turn.",
   "Arching the lower back to press.",
   "Going so heavy that the range gets short."
  ]
 },
 {
  "id": "cable-lateral-raise",
  "name": "Cable Lateral Raise",
  "group": "Shoulders",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Pulley at the lowest setting, handle in the hand furthest from it so the cable crosses your body.",
   "Stand tall, elbow slightly bent. With two pulleys you can work both arms at once."
  ],
  "exec": [
   "Raise the arm out to the side to shoulder height, leading with the elbow.",
   "Lower slowly; the cable keeps pulling all the way down."
  ],
  "avoid": [
   "Leaning away to swing the weight up.",
   "Shrugging toward the ear.",
   "Bending the elbow more as you tire."
  ]
 },
 {
  "id": "reverse-pec-deck",
  "name": "Reverse Pec Deck",
  "group": "Shoulders",
  "equip": "Machine",
  "weightType": "machine",
  "setup": [
   "Sit facing the pad with the chest against it.",
   "Set the seat so the handles are at shoulder height; arms nearly straight."
  ],
  "exec": [
   "Sweep the arms out and back until they are in line with the shoulders.",
   "Return slowly without letting the stack touch."
  ],
  "avoid": [
   "Bending the elbows and turning it into a row.",
   "Shrugging the shoulders.",
   "Pushing off the pad with the chest."
  ]
 },
 {
  "id": "concentration-curl",
  "name": "Concentration Curl",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "setup": [
   "Sit with the legs apart and rest the back of the upper arm against the inner thigh.",
   "Let the dumbbell hang with the arm straight."
  ],
  "exec": [
   "Curl it toward the shoulder without moving the upper arm; squeeze.",
   "Lower all the way down, then switch arms after the set."
  ],
  "avoid": [
   "Swinging the body to start the rep.",
   "Letting the elbow slide off the thigh.",
   "Cutting the bottom of the rep short."
  ]
 },
 {
  "id": "farmer-carry",
  "name": "Farmer's Carry",
  "group": "Arms",
  "equip": "Dumbbell",
  "weightType": "dumbbell",
  "metric": "secs",
  "setup": [
   "A heavy dumbbell or kettlebell in each hand, picked up with a flat back.",
   "Stand tall, shoulders back, abs braced."
  ],
  "exec": [
   "Walk with short, steady steps for the set time.",
   "Put the weights down under control with a hinge."
  ],
  "avoid": [
   "Leaning to one side or slouching.",
   "Rushing so the weights swing.",
   "Rounding the back to set them down."
  ]
 },
 {
  "id": "pallof-press",
  "name": "Pallof Press",
  "group": "Core",
  "equip": "Cable",
  "weightType": "cable",
  "setup": [
   "Pulley or band at chest height; stand side-on and hold the handle at the chest with both hands.",
   "Step away until it pulls you sideways. Feet shoulder width, abs braced."
  ],
  "exec": [
   "Press the hands straight out and hold for a second or two without turning.",
   "Bring them back to the chest. Do both sides."
  ],
  "avoid": [
   "Letting the hips or shoulders turn toward the pulley.",
   "Leaning away from the weight.",
   "Holding your breath."
  ]
 },
 {
  "id": "side-plank",
  "name": "Side Plank",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "metric": "secs",
  "setup": [
   "Lie on your side with the elbow under the shoulder and the feet stacked.",
   "Put the lower knee down for an easier version."
  ],
  "exec": [
   "Lift the hips until the body is one straight line and hold.",
   "Keep breathing, then switch sides."
  ],
  "avoid": [
   "Hips sagging toward the floor.",
   "Rolling the chest forward.",
   "Sinking into the bottom shoulder."
  ]
 },
 {
  "id": "hanging-knee-raise",
  "name": "Hanging Knee Raise",
  "group": "Core",
  "equip": "Bodyweight",
  "weightType": "bodyweight",
  "setup": [
   "Hang from a bar with straight arms, shoulders pulled down.",
   "Legs together and still."
  ],
  "exec": [
   "Bring the knees up toward the chest and curl the hips under at the top.",
   "Lower slowly until the legs hang straight."
  ],
  "avoid": [
   "Swinging between reps.",
   "Lifting only the thighs without curling the hips.",
   "Dropping the legs."
  ]
 }
];

/** Cardio (time + distance) and activities (time + intensity). MET: light / moderate / vigorous (Compendium of Physical Activities). */
const ACTIVITIES: readonly Exercise[] = [
 {
  "id": "run",
  "name": "Running",
  "group": "Cardio",
  "equip": "Outdoor",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   7,
   9.8,
   11.5
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "treadmill",
  "name": "Treadmill run",
  "group": "Cardio",
  "equip": "Treadmill",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   7,
   9.8,
   11.5
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "walk",
  "name": "Walking",
  "group": "Cardio",
  "equip": "Outdoor",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   2.8,
   3.5,
   5
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "treadmill-walk",
  "name": "Incline treadmill walk",
  "group": "Cardio",
  "equip": "Treadmill",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   4.5,
   6,
   8
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "hike",
  "name": "Hiking",
  "group": "Cardio",
  "equip": "Outdoor",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   5.3,
   6,
   7.8
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "cycle",
  "name": "Cycling",
  "group": "Cardio",
  "equip": "Bike",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   5.8,
   8,
   10
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "indoor-cycle",
  "name": "Indoor cycling",
  "group": "Cardio",
  "equip": "Stationary bike",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   4.8,
   6.8,
   8.8
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "swim",
  "name": "Swimming",
  "group": "Cardio",
  "equip": "Pool",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   5.8,
   7,
   9.8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "row-erg",
  "name": "Rowing machine",
  "group": "Cardio",
  "equip": "Rower",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   4.8,
   7,
   8.5
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "elliptical",
  "name": "Elliptical",
  "group": "Cardio",
  "equip": "Machine",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   4.6,
   5,
   7
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "stair-climber",
  "name": "Stair climber",
  "group": "Cardio",
  "equip": "Machine",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   5,
   9,
   9.5
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "jump-rope",
  "name": "Jump rope",
  "group": "Cardio",
  "equip": "Rope",
  "weightType": "bodyweight",
  "kind": "cardio",
  "met": [
   8.8,
   11.8,
   12.3
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "yoga-class",
  "name": "Yoga class",
  "group": "Yoga",
  "equip": "Mat",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   2.5,
   3,
   4
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "pilates",
  "name": "Pilates",
  "group": "Mobility",
  "equip": "Mat",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   2.8,
   3,
   4
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "stretching",
  "name": "Stretching & mobility",
  "group": "Mobility",
  "equip": "Mat",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   2.3,
   2.3,
   2.8
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "breathwork",
  "name": "Meditation & breathwork",
  "group": "Pranayama",
  "equip": "None",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   1.3,
   1.3,
   1.5
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "football",
  "name": "Football",
  "group": "Sports",
  "equip": "Ball",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5,
   7,
   10
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "cricket",
  "name": "Cricket",
  "group": "Sports",
  "equip": "Bat & ball",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   4,
   4.8,
   6
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "badminton",
  "name": "Badminton",
  "group": "Sports",
  "equip": "Racket",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   4.5,
   5.5,
   7
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "tennis",
  "name": "Tennis",
  "group": "Sports",
  "equip": "Racket",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5,
   7.3,
   8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "squash",
  "name": "Squash",
  "group": "Sports",
  "equip": "Racket",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   7.3,
   9,
   12
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "basketball",
  "name": "Basketball",
  "group": "Sports",
  "equip": "Ball",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   4.5,
   6.5,
   8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "table-tennis",
  "name": "Table tennis",
  "group": "Sports",
  "equip": "Paddle",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   3,
   4,
   5
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "padel",
  "name": "Padel",
  "group": "Sports",
  "equip": "Racket",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5,
   6,
   7.5
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "hiit",
  "name": "HIIT",
  "group": "Classes",
  "equip": "None",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   6,
   8,
   10
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "circuit",
  "name": "Circuit training",
  "group": "Classes",
  "equip": "Mixed",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   4.3,
   6,
   8
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "wod",
  "name": "CrossFit-style WOD",
  "group": "Classes",
  "equip": "Mixed",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   6,
   8,
   10
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 },
 {
  "id": "boxing",
  "name": "Boxing / kickboxing",
  "group": "Classes",
  "equip": "Gloves",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5.5,
   7.8,
   12.8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "martial-arts",
  "name": "Martial arts",
  "group": "Classes",
  "equip": "None",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5.3,
   7.8,
   10.3
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "dance",
  "name": "Dance",
  "group": "Classes",
  "equip": "None",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   4.5,
   5.5,
   7.8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "zumba",
  "name": "Zumba",
  "group": "Classes",
  "equip": "None",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5.5,
   6.5,
   7.8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "climbing",
  "name": "Climbing / bouldering",
  "group": "Classes",
  "equip": "Wall",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   5.8,
   7.3,
   8
  ],
  "setup": [],
  "exec": [],
  "avoid": [],
  "art": false
 },
 {
  "id": "spin",
  "name": "Spin class",
  "group": "Classes",
  "equip": "Stationary bike",
  "weightType": "bodyweight",
  "kind": "activity",
  "met": [
   6.8,
   8.5,
   11
  ],
  "setup": [],
  "exec": [],
  "avoid": []
 }
];

// What each lift works: main muscles, then helpers (each helper gets half a set on the body map).
const WORKS: Record<string, string> = {
  'bench-press-bb': 'chest / triceps deltoids', 'incline-barbell-press': 'chest deltoids / triceps', 'incline-db-press': 'chest deltoids / triceps',
  'flat-db-press': 'chest / triceps deltoids', 'machine-chest-press': 'chest / triceps deltoids', 'pec-deck': 'chest / deltoids',
  'cable-fly': 'chest / deltoids', 'push-up': 'chest / triceps deltoids abs',
  deadlift: 'lower-back hamstring gluteal / upper-back trapezius forearm quadriceps', 'bb-bent-row': 'upper-back / biceps deltoids lower-back',
  't-bar-row': 'upper-back / biceps deltoids lower-back', 'lat-pulldown': 'upper-back / biceps', 'seated-cable-row': 'upper-back / biceps deltoids',
  'cable-row-close': 'upper-back / biceps', 'single-arm-cable-row': 'upper-back / biceps', 'one-arm-db-row': 'upper-back / biceps deltoids',
  'pull-up': 'upper-back / biceps forearm', 'chest-supported-row': 'upper-back / biceps deltoids', 'straight-arm-pulldown': 'upper-back / triceps',
  'db-shrug': 'trapezius / forearm', 'bb-shrug': 'trapezius / forearm', 'back-extension': 'lower-back / gluteal hamstring',
  'ohp-bb': 'deltoids / triceps trapezius', 'seated-db-press': 'deltoids / triceps', 'machine-shoulder-press': 'deltoids / triceps',
  'lateral-raise': 'deltoids / trapezius', 'db-front-raise': 'deltoids / chest', 'rear-delt-fly': 'deltoids / upper-back trapezius',
  'face-pull': 'deltoids / trapezius upper-back', 'upright-row': 'deltoids trapezius / biceps',
  'back-squat': 'quadriceps gluteal / adductors hamstring lower-back', 'front-squat': 'quadriceps / gluteal abs', 'goblet-squat': 'quadriceps gluteal / abs',
  rdl: 'hamstring gluteal / lower-back forearm', 'leg-press': 'quadriceps gluteal / hamstring', 'bulgarian-split-squat': 'quadriceps gluteal / hamstring adductors',
  'walking-lunge': 'quadriceps gluteal / hamstring calves', 'reverse-lunge': 'quadriceps gluteal / hamstring', 'step-up': 'quadriceps gluteal / hamstring calves',
  'leg-extension': 'quadriceps', 'seated-leg-curl': 'hamstring / calves', 'lying-leg-curl': 'hamstring / calves', 'hip-thrust': 'gluteal / hamstring',
  'glute-bridge': 'gluteal / hamstring', 'calf-raise': 'calves',
  'smith-squat': 'quadriceps gluteal / adductors hamstring', 'smith-hip-thrust': 'gluteal / hamstring', 'db-pullover': 'upper-back / chest triceps',
  'kb-lateral-raise': 'deltoids / trapezius', 'underhand-pulldown': 'upper-back biceps',
  'bb-curl': 'biceps / forearm', 'ez-bar-curl': 'biceps / forearm', 'db-biceps-curl': 'biceps / forearm', 'alt-db-curl': 'biceps / forearm',
  'hammer-curl': 'biceps forearm', 'incline-db-curl': 'biceps / forearm', 'cable-biceps-curl': 'biceps / forearm', 'preacher-curl': 'biceps / forearm',
  'triceps-pushdown': 'triceps', 'rope-pushdown': 'triceps', 'overhead-triceps-ext': 'triceps', 'close-grip-bench': 'triceps chest / deltoids',
  'ez-skull-crusher': 'triceps', 'bench-dips': 'triceps / chest deltoids',
  plank: 'abs / obliques', 'hanging-leg-raise': 'abs / obliques forearm', 'cable-crunch': 'abs / obliques', 'russian-twist': 'obliques / abs',
  'dead-bug': 'abs', 'ab-wheel': 'abs / obliques upper-back',
  'pull-up-strict': 'upper-back / biceps forearm',
  'chin-up': 'upper-back biceps / forearm',
  'inverted-row': 'upper-back / biceps deltoids',
  dips: 'chest triceps / deltoids',
  'decline-barbell-press': 'chest / triceps deltoids',
  'sumo-deadlift': 'gluteal quadriceps adductors / hamstring lower-back trapezius',
  'trap-bar-deadlift': 'quadriceps gluteal hamstring / lower-back trapezius forearm',
  'db-rdl': 'hamstring gluteal / lower-back forearm',
  'good-morning': 'hamstring gluteal / lower-back',
  'hack-squat': 'quadriceps / gluteal hamstring adductors',
  'kb-swing': 'gluteal hamstring / lower-back abs',
  'nordic-curl': 'hamstring / gluteal calves',
  'seated-calf-raise': 'calves',
  'hip-abduction': 'gluteal',
  'hip-adduction': 'adductors',
  'arnold-press': 'deltoids / triceps',
  'cable-lateral-raise': 'deltoids / trapezius',
  'reverse-pec-deck': 'deltoids / upper-back trapezius',
  'concentration-curl': 'biceps / forearm',
  'farmer-carry': 'forearm / trapezius abs',
  'pallof-press': 'obliques abs',
  'side-plank': 'obliques / abs gluteal',
  'hanging-knee-raise': 'abs / obliques forearm',
};
/** Other names people search by. Adapted from MoveKit's exercise database (movekit.com), CC BY 4.0; credited in Settings. */
const ALIASES: Record<string, string> = {
  'bench-press-bb': 'BB bench press, flat bench press',
  'incline-barbell-press': 'incline bench press, incline BB press',
  'incline-db-press': 'incline DB press, incline dumbbell bench press',
  'flat-db-press': 'DB bench press, flat dumbbell press, flat DB press',
  'machine-chest-press': 'machine chest press, seated chest press',
  'pec-deck': 'chest fly machine, butterfly',
  'cable-fly': 'cable crossover, cable flye',
  'push-up': 'pushups, press-ups',
  deadlift: 'BB deadlift',
  'bb-bent-row': 'BB row, barbell row, bent-over row',
  't-bar-row': 'landmine row',
  'lat-pulldown': 'lat pull-down, wide-grip pulldown, cable pulldown',
  'seated-cable-row': 'seated row, low row',
  'cable-row-close': 'close-grip seated row, V-bar row',
  'single-arm-cable-row': 'one-arm cable row',
  'one-arm-db-row': 'one-arm dumbbell row, DB row, bent-over dumbbell row',
  'pull-up': 'assisted pullups, assisted pull-ups, Gravitron',
  'chest-supported-row': 'incline dumbbell row, chest-supported DB row, seal row',
  'straight-arm-pulldown': 'straight-arm lat pulldown, cable lat pullover',
  'db-shrug': 'DB shrugs, dumbbell shrugs',
  'bb-shrug': 'BB shrugs, barbell shrugs',
  'back-extension': 'hyperextension, hyper extension, Roman chair',
  'ohp-bb': 'OHP, military press, BB shoulder press, barbell shoulder press',
  'seated-db-press': 'DB shoulder press, dumbbell overhead press, seated dumbbell press, DB OHP',
  'machine-shoulder-press': 'shoulder press machine, machine overhead press',
  'lateral-raise': 'DB lateral raise, side raise, side lateral raise, side delt raise',
  'db-front-raise': 'DB front raise, front delt raise',
  'rear-delt-fly': 'rear delt raise, bent-over reverse fly, reverse flye, DB rear delt fly',
  'face-pull': 'rope face pull, cable face pull',
  'upright-row': 'straight-bar upright row',
  'back-squat': 'BB squat, barbell squat',
  'front-squat': 'BB front squat, barbell front squat',
  'goblet-squat': 'DB goblet squat, kettlebell goblet squat, KB goblet squat',
  rdl: 'RDL, barbell RDL, BB Romanian deadlift, stiff-leg deadlift',
  'leg-press': '45-degree leg press',
  'bulgarian-split-squat': 'BSS, RFESS, rear-foot-elevated split squat',
  'walking-lunge': 'walking lunges, DB walking lunge',
  'reverse-lunge': 'step-back lunge, backward lunge, reverse lunges',
  'step-up': 'step-ups, box step-up, DB step-up',
  'leg-extension': 'quad extension, knee extension',
  'seated-leg-curl': 'seated hamstring curl',
  'lying-leg-curl': 'lying hamstring curl, prone leg curl',
  'hip-thrust': 'BB hip thrust, barbell glute thrust',
  'glute-bridge': 'hip bridge',
  'calf-raise': 'machine calf raise, calf raises',
  'bb-curl': 'BB curl, barbell bicep curl, straight-bar curl',
  'ez-bar-curl': 'EZ curl, EZ-bar bicep curl',
  'db-biceps-curl': 'DB curl, dumbbell curl, dumbbell bicep curl',
  'alt-db-curl': 'alternating DB curl, alternate bicep curl',
  'hammer-curl': 'DB hammer curl, neutral-grip curl',
  'incline-db-curl': 'incline DB curl, incline bicep curl',
  'cable-biceps-curl': 'cable curl, cable bicep curl',
  'preacher-curl': 'EZ-bar preacher curl, Scott curl',
  'triceps-pushdown': 'cable tricep pushdown, bar pushdown, press-down',
  'rope-pushdown': 'rope tricep pushdown, cable rope pushdown',
  'overhead-triceps-ext': 'overhead tricep extension, rope overhead extension, French press',
  'close-grip-bench': 'CGBP, close-grip barbell press',
  'ez-skull-crusher': 'skullcrushers, lying triceps extension, lying tricep extension',
  'bench-dips': 'tricep dips, triceps dips',
  plank: 'forearm plank, front plank',
  'hanging-leg-raise': 'straight-leg hanging raise, HLR',
  'cable-crunch': 'kneeling cable crunch, rope crunch',
  'russian-twist': 'seated oblique twist',
  'dead-bug': 'deadbugs',
  'ab-wheel': 'ab roller, ab rollout',
  'smith-squat': 'Smith squat',
  'smith-hip-thrust': 'Smith hip thrust',
  'db-pullover': 'DB pullover',
  'kb-lateral-raise': 'KB lateral raise, kettlebell side raise',
  'underhand-pulldown': 'reverse-grip lat pulldown, supinated pulldown, close-grip pulldown',
  'pull-up-strict': 'pullups, pull-ups, overhand pull-up',
  'chin-up': 'chinups, chin-ups, underhand pull-up',
  'inverted-row': 'bodyweight row, Australian pull-up',
  dips: 'chest dips, bar dips, parallel dips, tricep dips, triceps dips',
  'decline-barbell-press': 'decline bench press, decline BB press',
  'sumo-deadlift': 'sumo DL, barbell sumo deadlift',
  'trap-bar-deadlift': 'hex bar deadlift, trap bar DL',
  'db-rdl': 'DB RDL, dumbbell RDL, DB Romanian deadlift',
  'good-morning': 'good mornings, barbell good morning',
  'hack-squat': 'machine hack squat, sled hack squat',
  'kb-swing': 'KB swing, Russian swing',
  'nordic-curl': 'Nordic curl, Nordics, Russian leg curl',
  'seated-calf-raise': 'calf raises, soleus raise',
  'hip-abduction': 'abductor machine, hip abductor, outer thigh machine',
  'hip-adduction': 'adductor machine, hip adductor, inner thigh machine',
  'arnold-press': 'DB Arnold press, dumbbell Arnold press',
  'cable-lateral-raise': 'cable side raise, cable side lateral',
  'reverse-pec-deck': 'rear delt machine, reverse fly machine, rear delt fly machine',
  'concentration-curl': 'DB concentration curl, seated concentration curl',
  'farmer-carry': "farmer's walk, farmers walk, loaded carry",
  'pallof-press': 'anti-rotation press, cable Pallof press',
  'side-plank': 'forearm side plank, side bridge',
  'hanging-knee-raise': 'knee raises, hanging knee tuck',
};
const works = (w: string): Muscles => {
  const [main, help = ''] = w.split(' / ');
  return { main: main.split(' ') as Muscle[], help: (help ? help.split(' ') : []) as Muscle[] };
};

export const BUILT_IN: readonly Exercise[] = [...STRENGTH.map((e) => ({ ...e, muscles: works(WORKS[e.id]), aliases: ALIASES[e.id] })), ...ACTIVITIES, ...YOGA];

/**
 * Ready-made templates (built in like the library, never stored). Editing or renaming one saves your own copy under
 * the same id, which then replaces it. Set counts are left out: 3 for a new exercise, else as many as last time.
 */
const starter = (id: string, name: string, ids: (string | TemplateExercise)[]): Template =>
  ({ id: `starter-${id}`, profileId: '', name, exercises: ids.map((e) => (typeof e === 'string' ? { exerciseId: e } : e)), updatedAt: 0, starter: true });
/** One slot with its set count; `alt`: the either-or option; `group`: a superset number. */
const x = (exerciseId: string, sets: number, alt?: string, group?: number): TemplateExercise =>
  ({ exerciseId, sets, ...(alt ? { alt } : {}), ...(group ? { group } : {}) });
export const STARTERS: readonly Template[] = [
  starter('full-body', 'Full body', ['goblet-squat', 'flat-db-press', 'lat-pulldown', 'seated-db-press', 'rdl', 'plank']),
  starter('full-body-b', 'Full body B', ['leg-press', 'incline-db-press', 'seated-cable-row', 'lateral-raise', 'hip-thrust', 'dead-bug']),
  starter('upper', 'Upper body', ['bench-press-bb', 'bb-bent-row', 'seated-db-press', 'lat-pulldown', 'bb-curl', 'triceps-pushdown']),
  starter('lower', 'Lower body', ['back-squat', 'rdl', 'leg-press', 'lying-leg-curl', 'calf-raise', 'hanging-leg-raise']),
  starter('push', 'Push', ['bench-press-bb', 'ohp-bb', 'incline-db-press', 'lateral-raise', 'triceps-pushdown']),
  starter('pull', 'Pull', ['pull-up', 'bb-bent-row', 'seated-cable-row', 'face-pull', 'bb-curl', 'hammer-curl']),
  starter('legs', 'Legs', ['back-squat', 'rdl', 'leg-press', 'walking-lunge', 'lying-leg-curl', 'calf-raise']),
  starter('chest', 'Chest', ['bench-press-bb', 'incline-db-press', 'machine-chest-press', 'cable-fly', 'push-up']),
  starter('back', 'Back', ['lat-pulldown', 'bb-bent-row', 'seated-cable-row', 'one-arm-db-row', 'straight-arm-pulldown']),
  starter('shoulders', 'Shoulders', ['ohp-bb', 'seated-db-press', 'lateral-raise', 'rear-delt-fly', 'face-pull', 'db-shrug']),
  starter('arms', 'Arms', ['ez-bar-curl', 'close-grip-bench', 'hammer-curl', 'rope-pushdown', 'incline-db-curl', 'overhead-triceps-ext']),
  starter('glutes', 'Glutes', ['hip-thrust', 'rdl', 'bulgarian-split-squat', 'seated-leg-curl', 'glute-bridge']),
  starter('core', 'Core', ['plank', 'hanging-leg-raise', 'cable-crunch', 'dead-bug', 'russian-twist']),
  starter('upper-a', 'Upper A', [x('bench-press-bb', 4), x('bb-bent-row', 4), x('ohp-bb', 3), x('lat-pulldown', 3, 'db-pullover'),
    x('lateral-raise', 3, 'kb-lateral-raise'), x('rope-pushdown', 3, 'triceps-pushdown', 1), x('db-biceps-curl', 3, 'cable-biceps-curl', 1)]),
  starter('lower-a', 'Lower A', [x('smith-squat', 4), x('smith-hip-thrust', 3), x('leg-press', 3), x('seated-leg-curl', 3), x('calf-raise', 3), x('plank', 3)]),
  starter('upper-b', 'Upper B', [x('incline-barbell-press', 3), x('t-bar-row', 3, 'underhand-pulldown'), x('flat-db-press', 3, 'cable-fly'),
    x('seated-cable-row', 3, 'one-arm-db-row'), x('face-pull', 3), x('close-grip-bench', 3, 'overhead-triceps-ext', 1), x('hammer-curl', 3, 'bb-curl', 1)]),
  starter('lower-b', 'Lower B', [x('leg-press', 4), x('step-up', 3), x('back-extension', 3), x('leg-extension', 3), x('seated-leg-curl', 3), x('cable-crunch', 3)]),
  starter('yoga', 'Morning yoga', ['surya-namaskar', 'tadasana', 'vrksasana', 'trikonasana', 'adho-mukha-svanasana', 'bhujangasana', 'setu-bandhasana', 'paschimottanasana', 'balasana', 'anulom-vilom', 'shavasana']),
];

/** Ready-made plans: templates done in turn, one per session. The next one is whichever follows the last you did. */
export interface Plan { id: string; name: string; days: string; about: string; templates: string[] }
export const PLANS: readonly Plan[] = [
  { id: 'full-body-3', name: 'Full body, 3 days', days: '3 days a week', about: 'New to lifting or short on time: the whole body each session, alternating A and B.', templates: ['starter-full-body', 'starter-full-body-b'] },
  { id: 'upper-lower-4', name: 'Upper / Lower', days: '4 days a week', about: 'Each half of the body twice a week, with room to push the weights up.', templates: ['starter-upper', 'starter-lower'] },
  { id: 'upper-lower-ab', name: 'Upper / Lower A-B', days: '4 days a week', about: 'Built for a lean phase: keep your muscle while you cut. Four different sessions, and some lifts let you pick one of two.', templates: ['starter-upper-a', 'starter-lower-a', 'starter-upper-b', 'starter-lower-b'] },
  { id: 'ppl', name: 'Push Pull Legs', days: '3 or 6 days a week', about: 'Pushing muscles, then pulling, then legs. Run it once or twice a week.', templates: ['starter-push', 'starter-pull', 'starter-legs'] },
];
