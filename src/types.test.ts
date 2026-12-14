import { describe, it, expect } from 'vitest';
import { teststandortAus } from './types';

describe('teststandortAus', () => {
  it('liest "lat,lng"', () => {
    expect(teststandortAus('47.5, 8.25')).toEqual({ lat: 47.5, lng: 8.25 });
  });
  it('fällt ohne Angabe auf Berlin zurück', () => {
    expect(teststandortAus(undefined)).toEqual({ lat: 52.5163, lng: 13.3777 });
  });
  it('fällt bei Unsinn auf Berlin zurück', () => {
    expect(teststandortAus('abc')).toEqual({ lat: 52.5163, lng: 13.3777 });
    expect(teststandortAus('95,10')).toEqual({ lat: 52.5163, lng: 13.3777 });
  });
});
