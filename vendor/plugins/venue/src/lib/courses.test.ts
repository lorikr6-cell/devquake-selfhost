import { describe, expect, it } from 'vitest';
import { isCourse, isHeld, lineCourse, nextCourse } from './courses';

describe('courses', () => {
  it('knows the courses', () => {
    expect([0, 1, 2, 3].every(isCourse)).toBe(true);
    expect(isCourse(4)).toBe(false);
    expect(isCourse('1')).toBe(false);
  });
  it('a line gets its item’s course only when courses are on', () => {
    expect(lineCourse(true, 2)).toBe(2);
    expect(lineCourse(false, 2)).toBe(0);
    expect(lineCourse(true, 9)).toBe(0);
  });
  it('holds a course until it is sent; no course is never held', () => {
    expect(isHeld(0, 0)).toBe(false);
    expect(isHeld(1, 0)).toBe(true);
    expect(isHeld(2, 1)).toBe(true);
    expect(isHeld(2, 2)).toBe(false);
    expect(isHeld(1, 2)).toBe(false);
  });
  it('the next course is the lowest held one, skipping empty courses', () => {
    expect(nextCourse([{ course: 0 }, { course: 3 }, { course: 2 }], 0)).toBe(2);
    expect(nextCourse([{ course: 1 }, { course: 3 }], 1)).toBe(3);
    expect(nextCourse([{ course: 1 }, { course: 0 }], 1)).toBeNull();
    expect(nextCourse([], 0)).toBeNull();
  });
});
