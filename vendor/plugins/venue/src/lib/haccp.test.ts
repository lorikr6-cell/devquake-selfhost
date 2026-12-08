import { describe, expect, it } from 'vitest';
import { checkLimits, checkRecord, formatTemp, inRange, parseTemp, todayStatus } from './haccp';

describe('temperatures', () => {
  it('reads degrees to tenths', () => {
    expect(parseTemp('4')).toBe(40);
    expect(parseTemp('4,5')).toBe(45);
    expect(parseTemp(' -18 °C')).toBe(-180);
    expect(parseTemp('-0.5')).toBe(-5);
    expect(parseTemp(3.5)).toBe(35);
  });
  it('refuses what is not a temperature or is out of reach', () => {
    for (const bad of ['', 'cold', '4.55', '4..5', '1500.1', '-61', '--3', null, undefined])
      expect(parseTemp(bad), String(bad)).toBeNull();
    expect(parseTemp('150')).toBe(1500);
    expect(parseTemp('-60')).toBe(-600);
  });
  it('writes tenths back', () => {
    expect(formatTemp(45)).toBe('4.5');
    expect(formatTemp(-180)).toBe('-18');
    expect(formatTemp(0)).toBe('0');
  });
  it('knows the limits', () => {
    expect(inRange(50, { min: 0, max: 50 })).toBe(true);
    expect(inRange(51, { min: 0, max: 50 })).toBe(false);
    expect(checkLimits('freezer', {})).toEqual({ min: -300, max: -180 });
    expect(checkLimits('fridge', { min: '1', max: '4' })).toEqual({ min: 10, max: 40 });
    expect(checkLimits('fridge', { min: '5', max: '1' })).toBeNull();
    expect(checkLimits('fridge', { min: '1' })).toBeNull();
  });
});

describe('a check', () => {
  const fridge = { kind: 'fridge' as const, min: 0, max: 50 };
  it('is in order inside the limits', () => {
    expect(checkRecord(fridge, { value: '4' })).toEqual({
      ok: true,
      value: { valueTenths: 40, ok: true, note: null, name: null },
    });
  });
  it('needs a temperature, and a corrective action when it is out of range', () => {
    expect(checkRecord(fridge, {})).toEqual({ ok: false, error: 'haccpValue' });
    expect(checkRecord(fridge, { value: '9' })).toEqual({ ok: false, error: 'haccpAction' });
    expect(checkRecord(fridge, { value: '9', note: 'ab' })).toEqual({
      ok: false,
      error: 'haccpAction',
    });
    expect(checkRecord(fridge, { value: '9', note: ' moved food to fridge 2 ' })).toEqual({
      ok: true,
      value: { valueTenths: 90, ok: false, note: 'moved food to fridge 2', name: null },
    });
  });
  it('uses the kind’s usual limits when the point has none', () => {
    const freezer = { kind: 'freezer' as const, min: null, max: null };
    expect(checkRecord(freezer, { value: '-20' }).ok).toBe(true);
    expect(checkRecord(freezer, { value: '-10' })).toEqual({ ok: false, error: 'haccpAction' });
  });
  it('records a cleaning task as done', () => {
    expect(checkRecord({ kind: 'cleaning', min: null, max: null }, {})).toEqual({
      ok: true,
      value: { valueTenths: null, ok: true, note: null, name: null },
    });
  });
  it('checks a delivery: supplier, optional temperature, a reason when refused', () => {
    expect(checkRecord(null, {})).toEqual({ ok: false, error: 'haccpSupplier' });
    expect(checkRecord(null, { supplier: 'Meat Co', value: 'warm' })).toEqual({
      ok: false,
      error: 'haccpValue',
    });
    expect(checkRecord(null, { supplier: 'Meat Co', accepted: false })).toEqual({
      ok: false,
      error: 'haccpNote',
    });
    expect(checkRecord(null, { supplier: ' Meat  Co ', value: '3', accepted: true })).toEqual({
      ok: true,
      value: { valueTenths: 30, ok: true, note: null, name: 'Meat Co' },
    });
    expect(checkRecord(null, { supplier: 'Meat Co', accepted: false, note: 'too warm' }).ok).toBe(
      true,
    );
  });
});

describe('todayStatus', () => {
  it('counts the day’s checks against what is due and flags the newest bad one', () => {
    const points = [
      { id: 1, kind: 'fridge' as const },
      { id: 2, kind: 'cleaning' as const },
      { id: 3, kind: 'freezer' as const },
    ];
    const checks = [
      { pointId: 1, ok: true, at: '2026-11-11T08:00:00Z' },
      { pointId: 1, ok: false, at: '2026-11-11T16:00:00Z' },
      { pointId: 2, ok: true, at: '2026-11-11T09:00:00Z' },
    ];
    expect(todayStatus(points, checks)).toEqual([
      { pointId: 1, done: 2, due: 2, alert: true },
      { pointId: 2, done: 1, due: 1, alert: false },
      { pointId: 3, done: 0, due: 2, alert: false },
    ]);
  });
});
