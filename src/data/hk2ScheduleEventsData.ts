import rawEvents from './hk2ScheduleEvents.json';
import type { Hk2ScheduleEvent } from './hk2ScheduleData';

export const HK2_SCHEDULE_EVENTS: Hk2ScheduleEvent[] = rawEvents as Hk2ScheduleEvent[];
