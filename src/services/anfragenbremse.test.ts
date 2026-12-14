import { describe, it, expect } from 'vitest';
import { neueBremse } from './anfragenbremse';

const einstellung = { hoechstzahl: 3, fensterMs: 60_000 };

describe('Anfragen-Bremse', () => {
  it('lässt Anfragen bis zur Höchstzahl durch', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(true);
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(true);
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(true);
  });

  it('weist die Anfrage über der Höchstzahl ab', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(false);
  });

  it('zählt herunter', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    expect(bremse.pruefe('1.2.3.4', jetzt).uebrig).toBe(2);
    expect(bremse.pruefe('1.2.3.4', jetzt).uebrig).toBe(1);
    expect(bremse.pruefe('1.2.3.4', jetzt).uebrig).toBe(0);
  });

  it('beginnt nach Ablauf des Fensters von vorn', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(false);
    // eine Sekunde nach Fensterende
    expect(bremse.pruefe('1.2.3.4', jetzt + 61_000).erlaubt).toBe(true);
  });

  it('bremst andere Absender nicht mit', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('1.2.3.4', jetzt);
    expect(bremse.pruefe('1.2.3.4', jetzt).erlaubt).toBe(false);
    expect(bremse.pruefe('9.9.9.9', jetzt).erlaubt).toBe(true);
  });

  it('räumt abgelaufene Einträge weg', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    bremse.pruefe('1.2.3.4', jetzt);
    bremse.pruefe('5.6.7.8', jetzt);
    expect(bremse.groesse()).toBe(2);
    bremse.aufraeumen(jetzt + 61_000);
    expect(bremse.groesse()).toBe(0);
  });

  it('nennt das Ende des Fensters', () => {
    const bremse = neueBremse(einstellung);
    const jetzt = 1_000_000;
    expect(bremse.pruefe('1.2.3.4', jetzt).bis).toBe(jetzt + 60_000);
  });
});
