import { Lanyard } from '@/components/card/Lanyard';
import { ShowCard } from '@/components/card/ShowCard';
import { Chapter } from '@/components/home/Chapter';
import { FeltWall } from '@/components/home/FeltWall';
import { Hero } from '@/components/home/Hero';
import { ButtonLink } from '@/components/ui/Button';
import { Felt } from '@/components/ui/Felt';
import { RingArt } from '@/components/ui/RingArt';
import type { Pose } from '@/stage/stageStore';
import styles from './page.module.css';

const away: Partial<Pose> = { show: false };

const EXAMPLE_FITS = [
  { word: 'Overstimulated', fit: 'Strong fit', why: 'A lot of noise or light can make a head buzz and a chest tighten.' },
  { word: 'Anxious', fit: 'Possible', why: 'Waiting for something hard often shows up in the chest first.' },
  { word: 'Excited', fit: 'Worth a look', why: 'Good news can feel almost the same as worry in the body.' },
];

const EXAMPLE_WORDS = [
  { word: 'Overstimulated', times: 6, layers: [{ type: 'Buzzing', intensity: 4 }, { type: 'Tight', intensity: 3 }] },
  { word: 'Anxious', times: 4, layers: [{ type: 'Racing', intensity: 3 }, { type: 'Churning', intensity: 3 }] },
  { word: 'Worn out', times: 3, layers: [{ type: 'Heavy', intensity: 5 }] },
  { word: 'Excited', times: 2, layers: [{ type: 'Fluttery', intensity: 4 }, { type: 'Hot', intensity: 2 }] },
];

export default function Home() {
  return (
    <main id="main">
      <Chapter
        wide={{
          show: true, look: [0, 1.29, 0], span: { height: 0.88, width: 0.6 }, turn: -0.4, tilt: 0,
          inset: { top: 84, right: 0.02, bottom: 0, left: 0.47 }, drag: true, touch: true, floor: 0, pace: 1.1,
        }}
        narrow={{
          show: true, look: [0, 1.375, 0], span: { height: 0.68, width: 0.52 }, turn: -0.28, tilt: 0,
          inset: { top: 0.35, right: 0.04, bottom: 0.3, left: 0.04 }, drag: true, touch: true, floor: 0, pace: 0.9,
        }}
      >
        <Hero />
      </Chapter>

      <Chapter
        id="why"
        className={styles.why}
        wide={{
          show: true, look: [0, 1.36, 0], span: { height: 0.86, width: 0.62 }, turn: 2.55, tilt: 0,
          inset: { top: 0, right: 0, bottom: 0, left: 0.58 }, floor: 0, pace: 1.3,
        }}
        narrow={away}
        marks={[{ zone: 'head', layers: [{ type: 'Foggy', intensity: 4 }] }, { zone: 'back', layers: [{ type: 'Numb', intensity: 5 }] }]}
      >
        <h2 className={styles.statement}>&ldquo;How do you feel?&rdquo; only works if you already have the word.</h2>
        <div className={styles.columns}>
          <p>
            Many people don&rsquo;t. They notice that something is going on inside, but the name for it won&rsquo;t come.
            That is called alexithymia. About half of autistic people have it, compared with about 1 in 20 people who
            aren&rsquo;t autistic (
            <a className="link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6331035/" target="_blank" rel="noopener noreferrer">
              Kinnaird and others, 2019
            </a>
            ).
          </p>
          <p>
            When the word won&rsquo;t come, &ldquo;I don&rsquo;t know&rdquo; can look like not caring. Things can build up
            into a meltdown or a shutdown that no one saw coming. EmoLens starts with a question you can answer: where is it,
            and what is it like?
          </p>
        </div>
      </Chapter>

      <Chapter
        className={styles.wall}
        wide={{
          show: true, look: [0, 1.225, 0], span: { height: 0.56, width: 0.46 }, turn: -0.12, tilt: 0.03,
          inset: { top: 0, right: 0, bottom: 0, left: 0.58 }, drag: true, floor: 0, pace: 1.1,
        }}
        narrow={{
          show: true, look: [0, 1.25, 0], span: { height: 0.44, width: 0.4 }, turn: -0.1, tilt: 0,
          inset: { top: 60, right: 0, bottom: 0.56, left: 0 }, drag: true, floor: 0, pace: 0.8,
        }}
      >
        <div className={styles.wallText}>
          <h2 className={styles.heading}>Say what it&rsquo;s like</h2>
          <p className={styles.lead}>
            Every word is drawn the way it feels. Pick one and see it on the body. More rings mean it&rsquo;s stronger.
          </p>
          <FeltWall />
        </div>
      </Chapter>

      <Chapter
        className={styles.fits}
        wide={{
          show: true, look: [0, 1.27, 0], span: { height: 1.08, width: 0.7 }, turn: 0.42, tilt: 0,
          inset: { top: 0.04, right: 0.56, bottom: 0, left: 0.02 }, floor: 0, pace: 1.2,
        }}
        narrow={away}
        marks={[{ zone: 'chest', layers: [{ type: 'Tight', intensity: 4 }] }, { zone: 'head', layers: [{ type: 'Buzzing', intensity: 3 }] }]}
      >
        <div className={styles.fitsText}>
          <h2 className={styles.heading}>Get words that might fit</h2>
          <p className={styles.lead}>
            EmoLens never tells you what you feel. It offers a few possibilities and a reason for each. You choose. If nothing
            fits, say so and it tries again.
          </p>
          <p className={styles.given}>
            For example, a <Felt type="Tight" className={styles.inline} /> chest and a{' '}
            <Felt type="Buzzing" className={styles.inline} /> head might be:
          </p>
          <ol className={styles.fitList}>
            {EXAMPLE_FITS.map(({ word, fit, why }) => (
              <li key={word}>
                <h3>{word}</h3>
                <p>
                  <strong>{fit}.</strong> {why}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </Chapter>

      <Chapter className={styles.show} wide={away} narrow={away}>
        <div className={styles.showCard}>
          <Lanyard>
            <ShowCard
              face={{
                emotion: 'Overstimulated',
                level: 'strong',
                helps: ['Give me 5 minutes somewhere quiet', 'Turn the lights down if you can', 'Ask me yes or no questions'],
                note: 'I’m not being rude. My senses are full and I need a break.',
                layers: [{ type: 'Buzzing', intensity: 4 }, { type: 'Tight', intensity: 4 }],
              }}
            />
          </Lanyard>
        </div>
        <div className={styles.showText}>
          <h2 className={styles.heading}>Show it instead of saying it</h2>
          <p className={styles.lead}>
            Your word, how strong it is and what helps, on one card. Hold up your phone, save it as a picture or send it.
          </p>
          <dl className={styles.places}>
            <div>
              <dt>In class</dt>
              <dd>A teacher asks what&rsquo;s wrong and you freeze. Hold up the card.</dd>
            </div>
            <div>
              <dt>At home</dt>
              <dd>Someone can see it&rsquo;s a bad day but not why. The card tells them, and says what helps.</dd>
            </div>
            <div>
              <dt>In therapy</dt>
              <dd>&ldquo;Fine&rdquo; and &ldquo;not fine&rdquo; don&rsquo;t leave much to talk about. Your saved words do.</dd>
            </div>
          </dl>
        </div>
      </Chapter>

      <Chapter className={styles.keep} wide={away} narrow={away}>
        <h2 className={styles.heading}>Your words add up</h2>
        <p className={styles.lead}>
          Save the ones that fit. Over time they become your own dictionary: what each feeling is like in your body, and what
          helped last time.
        </p>
        <ul className={styles.tiles}>
          {EXAMPLE_WORDS.map(({ word, times, layers }, i) => (
            <li key={word}>
              <RingArt className={styles.tileArt} layers={layers} live seed={i + 2} fill={0.86} />
              <h3>{word}</h3>
              <p>{times} times</p>
            </li>
          ))}
        </ul>
      </Chapter>

      <Chapter className={styles.know} wide={away} narrow={away}>
        <h2 className={styles.heading}>Good to know</h2>
        <ul className={styles.facts}>
          <li>
            <h3>Your words stay with you</h3>
            <p>Saved words and cards live in this browser. There&rsquo;s no account and no backup, so clearing it deletes them.</p>
          </li>
          <li>
            <h3>An AI reads the map</h3>
            <p>The places and sensations you pick go to an AI service, with the words you&rsquo;ve saved, so it can suggest ones that fit. Your name is never part of it.</p>
          </li>
          <li>
            <h3>It can&rsquo;t diagnose you</h3>
            <p>It suggests words for feelings, not names for conditions. It can be wrong, and you have the final say.</p>
          </li>
          <li>
            <h3>It watches for danger, but it can miss it</h3>
            <p>If what you write sounds like a crisis, it stops and shows who to call. Those numbers are also below.</p>
          </li>
        </ul>
      </Chapter>

      <Chapter
        className={styles.start}
        wide={{
          show: true, look: [0, 0.86, 0], span: { height: 2.05, width: 0.9 }, turn: -0.25, tilt: 0.06,
          inset: { top: 0.06, right: 0.04, bottom: 0.02, left: 0.5 }, drag: true, touch: true, floor: 1, pace: 1.2,
        }}
        narrow={{
          show: true, look: [0, 0.86, 0], span: { height: 2.0, width: 0.9 }, turn: -0.2, tilt: 0.05,
          inset: { top: 60, right: 0, bottom: 0.42, left: 0 }, drag: true, touch: true, floor: 1, pace: 0.9,
        }}
        marks={[{ zone: 'stomach', layers: [{ type: 'Fluttery', intensity: 3 }] }]}
      >
        <div className={styles.startText}>
          <h2 className={styles.statement}>Start with one place</h2>
          <p className={styles.lead}>One touch is enough. It&rsquo;s free, and you don&rsquo;t need an account.</p>
          <ButtonLink href="/checkin">Start a check-in</ButtonLink>
        </div>
      </Chapter>
    </main>
  );
}
