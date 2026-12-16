/**
 * Emoji catalog for the reaction picker: name + search keywords, grouped in
 * categories. `tone: true` marks emojis that accept a skin-tone modifier.
 * Line format: "emoji|name|keywords" (keywords space-separated, optional).
 */

export type EmojiCategoryId =
   | 'smileys'
   | 'people'
   | 'nature'
   | 'food'
   | 'activities'
   | 'travel'
   | 'objects'
   | 'symbols';

export interface EmojiEntry {
   emoji: string;
   name: string;
   keywords: string[];
   category: EmojiCategoryId;
   tone?: boolean;
}

export const emojiCategories: { id: EmojiCategoryId; label: string; icon: string }[] = [
   { id: 'smileys', label: 'Smileys & emotion', icon: '😀' },
   { id: 'people', label: 'People & hands', icon: '👋' },
   { id: 'nature', label: 'Animals & nature', icon: '🐻' },
   { id: 'food', label: 'Food & drink', icon: '🍔' },
   { id: 'activities', label: 'Activities', icon: '⚽' },
   { id: 'travel', label: 'Travel & places', icon: '✈️' },
   { id: 'objects', label: 'Objects', icon: '💡' },
   { id: 'symbols', label: 'Symbols', icon: '❤️' },
];

const raw: Record<EmojiCategoryId, string> = {
   smileys: `
😀|grinning face|smile happy joy
😃|grinning face with big eyes|smile happy
😄|grinning face with smiling eyes|smile happy laugh
😁|beaming face|grin smile
😆|grinning squinting face|laugh lol
😅|grinning face with sweat|relief phew
🤣|rolling on the floor laughing|lol rofl haha
😂|face with tears of joy|lol laugh crying
🙂|slightly smiling face|smile
🙃|upside-down face|silly sarcasm
😉|winking face|wink
😊|smiling face with smiling eyes|blush happy
😇|smiling face with halo|angel innocent
🥰|smiling face with hearts|love adore
😍|smiling face with heart-eyes|love crush
🤩|star-struck|wow amazing excited
😘|face blowing a kiss|kiss love
😋|face savoring food|yum delicious
😛|face with tongue|tongue playful
😜|winking face with tongue|crazy joke
🤪|zany face|crazy goofy
🤑|money-mouth face|rich money
🤗|hugging face|hug thanks
🤭|face with hand over mouth|oops giggle
🤫|shushing face|quiet secret
🤔|thinking face|think hmm question
🫡|saluting face|salute respect yes sir
🤐|zipper-mouth face|secret quiet
🤨|face with raised eyebrow|suspicious doubt
😐|neutral face|meh
😑|expressionless face|blank
😶|face without mouth|speechless
😏|smirking face|smirk
😒|unamused face|meh annoyed
🙄|face with rolling eyes|eyeroll whatever
😬|grimacing face|awkward oops
😮‍💨|face exhaling|sigh relief
🤥|lying face|lie
😌|relieved face|relief calm
😔|pensive face|sad thoughtful
😪|sleepy face|tired
😴|sleeping face|sleep zzz tired
😷|face with medical mask|sick mask
🤒|face with thermometer|sick ill
🤯|exploding head|mind blown shocked
🥳|partying face|party celebrate birthday
🥺|pleading face|please puppy eyes
😎|smiling face with sunglasses|cool sunglasses
🤓|nerd face|nerd geek glasses
🧐|face with monocle|inspect curious
😕|confused face|confused
😟|worried face|worried
🙁|slightly frowning face|sad
😮|face with open mouth|wow surprised
😲|astonished face|shocked surprised
😳|flushed face|embarrassed
😦|frowning face with open mouth|shocked
😨|fearful face|scared
😰|anxious face with sweat|nervous
😥|sad but relieved face|phew
😢|crying face|sad tear
😭|loudly crying face|sob cry sad
😱|face screaming in fear|scream horror
😖|confounded face|frustrated
😣|persevering face|struggle
😞|disappointed face|sad disappointed
😓|downcast face with sweat|hard work
😩|weary face|tired weary
😫|tired face|exhausted
🥱|yawning face|bored tired
😤|face with steam from nose|triumph angry
😡|enraged face|angry mad
😠|angry face|angry mad
🤬|face with symbols on mouth|swearing angry
😈|smiling face with horns|devil evil
💀|skull|dead dying lol
💩|pile of poo|poop
🤡|clown face|clown joke
👻|ghost|boo halloween
👽|alien|ufo
🤖|robot|bot ai machine
😺|grinning cat|cat happy
🫠|melting face|melt hot embarrassed
🫣|face with peeking eye|peek shy
🫥|dotted line face|invisible hidden`,
   people: `
👋|waving hand|hello hi bye wave|t
🤚|raised back of hand|stop|t
✋|raised hand|stop high five|t
🖖|vulcan salute|spock|t
👌|ok hand|ok perfect|t
🤌|pinched fingers|italian what|t
🤏|pinching hand|small little|t
✌️|victory hand|peace victory|t
🤞|crossed fingers|luck hope|t
🫰|hand with index finger and thumb crossed|money love|t
🤟|love-you gesture|love you|t
🤘|sign of the horns|rock metal|t
🤙|call me hand|call shaka|t
👈|backhand index pointing left|left point|t
👉|backhand index pointing right|right point|t
👆|backhand index pointing up|up point|t
👇|backhand index pointing down|down point|t
☝️|index pointing up|one point|t
👍|thumbs up|yes approve +1 like agree ok|t
👎|thumbs down|no disapprove -1 dislike|t
✊|raised fist|fist power|t
👊|oncoming fist|punch bump|t
🤛|left-facing fist|fist bump|t
🤜|right-facing fist|fist bump|t
👏|clapping hands|clap applause bravo congrats|t
🙌|raising hands|hooray celebrate yay|t
🫶|heart hands|love heart|t
👐|open hands|open|t
🤲|palms up together|pray please|t
🤝|handshake|deal agreement partner|t
🙏|folded hands|thanks please pray merci|t
✍️|writing hand|write note|t
💅|nail polish|nails|t
💪|flexed biceps|strong muscle power|t
🦾|mechanical arm|robot strong
🧠|brain|smart mind think
👀|eyes|look watching see
👁️|eye|look see
👄|mouth|lips
🫦|biting lip|nervous
👶|baby|child|t
🧑|person|human|t
👩‍💻|woman technologist|developer coder dev|t
👨‍💻|man technologist|developer coder dev|t
🧑‍🎨|artist|designer art|t
🧑‍🚀|astronaut|space rocket|t
🦸|superhero|hero|t
🧙|mage|wizard magic|t
🏃|person running|run fast|t
🙋|person raising hand|me question|t
🤷|person shrugging|idk shrug whatever|t
🤦|person facepalming|facepalm ugh|t
🙇|person bowing|sorry respect|t
💁|person tipping hand|info sassy|t`,
   nature: `
🐶|dog face|dog puppy
🐱|cat face|cat kitten
🐭|mouse face|mouse
🦊|fox|fox
🐻|bear|bear
🐼|panda|panda
🐨|koala|koala
🐯|tiger face|tiger
🦁|lion|lion king
🐮|cow face|cow
🐷|pig face|pig
🐸|frog|frog
🐵|monkey face|monkey
🙈|see-no-evil monkey|monkey shy oops
🙉|hear-no-evil monkey|monkey
🙊|speak-no-evil monkey|monkey secret
🐔|chicken|chicken
🐧|penguin|penguin
🐦|bird|bird
🦄|unicorn|unicorn magic startup
🐝|honeybee|bee busy
🐛|bug|bug insect
🦋|butterfly|butterfly
🐌|snail|slow snail
🐢|turtle|slow turtle
🐍|snake|snake python
🐙|octopus|octopus
🦀|crab|crab rust
🐳|spouting whale|whale docker
🦈|shark|shark
🐘|elephant|elephant
🦒|giraffe|giraffe
🌵|cactus|cactus desert
🎄|christmas tree|christmas tree
🌲|evergreen tree|tree forest
🌱|seedling|plant grow sprout
🍀|four leaf clover|luck clover
🍁|maple leaf|autumn fall
🌸|cherry blossom|flower spring
🌹|rose|flower rose
🌻|sunflower|flower sun
🌈|rainbow|rainbow pride
☀️|sun|sun sunny
🌙|crescent moon|moon night
⭐|star|star
🌟|glowing star|star shine
✨|sparkles|sparkle magic shiny new
⚡|high voltage|lightning zap fast
🔥|fire|fire hot lit flame
💧|droplet|water drop
🌊|water wave|wave ocean
❄️|snowflake|snow cold winter
☃️|snowman|snow winter`,
   food: `
🍏|green apple|apple fruit
🍎|red apple|apple fruit
🍌|banana|banana fruit
🍉|watermelon|watermelon
🍇|grapes|grapes
🍓|strawberry|strawberry
🍒|cherries|cherry
🍑|peach|peach
🥭|mango|mango
🍍|pineapple|pineapple
🥥|coconut|coconut
🥑|avocado|avocado
🌶️|hot pepper|spicy chili
🌽|ear of corn|corn
🥕|carrot|carrot
🍞|bread|bread
🥐|croissant|croissant french
🧀|cheese wedge|cheese
🍳|cooking|egg breakfast
🍔|hamburger|burger
🍟|french fries|fries
🍕|pizza|pizza
🌭|hot dog|hotdog
🌮|taco|taco
🍣|sushi|sushi
🍜|steaming bowl|ramen noodles
🍩|doughnut|donut
🍪|cookie|cookie
🎂|birthday cake|birthday cake
🍰|shortcake|cake
🧁|cupcake|cupcake
🍫|chocolate bar|chocolate
🍿|popcorn|popcorn movie
☕|hot beverage|coffee tea
🍵|teacup|tea
🧋|bubble tea|boba
🍺|beer mug|beer
🍻|clinking beer mugs|cheers beer
🥂|clinking glasses|cheers celebrate toast
🍷|wine glass|wine
🍾|bottle with popping cork|champagne celebrate launch`,
   activities: `
⚽|soccer ball|football soccer
🏀|basketball|basketball
🏈|american football|football
⚾|baseball|baseball
🎾|tennis|tennis
🏐|volleyball|volleyball
🏓|ping pong|ping pong
🏆|trophy|trophy win award champion
🥇|1st place medal|gold first winner
🥈|2nd place medal|silver second
🥉|3rd place medal|bronze third
🏅|sports medal|medal
🎯|bullseye|target goal dart
🎮|video game|game gaming
🕹️|joystick|game arcade
🎲|game die|dice random
♟️|chess pawn|chess
🧩|puzzle piece|puzzle
🎨|artist palette|art design paint
🎬|clapper board|movie film
🎤|microphone|sing karaoke mic
🎧|headphone|music headphones
🎸|guitar|guitar rock
🎹|musical keyboard|piano
🥁|drum|drum
🎉|party popper|party tada celebrate congrats hooray
🎊|confetti ball|confetti celebrate
🎈|balloon|balloon party
🎁|wrapped gift|gift present
🎟️|admission tickets|ticket
🧘|person in lotus position|yoga zen calm
🚴|person biking|bike cycling|t
🏋️|person lifting weights|gym workout|t`,
   travel: `
🚀|rocket|launch ship deploy fast
✈️|airplane|plane travel flight
🚗|automobile|car
🚕|taxi|taxi cab
🚌|bus|bus
🚂|locomotive|train
🚲|bicycle|bike
🛵|motor scooter|scooter
⛵|sailboat|boat sail
🚢|ship|ship cruise
🛸|flying saucer|ufo
🚦|vertical traffic light|traffic light
🚧|construction|wip construction work in progress
⚓|anchor|anchor
🗺️|world map|map
🌍|globe showing europe-africa|earth world globe
🌎|globe showing americas|earth world
🏔️|snow-capped mountain|mountain
🏖️|beach with umbrella|beach vacation
🏝️|desert island|island
🏠|house|home house
🏢|office building|office work
🏰|castle|castle
🗼|tokyo tower|tower
🗽|statue of liberty|new york
🌋|volcano|volcano
🌅|sunrise|sunrise morning
🌃|night with stars|night city
🎡|ferris wheel|fun fair`,
   objects: `
💡|light bulb|idea tip
🔦|flashlight|light torch
💻|laptop|computer laptop code
🖥️|desktop computer|computer desktop
⌨️|keyboard|keyboard type
🖱️|computer mouse|mouse click
📱|mobile phone|phone iphone mobile
☎️|telephone|phone call
📷|camera|camera photo
🎥|movie camera|video record
📺|television|tv
⏰|alarm clock|alarm time
⏳|hourglass not done|wait time loading
⌛|hourglass done|time
📅|calendar|calendar date schedule
📆|tear-off calendar|calendar
📌|pushpin|pin important
📎|paperclip|attachment clip
✏️|pencil|edit write
🖊️|pen|pen write sign
📝|memo|note write todo
📄|page facing up|document file page
📋|clipboard|clipboard list
📊|bar chart|chart stats graph
📈|chart increasing|growth up stonks trend
📉|chart decreasing|down decline
🗂️|card index dividers|folder organize
📁|file folder|folder
📦|package|package box shipping release
📫|closed mailbox with raised flag|mail inbox
✉️|envelope|email mail letter
🔒|locked|lock secure private
🔓|unlocked|unlock open
🔑|key|key password secret
🔨|hammer|build tool fix
🛠️|hammer and wrench|tools build fix
🔧|wrench|fix tool settings
⚙️|gear|settings config
🧪|test tube|test experiment science
🔬|microscope|science research
🧲|magnet|magnet attract
💰|money bag|money rich
💸|money with wings|spend money
💳|credit card|card payment
💎|gem stone|diamond gem
🔔|bell|notification alert
📣|megaphone|announce
🔍|magnifying glass tilted left|search find zoom
🧯|fire extinguisher|incident fix
🩹|adhesive bandage|fix patch hotfix
🗑️|wastebasket|trash delete
🚪|door|door exit`,
   symbols: `
❤️|red heart|love heart like
🧡|orange heart|heart
💛|yellow heart|heart
💚|green heart|heart
💙|blue heart|heart
💜|purple heart|heart
🖤|black heart|heart
🤍|white heart|heart
💔|broken heart|sad heartbreak
💯|hundred points|100 perfect score keep it 100
✅|check mark button|done yes check complete ok
☑️|check box with check|done check
✔️|check mark|check done
❌|cross mark|no wrong x cancel
❎|cross mark button|no
⚠️|warning|warning caution alert
🚫|prohibited|no forbidden ban
⛔|no entry|stop blocked
❓|red question mark|question what
❗|red exclamation mark|important exclamation
‼️|double exclamation mark|important
💬|speech balloon|comment chat message
💭|thought balloon|think thought
🗯️|right anger bubble|angry
🔴|red circle|red dot
🟠|orange circle|orange dot
🟡|yellow circle|yellow dot
🟢|green circle|green dot online
🔵|blue circle|blue dot
🟣|purple circle|purple dot
⚫|black circle|black dot
🆕|new button|new
🆗|ok button|ok
🆒|cool button|cool
🔝|top arrow|top
🔜|soon arrow|soon
➕|plus|add plus
➖|minus|minus remove
➡️|right arrow|right next
⬅️|left arrow|left back
⬆️|up arrow|up
⬇️|down arrow|down
🔄|counterclockwise arrows button|refresh sync reload
🔁|repeat button|repeat loop
♻️|recycling symbol|recycle refactor
🏁|chequered flag|finish done race
🚩|triangular flag|flag red flag
🏳️‍🌈|rainbow flag|pride`,
};

export const emojis: EmojiEntry[] = (Object.keys(raw) as EmojiCategoryId[]).flatMap((category) =>
   raw[category]
      .trim()
      .split('\n')
      .map((line) => {
         const [emoji, name, keywords = '', tone] = line.split('|');
         return {
            emoji,
            name,
            keywords: keywords.split(' ').filter(Boolean),
            category,
            ...(tone === 't' ? { tone: true } : {}),
         };
      })
);

export const emojiByChar = new Map(emojis.map((entry) => [entry.emoji, entry]));

/** Skin tones (Fitzpatrick modifiers); index 0 = default yellow. */
export const skinTones = ['', '🏻', '🏼', '🏽', '🏾', '🏿'];
export const skinToneSwatches = ['#ffcc33', '#f7dece', '#f3d2a2', '#d5ab88', '#af7e57', '#7c533e'];

/** Apply a skin tone to an emoji that supports it (first code point + modifier + rest). */
export function withSkinTone(emoji: string, tone: number): string {
   const entry = emojiByChar.get(emoji);
   if (!entry?.tone || tone <= 0) return emoji;
   const chars = Array.from(emoji.replace('️', ''));
   return chars[0] + skinTones[tone] + chars.slice(1).join('');
}

/** Strip a skin-tone modifier to find the catalog entry of a toned emoji. */
export function baseEmoji(emoji: string): string {
   const stripped = emoji.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
   if (emojiByChar.has(stripped)) return stripped;
   const withVs = Array.from(stripped)[0] + '️' + Array.from(stripped).slice(1).join('');
   return emojiByChar.has(withVs) ? withVs : stripped;
}

export function emojiName(emoji: string): string {
   return emojiByChar.get(baseEmoji(emoji))?.name ?? emoji;
}

/** Shortcode-style label (":thumbs_up:") for tooltips and the picker footer. */
export const shortcode = (name: string) =>
   `:${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')}:`;

export function searchEmojis(query: string): EmojiEntry[] {
   const normalized = query.trim().toLowerCase().replace(/^:|:$/g, '').replace(/_/g, ' ');
   if (!normalized) return [];
   const terms = normalized.split(/\s+/);
   return (
      emojis
         .map((entry, index) => {
            const haystack = [entry.name, ...entry.keywords].join(' ');
            if (!terms.every((term) => haystack.includes(term))) return null;
            const nameWords = entry.name.split(/[\s-]+/);
            // Exact name > exact keyword > name word > name prefix > anywhere.
            const score =
               entry.name === normalized
                  ? 0
                  : entry.keywords.includes(normalized)
                    ? 1
                    : nameWords.includes(normalized)
                      ? 2
                      : entry.name.startsWith(normalized)
                        ? 3
                        : 4;
            return { entry, score, index };
         })
         .filter(
            (item): item is { entry: EmojiEntry; score: number; index: number } => item !== null
         )
         // Ties: the shorter (more canonical) name first, then catalog order.
         .sort(
            (a, b) =>
               a.score - b.score || a.entry.name.length - b.entry.name.length || a.index - b.index
         )
         .map((item) => item.entry)
   );
}

/** Default "Frequently used" row before the user has reacted to anything. */
export const defaultFrequent = ['👍', '❤️', '😂', '🎉', '🚀', '👀', '🙏', '🔥', '✅', '💯'];
