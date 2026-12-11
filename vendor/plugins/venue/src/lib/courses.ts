// Courses (pure, tested): when the venue has them on, the waiter sends ("fires") each course to the
// kitchen and bar; lines of a course not yet sent are held and the stations list them as held.

/** 0 = no course (goes at once: drinks, anything); then starters, mains, desserts. */
export const COURSES = [0, 1, 2, 3] as const;
export type Course = (typeof COURSES)[number];
export const LAST_COURSE = 3;

export const isCourse = (v: unknown): v is Course => COURSES.includes(v as Course);

/** The course a line gets: the item's, or 0 when the venue has courses off. */
export const lineCourse = (on: boolean, itemCourse: number): number =>
  on && isCourse(itemCourse) ? itemCourse : 0;

/** True while a line waits for its course to be sent. */
export const isHeld = (course: number, fired: number): boolean => course > 0 && course > fired;

/** The course "Send next course" would send: the lowest held one that has a line, or null. */
export function nextCourse(lines: { course: number }[], fired: number): number | null {
  const held = lines.filter((l) => isHeld(l.course, fired)).map((l) => l.course);
  return held.length ? Math.min(...held) : null;
}
