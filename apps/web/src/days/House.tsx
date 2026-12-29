// docs/life.md. The offer and the ceremony are two sittings of the same piece.
import { askStory, heroinePiece, readScene, type Scene, type StoryState } from '@luismlorenzana/uma-engine'
import { Presenter, useGame, useWords } from '@luismlorenzana/uma-engine/react'
import { bondOf, nextWith, type LifeState } from '@luismlorenzana/uma-life'
import { useEffect, useState } from 'react'
import { freeDay, type Book, type Booking, type Town } from './projects'
import './town.css'

export function readyFor(life: LifeState, her: string) {
  const next = nextWith({ bonds: life.bonds, cast: life.cast }, 'farm', her)
  return next?.ready && next.step === 'true-love' && bondOf(life, her).tier === 'dating'
}

function Question({ scene, her, life }: { scene: Scene; her: string; life: Town }) {
  const { go, send, state } = useGame(), words = useWords(her, scene.place)
  const [at, setAt] = useState(0), [later, showLater] = useState(1), [answer, setAnswer] = useState<string>()
  const ask = askStory(state<StoryState>('story'), her)
  const reading = readScene(scene, {}, her, ask)
  const beat = reading.beats[at]
  if (beat?.kind === 'choice' && answer) {
    const agreed = readScene(scene, { [beat.id]: answer }, her, ask)
    if (!agreed.earned.includes('tier/true-love')) return <Presenter reading={agreed} at={at + later} title={scene.title} heroine={her}
      words={words} mode="play" maySkip={false} onNext={() => at + later + 1 < agreed.beats.length ? showLater(later + 1) : go('home')} onBack={() => later > 1 ? showLater(later - 1) : setAnswer(undefined)}
      onSkip={() => go('home')} onAnswer={() => go('home')} onLeave={() => go('home')} />
    const book = (day: number) => {
      const command: Book = { type: 'life/book', her, when: { day, answer, choice: beat.id, at } }
      if (send(command).ok) go('house')
    }
    return <section className="ue-pick fm-paper fm-plan"><article>
      <h2>Choose a day together</h2>
      <div className="fm-pegs">{Array.from({ length: 7 }, (_, i) => life.day + i).filter(day => freeDay(life, day, her)).map(day =>
        <button className="ue-button" key={day} onClick={() => book(day)}>{day === life.day ? 'Today' : 'Day ' + day}</button>)}</div>
      <button className="ue-button" onClick={() => setAnswer(undefined)}>Back</button>
    </article></section>
  }
  return <Presenter reading={reading} at={at} title={scene.title} heroine={her} words={words} mode="play" maySkip={false}
    onNext={() => at + 1 < reading.beats.length ? setAt(at + 1) : go('home')} onBack={() => setAt(Math.max(0, at - 1))}
    onSkip={() => setAt(reading.beats.length - 1)} onAnswer={setAnswer} onLeave={() => go('home')} />
}

export default function House() {
  const { path, go, state, library, person, session } = useGame()
  const life = state<Town>('life'), story = state<StoryState>('story')
  const her = path.split('/')[1], [offer, setOffer] = useState<Scene>(), [error, fail] = useState(false), [busy, wait] = useState(false)
  useEffect(() => {
    let live = true
    if (her) void library.find(heroinePiece(her, 'true-love'), 'scene').then(piece => {
      if (live && piece) setOffer(piece.data)
      else if (live) fail(true)
    }, () => { if (live) fail(true) })
    return () => { live = false }
  }, [library, her])
  if (!life || !story) return null
  if (her && readyFor(life, her) && !error) return offer ? <Question scene={offer} her={her} life={life} /> : <div className="ue-wait" />
  const residents = Object.keys(life.bonds).filter(id => life.bonds[id]?.tier === 'true-love' || readyFor(life, id))
  const play = async (id: string, piece: string, plan?: Booking) => {
    if (busy) return
    wait(true)
    try {
      if (!(await session.play(piece, id)).ok) { fail(true); return }
      // Resume after the question only if the current pack still offers that same answer.
      if (plan) {
        const scene = await session.running(), reading = scene?.reading()
        const choice = reading?.beats[plan.at]
        if (choice?.kind === 'choice' && choice.id === plan.choice && choice.options.some(o => o.id === plan.answer)) {
          const resume = { type: 'story/go', at: plan.at }
          if (session.send(resume).ok) scene?.answer(plan.answer)
        }
      }
      go('scene')
    } catch { fail(true) } finally { wait(false) }
  }
  return <section className="ue-pick fm-paper fm-house">
    <header><button className="ue-button" onClick={() => go('home')}>Back</button><h2>Home together</h2></header>
    {error && <p role="alert">Couldn’t open this scene. Try again.</p>}
    {!residents.length && <p>No plans yet.</p>}
    {residents.map(id => {
      const plan = life.weddings?.[id], married = life.bonds[id]?.tier === 'true-love'
      const ending = heroinePiece(id, 'ending'), index = story.played.findIndex(p => p.scene === ending)
      const today = plan?.day === life.day && nextWith(life, 'farm', id)?.ready && !life.promises?.[id]?.married
      return <article key={id}>
        <h2>{person(id)?.name}</h2>
        {married ? <>
          <p>Her keys · {plan ? 'Married on day ' + plan.day : 'At home'}</p>
          {index < 0 && life.cast[id]?.endingAfter && !life.milestones?.includes(life.cast[id]!.endingAfter!) ? <p role="status">Her ending is waiting for one event. Home visits are open.</p>
            : index < 0 ? <button className="ue-button fm-end" data-main disabled={busy} onClick={() => void play(id, ending)}>Her ending</button>
            : <button className="ue-button" onClick={() => go('journal/' + index)}>Read again</button>}
          <button className="ue-button" onClick={() => go('life/her/' + id)}>Make plans</button>
        </> : <>
          {plan && <p>Wedding · Day {plan.day}</p>}
          {today ? <button className="ue-button fm-wed" data-main disabled={busy} onClick={() => void play(id, heroinePiece(id, 'true-love'), plan)}>Our wedding</button>
            : <button className="ue-button fm-ask" onClick={() => go('house/' + id)}>{plan ? 'Change the day' : 'Her question'}</button>}
        </>}
      </article>
    })}
  </section>
}
