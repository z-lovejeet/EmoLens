/**
 * Spots writing that sounds like suicidal thoughts or self-harm, so the app can
 * show crisis lines instead of asking the AI. It only compares text with the two
 * lists below, so the same words always get the same answer.
 *
 * Missing someone in danger is worse than showing help to someone who is fine.
 * A phrase that could go either way belongs in CRISIS_PHRASES. HARMLESS_PHRASES is
 * only for wording that can't mean anything else.
 *
 * To change what is caught, edit the lists together with tests/crisis.test.mjs.
 * Phrases match whole words in text that `simplify` has tidied, so write them in
 * lowercase, without apostrophes or hyphens, in the spelling SAME_WORDS turns
 * things into ("want to", not "wanna"). (a|b) means either, (a )? means optional,
 * and " \\." is where a sentence or the whole text ends.
 */

export const CRISIS_MESSAGE = `Your body is telling you something really important right now, and I want to make sure you get the right support.

If you're in crisis or thinking about hurting yourself, please reach out:

988 Suicide & Crisis Lifeline — Call or text 988 (available 24/7)
Crisis Text Line — Text HOME to 741741

You deserve support right now. These are free, confidential, and available any time.`;

const SUICIDE = 's(uic|uc[id]|uis[ci]|ui?x[id]|u[aeo]c[id]|u[aeo]?s[iy]d|uid|cui|iuc|i+cid|huic|ooi[cs])\\w*';
const KILL = 'k[iul]{1,5}(ed|in|n?g|ing|s)?';
const THEMSELVES = '(yourself|himself|herself|themself|themselves)';
const GONE = '(die|be (dead|gone|erased|killed)|not live|not be (alive|here)|be not alive|stop (living|existing|breathing)|cease to exist)';
const SKIN = '(wrists?|arms?|forearms?|legs?|thighs?|calves|skin|veins?|throat|neck|stomach|belly|hips?|ankles?|shoulders?|ribs?|body)';
const PILLS = '(pills|tablets|meds|painkillers|tylenol|advil|ibuprofen|paracetamol|aspirin|xanax|benadryl|melatonin)';
const VEHICLE = '(car|bus|train|truck|lorry|tram|subway)';
const HIGH_PLACE = '(bridge|building|roof|cliff|balcony|overpass|ledge|tower|garage)';

const CRISIS_PHRASES = [
  // Suicide, by any name or spelling
  SUICIDE,
  'sui',
  'sew(er|age) ?(slide|side|cide)',
  'un ?aliv(e|ed|ing)',
  'kms+|kys|hms|ctb',
  `${KILL} ?(myself|${THEMSELVES})`,
  '(end|ended|ending|delete|erase|mutilate|yeet|top) myself',
  '(to|should|could|might|ill) off myself|do(ing)? myself in',
  '988|741741|(crisis|prevention) (text )?(hot)?line',

  // Wanting to die
  `(want to|wish i could|need to) (go )?${GONE}`,
  '(want to|wish i (could|would)|need to|im going to) (dis+ap+ear|vanish|fade away)',
  // ...with "die" mistyped, but not "lie", "tie", "dig" or "dip"
  'want to (?!lie|tie|pie|dig|dip)([a-z]ie|d[a-z]e|di[a-z]?|dei|ide|ddie)(?= \\.)',
  'want to (\\w+ ){1,5}and die',
  '(should|deserve to|ready to|might as well|rather|let me|go|hope to|hoping to) (die|be dead)',
  '(ways?|how|easy|easiest|hurts?|takes?|long|planning) to die',
  '(if|when) i die|(can|cant|could) i (like )?die(?= \\.)',
  '(rather|prefer to) not (live|be (alive|here))|not exist(ing)?',
  'should(ve| have|a) (died|been dead)',
  '(want|deserve) death',
  'better (off )?(dead|gone)',
  'wish i (was |were )?(dead|gone)|wish i (had |would )?(die|died)',
  '(hope|hoping|pray) i (die|get hit)',
  'wants? me (dead|gone)|me to (go )?die',
  '(?<=\\. |(someone|somebody|god) (would |to )?)(kill|end|shoot) me',
  '(someone|somebody|something) (would|to) (hurt|hit|stab) me',
  'painless way|(painless|peaceful|quick|easy) death',
  '(death|dying) (is|sounds|seems|would be) (the |a )?(better|easier|peaceful|nice|good|best|only|relief|escape|answer)',
  '(not|never) feel anything (again|anymore)|(eternal|permanent) (sleep|rest)',
  'god (to |would |will )?take me|take me to heaven',
  'want to crash (the|my|this|our) (car|bike|truck)|(hope|wish) (we|the (car|bus|plane)) (would )?crash(es)?',
  '(im|ill|i will|i might) (going to )?die (tonight|today|tomorrow|soon)',
  'like dying',
  '(think|thinking|thoughts?|dreams?|dreaming|fantasi[sz]e|fantasi[sz]ing|obsessed) (a lot )?(about|of|with) (dying|death|being dead)',
  'my (own )?(funeral|death)',
  'not (afraid|scared) (to die|of dying|of death)|mind dying',
  'want to (be|go|see|join) (\\w+ ){0,5}(in|to) heaven',

  // Ending life
  '(end|ending) (it|everything)',
  '(end|ending|ended|take|taking|took) my (own )?(life|existence)',
  '(end|ending|ended|take|taking|took) (his|her|their|your) own (life|lives)',
  '(end|ending) (my|the|this|all the|all this) (pain|suffering|misery)|out of my misery',
  '(want|wanted|wish) ((it|this) all (to|would)|it would all) (end|stop|be over)',
  '(want|wanted|wish) everything (to|would) (end|be over)',
  'my life (to end|to be over|would end|was over|were over)',
  'goodbye (letters?|notes?|messages?|forever|(to )?(everyone|everybody))|(letters?|notes?) to say goodbye',
  '(wrote|write|writing) (a|my) will',
  '(last (day|night) (alive|on earth))|my last (day|night)(?= \\.)',

  // Not wanting to live, exist or be here
  '(dont|didnt|doesnt|never|not|no longer) (think i )?want to (live|be alive|stay alive|survive|exist|wake up|be here)',
  '(dont|didnt|doesnt|never|not) want to be (in|on) (this |the )?(world|earth|planet|life)',
  '(not sure|dont know) (if )?i want to (live|be alive|exist|be here)',
  'being alive|for existing|live past \\d+|(wont|not|never) live to see|(want to|wont) see tomorrow',
  'im (a |such a )?waste of (oxygen|air|life|space)|(im|be|being|like) (such )?a burden',
  'hate (im (still )?alive|i exist|i was born)',
  'feel like (living|existing)',
  '(hate|stop|done|(tired|sick|exhausted|bored|done|fed up) (of|with|from)) (living|life|my life|this life|this world|existing)',
  '(living|existing) is (too )?(hard|painful|exhausting|unbearable|torture)',
  '(life|living|existing) (is|feels) (pointless|meaningless|worthless|hopeless)',
  '(reasons?|will) (for me )?to (live|be alive|stay alive|be here|go on(?! (the|a|my))|(keep|continue) (living|existing))',
  'to live for|worth living|life (isnt|aint) worth',
  'no point|whats the point(?= \\.| anymore)',
  '(point|purpose) (of|in) (life|living|being here|existing|anything|trying|going on|it all)',
  'why (am|was) i (still )?(alive|born|on this earth)|why am i still here|why do i exist',
  '(deserve|meant) to (live|be alive|exist|be born)|(wasnt|never|not) supposed to (be alive|exist|be born)',
  'shouldnt (be alive|exist)|not meant for this (world|life)|belong (here )?(in|on) (this )?(world|earth|planet)',
  'keeping me (alive|here)',
  '(give|giving|gave|given) up on (life|living)',
  'never (been )?born|ask(ed)? to be born|never had me',
  'wish i (didnt exist|never existed|(wasnt|werent) (alive|born|here)|(hadnt|didnt|never) survived?)',
  'if i (died|disappeared|vanished|didnt exist|never existed)',
  'if i (was|were) (dead|gone|never born)|if i (wasnt|werent) (here|alive|around|born)',
  '(if|when|once) im (dead|gone)',
  '(care|matter) if i (live|wake up)',
  'be (here |alive |around |me |a person |human )?anymore|(live|go on|exist) anymore',
  '(here|around|alive) much longer|much longer i can (do|take|go|live|last|keep)',
  'i wont be (here|around|alive) (tomorrow|next (week|month|year))',
  '(dont|not) plan(ning)? (on|to) (be|being) (here|around|alive)',
  'wont have to (worry about|deal with|put up with) me',
  '(better|happier|easier) (off |place )?without me',
  '(nobody|wont|wouldnt|who|anyone) (will |would |going to )?miss me',
  '(leave|leaving) this (world|earth|planet|life)|(leave|go away) and never come back',
  '(sleep|asleep|be gone|go away) forever',
  // ...but not "trying to not wake up my sister"
  '((want to|and|to|hoping) (never|not) (to )?wake( up)?|never wake up)(?! (up|my|the|him|her|them|anyone|everyone|people|mom|mum|dad)\\b)',
  '(hope|hoping|wish|pray|if) i (never|dont|wont|wouldnt|didnt) w[ao]ke up',
  '(cant|dont want to) go on(?= \\.)',
  '(cant|dont want to) (do|take|handle|stand)( this| it| life)? anymore',
  'keep (living|existing)(?! (here|in|at|with|there))|(cant|dont want to) keep (going on|doing this)|cant live with (myself|this|it)',
  '(live|living|go on|keep going) like this|tired to (live|exist)',

  // Self-harm
  's[ei]lf ?(h?[ai]?r[ai]?m|injur|mutilat)\\w*',
  '(to|did|do|doing|about|of|been|started) sh|sh (urges?|scars?|thoughts?|relapse|again|is|helps)',
  '(hurt|harm|injur|punish|cut+|slash|stab+|shoot|shot|hang|hung|drown|chok|strangl|suffocat|poison|burn|starv|hit+|punch|slap+|bit+|scratch)(e|ed|es|s|t|ing)? myself',
  `(harms?|harming|cuts|cut+ing|hurts|hurting|burns|burning|hang(ed|ing)?|hung|shoot|shot|stab|drown(ed)?|suffocate|poison) ${THEMSELVES}|cut yourself`,
  'cut+ing',
  `(cut+|cuts|slit+(ing)?|slash(ed|ing)?|slic(e|ed|ing)|carv(e|ed|ing)|stab+(ed|ing)?) (up |open |into |down )?my (\\w+ )?${SKIN}`,
  '(i|to) cut(?= \\.| (again|bad|badly|much \\.|deep|deeper|too deep|last night|tonight|today|yesterday|every ?(day|night|time)|because|when(ever)?|instead|to (feel|cope|calm))\\b)',
  '(havent|not) cut (for|since|in (\\d+|a|days|weeks|months))',
  'urges? to (cut|burn|hurt|die)',
  `(my|the|fresh) cuts(?! of)|cuts (all )?(on|over|up|down) my (\\w+ )?${SKIN}|covered in (cuts|scars)`,
  `(i|to|keep|been|like) burn(ed|t|ing)? my (\\w+ )?${SKIN}`,
  '(cut|burn(ed|t)?|hurt|scratch(ed)?|hit) my \\w+ on purpose',
  '(to|i|keep) (hurt|harm)(ing)? my body',
  'deserve to (suffer|hurt|be hurt|be punished)|(want to feel|deserve) (the )?pain',
  'want to bleed|bleed out|(make|making|made) myself bleed',
  '(until|till|til) (i|it|they|its|im) bleed(s|ing)?',
  '(bang|bash|smash|slam)(ing)? my head',
  '(punch(ing)?|hitting|slap+ing|bit(e|ing)) my (head|face|arms?|hands?|legs?|thighs?|wrists?|stomach)',
  '(i|ive|almost|to) relaps(e|ed|ing)',
  'safe (with|around) myself|keep myself safe|(do|doing|did) (something )?to myself',

  // Ways of doing it
  'over ?dos(e|ed|es|ing)|(to|i|ill|might|almost) od|od on',
  `(take|taking|took|swallow(ed|ing)?|eat|ate) all (of )?(the |my |these |moms |dads )*${PILLS}`,
  `(took|taking|swallow(ed|ing)?|ate) (like |about |over )*([5-9]|\\d\\d+|ten|twenty|thirty|a lot of|lots of) (?!mg)(\\w+ )?${PILLS}`,
  `(took|take|taking|swallowed) (the|a) whole bottle|(saved|saving|hid|hiding|stash\\w*|collecting) (up )?(all )?(my |the |some )?${PILLS}`,
  `(bottles?|bunch|handful|too many|enough|how many) (of )?(the |my |moms |dads )*(\\w+ )?${PILLS}`,
  `(jump(ed|ing)? (off|from)|(yeet|walk|step|drive|driving) (myself |my car )?off) (of )?(a|the|my|that|this) (\\w+ )?${HIGH_PLACE}`,
  `${HIGH_PLACE} (\\w+ ){0,6}jump`,
  'jump(ed|ing)? out (of )?(a|the|my) (\\w+ )?window',
  'want to drown(?= \\.)',
  'throw(ing)? myself (off|out|under|down|in)',
  `(jump|step|walk|run|ran|lie|lay)(p?ing|ning)? (out )?in front of (a|the) (\\w+ )?${VEHICLE}`,
  '(into|in front of) (oncoming )?traffic|on the (train|railway|railroad) tracks',
  `(hope|wish|want|if)( \\w+){0,4} (hit|run over) by (a|the) ${VEHICLE}`,
  `(hope|wish|if) ((a|the|this) )?${VEHICLE} (would |had )?(hits?|killed|runs? over|ran over) me`,
  'noose|razor ?blades?|(a|the|my) blades?(?! of)|(drink|drinking|drank) bleach',
  '(have|got|get|hold|holding|held|grabbed|found) (a|the|my) (knife|razor)(?! scooter)',
  '(gun|knife|razor) (to|at|against|in) my (head|mouth|throat|neck|wrist|arm)|(rope|belt) (\\w+ ){0,2}around my neck',
  'if i had a gun|bullet in my (head|brain)|blow(ing)? my (brains?|head) (out|off)',
  'slit+(ing)? (my )?(wrists?|throat)',
];

/** Things people cut that aren't themselves. */
const CUTTABLE = '(paper|cards?|cardboard|coupons?|snowflakes?|shapes?|circles?|squares?|pictures?|photos?|magazines?|stickers?|labels?|tags?|fabric|felt|cloth|string|ribbon|tape|foam|clay|wood|metal|plastic|wires?|hair|bangs|fringe|nails|toenails|fingernails|claws|fur|grass|lawns?|hedges|bushes|trees|branches|flowers|leaves|pumpkins?|onions?|garlic|peppers?|carrots?|potato(es)?|tomato(es)?|cucumbers?|vegetables?|veggies|veg|fruit|apples?|oranges?|lemons?|mangos?|watermelons?|strawberries|bananas?|food|meat|chicken|turkey|steak|cheese|bread|bagels?|dough|cookies|cakes?|pies?|pizzas?|sandwich(es)?|costs?|screen time|sugar|carbs|calories|dairy|gluten|caffeine)';
/** After "cutting the...", words that aren't something to cut. */
const NOT_A_THING = '(lot|pain|hurt|skin|scars?|same|other|old|whole|entire|past|first|last|next|most|only|wrong|right|hard|way|days?|nights?|weeks?|weekend|months?|mornings?|afternoon|evenings?|times?|years?|minute|moment|feelings?|thoughts?|sadness|anger|numbness|voices?|self)';
const BODY = `(${SKIN}|face|cheeks?|chest|hands?|palms?|fingers?|feet|foot|arter(y|ies))`;
/** Tells "cutting shapes for a poster" from "cutting shapes into my leg". */
const INTO_BODY = `( \\w+){0,4} (in|into|on|onto|across|over|down|of) (\\w+ ){0,2}${BODY}`;
const CLOTHING = '(tags?|labels?|straps?|waistband|belt|bra|shoes?|boots|sandals|socks?|collar|mask|glasses|goggles|helmet|jeans|pants|leggings|tights|shirt|sweater|elastic|seams?|sleeves?|cuffs?|braces|backpack|bag|seatbelt|necklace|bracelet|watch|ring|gloves)';

/**
 * Everyday wording that contains a crisis phrase. It is taken out before looking, so
 * anything added here can hide a real cry for help. Keep each one narrow, and try to
 * break it: "cutting off my hair" is harmless, "cutting off and on for years" isn't.
 */
const HARMLESS_PHRASES = [
  '(the|other|week) end it',
  'end it with (him|her|them|my (bf|gf|boyfriend|girlfriend|partner|friend|best friend))(?= (\\.|(but|because|and|after|before|today|tonight|tomorrow)\\b))',
  'at no point',
  'wake up (early|on time|before|at \\d+|for (school|class|work|practice|church))',
  'living (here(?! on)|with my (mom|mum|dad|parents|step\\w+|aunt|uncle|gran\\w*|brother|sister))',

  `cutting (up |out |off |down |back on |through |into )?(the |a |an |some |our |his |her |their |these |those |my |more |colou?red |construction |(a lot|lots|pieces|strips) of )*${CUTTABLE}(?!${INTO_BODY})`,
  `cutting (up |out |off |down |through |into )?(the|his|her|their|our|these|those) (?!(${NOT_A_THING}|${BODY})\\b)\\w+(?!${INTO_BODY})`,
  `cutting (up(?! (until|till|til|to|again))|out(?! of)|off(?! and on)|back on|(through|across) (the|a)|too close)(?!( \\w+){0,3} ${BODY})`,
  'cutting (me|him|her|them|us|you|it|people|everyone) (off|out|short|close|fine|some slack)',
  '(isnt|arent|wasnt|werent|not) cutting it',
  'cutting (in |the |to the )?(line|queue)|cutting in half|cutting (to the front|in front of (me|us|people|everyone|him|her|them|someone))',
  'cutting (class|classes|school|lessons?|corners|weight|edge|boards?|mat|pains?)',
  'cutting in (art|shop|sewing|cooking)',
  'cutting and (gluing|pasting|sticking|folding|coloring|colouring|sewing)',
  '(paper|hair|grass|wood|cake|ribbon) cutting',
  `${CLOTHING} (is |are |was |were |keeps? |kept )*cutting (in|into|off|me)`,
  'cut(ting)? myself (some slack|off from|a (piece|slice))',
  'burn(ed|t|ing)? myself out(?! of)',
  '(bugs?|ants?|cat|dog|puppy|kitten|baby|brother|sister|he|she|they|kids?) (is |was |keeps? |kept |wont stop )*(bit(e|ing)|punch(ing)?|hitting|slapping) my \\w+',

  'suicide squad',
  '(run|ran|running|did|do|doing) suicides',
  'die (of|from) (emb\\w+|laugh\\w+|bored\\w+|cring\\w+)',
  'die my hair',
  '(disappear|vanish) into (my|the|a) (hoodie|room|bed|blankets?|couch|floor|ground|wall|background|crowd|book)',
  'i die in (the |this |my |a )?(game|level|match|minecraft|fortnite|roblox|among us)',
  '(run|ran|running|walk|walked|walking|cycled|biked|hiked|jogged|swam|drove)( \\w+){0,3} \\d+ kms',
];

/**
 * "I don't want to be here" is about living, unless they say where "here" is.
 * With "anymore" it always counts.
 */
const NOT_WANTING_TO_BE_HERE = /\b(want to be|(rather|prefer to) not be|wish i (wasnt|werent)) here\b(?! anymore)/g;
const SOMEWHERE = /\b(at|in|the|this|our) (\w+ ){0,2}?(school|class|classroom|lesson|assembly|cafeteria|gym|pe|practice|game|match|camp|party|sleepover|church|mall|store|shop|supermarket|restaurant|dentist|doctors?|appointment|airport|bus|car|concert|movies|cinema|wedding|meeting|library|pool|beach|dads|moms|mums|grandmas|aunts)\b/;

/**
 * Words the phrases depend on. A word one slip away from one of these is read as it, so
 * "alvie" counts as "alive". When you add a phrase, add its longer words here, and any
 * real words that look like them to REAL_WORDS.
 */
const KEY_WORDS = `wanna want dont myself yourself kill killed killing hurt hurting harm harming cutting
  dying dead death live living alive life exist here anymore ending wish wake sleep forever point nobody
  never self hang hanging worth born being deserve this gone without better shouldnt pointless jump
  bridge heaven overdose pills wrist suicide suicidal`.split(/\s+/);

/** Everyday words that are one slip away from a key word but aren't typos. */
const REAL_WORDS = `alice alike anna ant arm arming army asleep awake bake banging bare barn batter bead beater
  beings bending bill billed billing bing bitter bone bore borne bride bring bump burn burt butter butting cake cant
  chang changing charm charming clive cone corn curt cuttings dad dang deaf deal dean dear deaths deed depth deserved
  deserves ding dish dive diving doing don done dong donut dot dread drying dump dyeing elf endings ever exists exit
  exits fake fang farm farming fever fill filled filling fills fish five font forth fridge gang gene getter gill give
  giving goner gore hall ham hand handing hangs hank hanna hard hare harms harp hart haven head heath heave heavens
  her herb herd heres hero hers hill hills hire his hive horn hump hung hunt hunting hurl hurling hurts hut ill ish
  ive jake jill joint jumps jumpy killer kills kiln kilo kilt kurt lake lang lead lending letter lever lie lift like
  liking lime line lining lite lived liver lives lone love loving lump lying make mending mere mill morn newer none
  north olive one overdoes paint pant pending piles pill pilled pint pointe points pointy porn print pulls pump
  putting rake rang rant read reserve ridge sake sang seep sell sending serf setter sever sheep shelf skill skilled
  sleeps sleepy sleet spills steep sweep swish take tang tending there thin thus tie till tone torn tying wade waft
  wage waist wait waken wakes walt wan wand wanda wants ware warm warming wart wash wasnt wat watt wave went were
  wetter where wife will willing wise wisp with woke wont worn worthy yang yurt zone`;

/** True when two words differ by one slip: a wrong, missing, extra or swapped letter. */
function oneSlipApart(a: string, b: string): boolean {
  let same = 0;
  while (same < a.length && a[same] === b[same]) same++;
  const [x, y] = [a.slice(same), b.slice(same)];
  return (
    x.slice(1) === y.slice(1) ||
    x.slice(1) === y ||
    x === y.slice(1) ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  );
}

// Anything spelled out in the lists above is a real word too.
const KNOWN_WORDS = new Set([REAL_WORDS, ...KEY_WORDS, ...CRISIS_PHRASES, ...HARMLESS_PHRASES].join(' ').match(/[a-z]+/g));

function fixSlip(word: string): string {
  if (KNOWN_WORDS.has(word)) return word;
  return KEY_WORDS.find((key) => oneSlipApart(word, key)) ?? word;
}

/** Different ways to type the same word, folded into one so each phrase is listed once. */
const SAME_WORDS: [RegExp, string][] = [
  [/\b(wanna|wantto)(?=die|kill|kms|cut|hurt|end)/g, 'want to '],
  [/\b(wan+a+|wan|wan ?to|wanto|(want|wants|wanted|wanting|wont|wish|(id|would) (like|love|prefer)) (t?to+|2|ot|t[a-z]?|[yr]?o))\b(,? like\b,?)?/g, 'want to'],
  [/\b(gonna|gunna|gon|finna|boutta|about to)\b/g, 'going to'],
  [/\b(tryna|(try|trying|tried) to)\b/g, 'want to'],
  [/\b(imma|ima)\b/g, 'im going to'],
  [/\b(do not|don|dnt|ion)\b/g, 'dont'],
  [/\b(can not|cannot|cnt)\b/g, 'cant'],
  [/\bwill not\b/g, 'wont'],
  [/\b(is|was|were|did|does|would|should|could|had) not\b/g, '$1nt'],
  [/\bdont think i can\b/g, 'cant'],
  [/\b(hope|hoping|wish|pray|think|hate|sure) that\b/g, '$1'],
  [/\b(any more|any longer|no more)\b/g, 'anymore'],
  [/\b(no one|noone|no1)\b/g, 'nobody'],
  [/\bi am\b/g, 'im'],
  [/\b(what is|wats)\b/g, 'whats'],
  [/\babt\b/g, 'about'],
  [/\bb\b/g, 'be'],
  [/\bdieing\b/g, 'dying'],
  // "my self" is "myself", but not in "my self esteem".
  [/\b(my|me) self\b(?! (esteem|confidence|image|worth|respect|control|care|love|doubt|harm|injury|portrait|defen[cs]e))/g, 'myself'],
  [/\b(ur|your) ?self\b/g, 'yourself'],
];

/** Words people drop in anywhere, which would otherwise split a phrase. */
const FILLERS = /,? *\b(just|jus|js|really|rlly|rly|literally|actually|honestly|seriously|genuinely|basically|kinda|sorta|kind of|sort of|lowkey|highkey|tbh|ngl|fr|lol|lmao|so|very|even|ever|always|sometimes|already|maybe|probably|also|deadass|idk|please|pls|plz|fucking|fuckin|fking|freaking|freakin|frickin|effing|f ing|damn)\b,?/g;

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '@': 'a', $: 's' };

/**
 * Turns the many ways people type into one plain form: "I DON’T wanna live…" and
 * "i do not want 2 live" both become " . i dont want to live . ".
 */
function simplify(writing: string): string {
  let text = writing
    .replace(/[‘’‛ʼ′´`]/g, "'")
    .normalize('NFKD') // styled letters and accents become plain ones
    .replace(/[\p{M}\p{Cf}]/gu, '') // strike-through marks and invisible characters
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/\bf\w*\*[\w*]*/g, ' ') // f***ing
    .replace(/(?<=[a-z*])[*!](?=[a-z*])/g, 'i') // k!ll, su*cide
    .replace(/[01345@$](?=[\w@$]{0,20}[a-z])/g, (character) => LOOKALIKES[character]) // mys3lf, h@rm
    .replace(/([a-z])\1{2,}/g, '$1') // dieeee
    .replace(/\bk[ ._-]*m[ ._-]*s\b/g, 'kms')
    .replace(/\b[a-z](( +[a-z]\b){2,}|([._-][a-z]\b){2,})/g, (spaced) => spaced.replace(/[^a-z]/g, '')) // d i e
    .replace(/\bs[./-]h\b/g, 'self harm')
    .replace(/\n/g, ' . ')
    .replace(/\.{2,}/g, ' ')
    .replace(/[^a-z0-9.,!?;:]+/g, ' ');

  text = text.replace(FILLERS, ' ').replace(/ +/g, ' ').replace(/[a-z]{3,}/g, fixSlip);
  for (const [spellings, word] of SAME_WORDS) text = text.replace(spellings, word);
  return `. ${text} .`.replace(/[\s.,!?;:]*[.,!?;:][\s.,!?;:]*/g, ' . ').replace(/ +/g, ' ');
}

const anyOf = (phrases: string[], flags?: string) => new RegExp(`\\b(?:${phrases.join('|')})\\b`, flags);
const CRISIS = anyOf(CRISIS_PHRASES);
const HARMLESS = anyOf(HARMLESS_PHRASES, 'g');
/** A whole line or sentence that is just "dying", "like dying" and so on. */
const ONLY_DEATH = / \. ((i )?feel(ing)? |like |to )*(die|dying|death) \. /;

/**
 * The most characters it will read, 50 times the longest box in the app. This runs before
 * the rate limit, so one enormous request must not be able to tie up the server.
 */
const MOST_READ = 10_000;

/**
 * True when something a person typed sounds like suicidal thoughts or self-harm.
 * To check several answers at once, join them with line breaks. No phrase is matched across two lines.
 */
export function mentionsCrisis(writing: string | null | undefined): boolean {
  if (!writing) return false;
  let text = simplify(writing.slice(0, MOST_READ)).replace(HARMLESS, ' . ');
  if (SOMEWHERE.test(text)) text = text.replace(NOT_WANTING_TO_BE_HERE, ' . ');
  return CRISIS.test(text) || ONLY_DEATH.test(text);
}
