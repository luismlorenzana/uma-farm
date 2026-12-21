import { WeeklySchedule } from '../loop/WeeklySchedule'
import { eveningButton } from '../loop/evening-view'
import {
  actionsLeft, anniversaryOffer, awayOn, birthdayOffer, canPlanWedding, configuredDuos, DAYS_PER_YEAR, duoKey, greaterLoveOf, isAnniversary, isBirthday,
  LADDER_COLOURS, ladderOf, levelWords, longGameEnabled, nightAvailable, NIGHT_VISITS, nightVisitCount, nightVisits, occasionsLeft, occasionsOn, partnerLock, wantsBirthdayAlone,
  currentDatePeriod, festivalsOf, outingBlock, readiness, regionalActionsLeft, REGION_BUDGETS, talkedToday, TRUE_LOVE, type FarmSave, type LadderName, type SpecialDays, type StoryPack,
} from '@farm/domain'
import { Link, useLocation } from 'react-router'
import { withParam } from '@luismlorenzana/uma-kit/shell'
import { HeartIcon } from '@luismlorenzana/uma-kit/ui'
import { LADDER_HEARTS, nextCard } from '../loop/hearts-view'
import { relationshipSymbol, ValleyIcon } from '../world/ValleyIcon'
import { routeRequirementWords } from '../loop/event-view'
import { dateWords } from '../loop/words'
import { RelationshipCredits } from './RelationshipCredits'
import { useValley } from '../world/town-scope'

const rankSize = { friendship: 14, romance: 16, spouse: 20 } as const satisfies Record<LadderName, number>
const greaterLoveHearts = 5
const greaterLoveColour = '#ff4b5e'

function RankHearts({ earned, total, size, colour, label }: {
  earned: number; total: number; size: 14 | 16 | 20 | 24; colour: string; label: string
}) {
  return <div className="flex flex-wrap" role="img" aria-label={label} style={{ color: colour }}>
    {Array.from({ length: total }, (_, i) => {
      const fill = Math.max(0, Math.min(1, earned - i))
      // The heart drawing leaves 14% padding on either side of the icon box.
      const clipped = 14 + (1 - fill) * 72
      return <span key={i} className="relative" data-heart-fill={fill}>
        <HeartIcon size={size} variant={fill === 1 ? 'solid' : 'line'} className={fill === 1 ? '' : 'opacity-45'} />
        {fill > 0 && fill < 1 && <HeartIcon size={size} variant="solid" className="absolute inset-0"
          style={{ clipPath: `inset(0 ${clipped}% 0 0)` }} />}
      </span>
    })}
  </div>
}

function datesFor(save: FarmSave, pack: StoryPack, days: SpecialDays, id: string) {
  const today = save.calendar.day
  const lookAhead = (holds: (day: number) => boolean) => {
    for (let day = today; day <= today + DAYS_PER_YEAR; day++) if (holds(day)) return day
    return null
  }
  const love = save.love[id]!
  const dates = [
    { title: 'Birthday', day: lookAhead(day => isBirthday(days.birthdays, id, day, save.calendar)) },
    { title: 'Anniversary', day: lookAhead(day => isAnniversary(love, day, save.calendar)) },
    { title: 'Scheduled wedding', day: canPlanWedding(love) && love.weddingDay !== undefined && love.weddingDay >= today ? love.weddingDay : null },
    { title: 'Expedition returns', day: save.expeditions.find(trip => trip.party.includes(id))?.back ?? null },
  ]
  const upcoming = dates.flatMap(({ title, day }) => day === null ? [] : [{ title, day }])
  let sceneDays = 0
  for (let day = today; day < today + DAYS_PER_YEAR && sceneDays < 3; day++) {
    const occasions = day === today ? occasionsLeft(save, pack, days, id) : occasionsOn(save, pack, days, id, day)
    const names = occasions.filter(o => o.kind !== 'birthday' && o.kind !== 'anniversary').map(o => o.name)
    if (names.length) {
      upcoming.push({ title: names.join(' · '), day })
      sceneDays++
    }
  }
  return upcoming.sort((a, b) => a.day - b.day)
}

export function RelationshipPage({ save, pack, days, id, nameOf, homePack = pack }: {
  save: FarmSave; pack: StoryPack; days: SpecialDays; id: string; nameOf: (id: string) => string; homePack?: StoryPack
}) {
  const location = useLocation()
  const valley = useValley()
  const love = save.love[id]!
  const ladder = ladderOf(love.stage)
  const standing = levelWords(love, true)
  const total = LADDER_HEARTS[ladder]
  const level = love.stage === 'confession' || love.stage === 'proposal' || love.stage === 'wedding' ? total : love.level
  const next = nextCard(save, pack, id, nameOf)
  const event = readiness(save, pack, id)
  const outing = eveningButton(save, pack, id)
  const period = currentDatePeriod(save)
  const dates = datesFor(save, pack, days, id)
  const heart = love.stage === 'spouse' && longGameEnabled(save, pack) ? greaterLoveOf(save, id) : null
  const today = save.calendar.day
  const away = awayOn(save, id, today)
  const talked = talkedToday(save, id)
  const talks = !talked && actionsLeft(save) > 0 ? 1 : 0
  const talkStatus = talked ? 'Already talked today' : talks ? 'Costs 1 action' : 'No regular actions left'
  const turn = valley?.region.turn
  const room = valley?.region.estate.residents[id]
  const endingReplay = valley?.region.endings?.completed.some(run => run.actor === id)
  const endingPaused = valley?.region.endings?.open?.actor === id
  const personalEnding = valley?.region.family === 'official' &&
    (endingReplay || endingPaused || pack.scripted.get(id)?.has('personal-ending'))
  const availableTonight = valley ? !!room && !away && turn?.phase === 'night' : nightAvailable(save, pack, id)
  const visitLimit = turn ? REGION_BUDGETS[turn.budget].night : NIGHT_VISITS
  const remaining = availableTonight ? turn ? regionalActionsLeft(turn) : visitLimit - nightVisitCount(save) : 0
  const hadVisits = (valley ? valley.region.visitors : nightVisits(save)).filter(visit => visit.who.includes(id)).length
  const partners = configuredDuos(save, pack).filter(duo => duo.includes(id))
  const privateBirthday = (who: string) => wantsBirthdayAlone(pack, who) && isBirthday(days.birthdays, who, today, save.calendar)
  const nightOccasions = [
    birthdayOffer(save, id, days.birthdays) && 'Birthday night',
    anniversaryOffer(save, id) && 'Anniversary night',
  ].filter(Boolean)
  const heartsHref = `/hearts?uma=${encodeURIComponent(id)}`
  const calendarHref = (day: number) => {
    const query = new URLSearchParams(location.search)
    query.set('sheet', 'calendar')
    query.set('calendarDay', String(day))
    query.set('calendarUma', id)
    return `${location.pathname}?${query}`
  }
  return <>
    <div className="lib-head">
      <h2 className="valley-title"><ValleyIcon symbol="heart" /> Relationship</h2>
      <RelationshipCredits pack={pack} nameOf={nameOf} initial={id} />
      {valley && <Link className="lib-button" to={withParam(location, 'sheet', 'dates') + '&datePartner=' + encodeURIComponent(id)}
        state={{ back: true }}>Dates</Link>}
      {personalEnding && <Link className="lib-button"
        to={withParam(location, 'sheet', 'personal-ending') + '&endingActor=' + encodeURIComponent(id)}
        state={{ back: true }}>{endingReplay ? 'Replay personal ending' : endingPaused ? 'Resume ending' : 'Personal ending'}</Link>}
      <Link className="lib-button" to={heartsHref} state={{ back: true }}>Her actions ›</Link>
    </div>
    <div className="lib-relationship">
      <section aria-label="Current relationship" className="lib-relationship-card">
        <h3 data-relationship-standing className="valley-title"><ValleyIcon symbol={relationshipSymbol(ladder)} />{standing}</h3>
        <RankHearts earned={level} total={total} size={rankSize[ladder]} colour={LADDER_COLOURS[ladder]}
          label={`${standing}, ${level} of ${total} levels earned`} />
        <strong>{next.title}</strong>
        {next.bar.cost > 0 && <progress className="lib-greater-love" aria-label="Relationship points" value={next.bar.points} max={next.bar.cost} />}
        {next.words && <p>{next.words}</p>}
        {event.alternate && <p data-alternate-event>The original will be in her Library when its requirements are met.</p>}
        {event.alternate?.map((reason, index) => <p key={index} className="text-[13px] text-ink-soft">
          {routeRequirementWords(reason, nameOf, festivalsOf(pack))}
        </p>)}
        {next.ready && <div className="lib-actions">
          <Link className="lib-button" to={withParam(location, 'event', id)} state={{ back: true }}>{event.alternate ? 'Play alternate scene ›' : 'Play scene ›'}</Link>
          {!event.alternate && event.rung && /^[frs][0-9]+$/.test(event.rung) && <Link className="lib-button" to={`${withParam(location, 'event', id)}&routeAlt=1`} state={{ back: true }}>Alternate scene ›</Link>}
        </div>}
        {heart && <div className="mt-1 grid gap-1 border-t border-hairline pt-2">
          <h3 data-book-love={heart.points}>{heart.points >= TRUE_LOVE ? 'True Love' : 'Greater Love'}</h3>
          <RankHearts earned={greaterLoveHearts * heart.points / TRUE_LOVE} total={greaterLoveHearts} size={24} colour={greaterLoveColour}
            label={`${heart.points} of ${TRUE_LOVE} Greater Love points`} />
          <p>{heart.points}/{TRUE_LOVE} {heart.points < TRUE_LOVE ? '· Spend time together at night' : ''}</p>
        </div>}
      </section>
      <section aria-label="Time together today" className="lib-relationship-card">
        <h3>Time together today</h3>
        <p><strong data-talks-left={talks}>{talks} talk{talks === 1 ? '' : 's'} left</strong></p>
        <p>{talkStatus}</p>
        {talks > 0 && <Link className="lib-button" to={`/town?view=people&uma=${id}`} state={{ back: true }}>Open conversation ›</Link>}
        {save.today.dayParts && <p>{outing.open ? <Link className="lib-button" to={withParam(location, 'evening', id)} state={{ back: true }}>
          {period === 'morning' ? 'Morning outing' : 'Afternoon outing'} ›
        </Link> : outingBlock(save, pack, id) ?? outing.text}</p>}
        {heart && <>
          <p><strong data-visits-left={remaining}>{remaining} of {visitLimit} night visits left</strong></p>
          <p>{availableTonight ? 'Shared across spouses' : room && turn?.phase !== 'night' ? 'Opens at shared night' : 'She’s unavailable tonight'}</p>
          {hadVisits > 0 && <p>{hadVisits} with her tonight</p>}
          {remaining > 0 && nightOccasions.length > 0 && <p>{nightOccasions.join(' · ')} available</p>}
          {remaining > 0 && <Link className="lib-button" to={valley ? `/valley?view=estate&spouse=${encodeURIComponent(id)}` : withParam(location, 'visits', id)} state={{ back: true }}>Night visits ›</Link>}
        </>}
      </section>
      <div className="lib-relationship-card lib-relationship-wide"><WeeklySchedule save={save} pack={homePack} id={id} /></div>
      {partners.length > 0 && <section aria-label="Duo partners" className="lib-relationship-card lib-relationship-wide">
        <h3>Duo partners</h3>
        <ul className="lib-lines">
          {partners.map(duo => {
            const partner = duo.find(who => who !== id)!
            const lock = partnerLock(save, pack, duo, privateBirthday)
            return <li key={duoKey(duo)}><strong>{nameOf(partner)}</strong>
              <small>{lock ? `Partner locked · ${lock}` : 'Ready for duo visits'}</small>
            </li>
          })}
        </ul>
      </section>}
      <section aria-label="Upcoming dates" className="lib-relationship-card lib-relationship-wide">
        <h3>Upcoming dates together</h3>
        {dates.length ? <ul>
          {dates.map(({ title, day }) => <li key={`${day}:${title}`}>
            <Link className="lib-date-link" to={calendarHref(day)} state={{ back: true }} data-relationship-date={title}>
              <strong>{title}</strong>
              <span>{day === save.calendar.day ? 'Today' : dateWords(day, save.calendar)} ›</span>
            </Link>
          </li>)}
        </ul> : <p>No dates on the calendar yet.</p>}
        {canPlanWedding(love) && love.weddingDay !== undefined && love.weddingDay < today &&
          <Link className="lib-date-link" to={`/?sheet=calendar&weddingPlan=${encodeURIComponent(id)}&calendarDay=${today + 1}`} state={{ back: true }}>
            <strong>Wedding date passed</strong><span>Pick a new date ›</span>
          </Link>}
      </section>
    </div>
  </>
}
