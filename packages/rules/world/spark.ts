// The Farm's own Spark pace (docs/life.md, "The Farm's own Spark pace"): what time together fills, over Life's shared table. Food
// from the farms carries real colour, so a meal and a supper are worth more, and a festival is all colour. The game passes it to
// uma-life's `tuneLife` as it starts (apps/web/src/days/projects.ts); the design export charts it.
import type { TuningOverrides } from '@luismlorenzana/uma-life'

export const FARM_TUNING = { bar: { eat: 25, supper: 30, festival: 30 } } as const satisfies TuningOverrides
