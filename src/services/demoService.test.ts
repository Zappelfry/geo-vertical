import { describe, it, expect } from 'vitest';
import { istDemoModus, istEingebettet, demoOrteAus, demoSucheAus, entfernungKm } from './demoService';

describe('istDemoModus', () => {
  it('erkennt den Parameter', () => {
    expect(istDemoModus('?demo=zurich&embed=1', false)).toBe(true);
  });

  it('ist ohne Parameter aus', () => {
    expect(istDemoModus('', false)).toBe(false);
  });

  it('ist im Demo-only-Build immer an, auch ohne Parameter', () => {
    expect(istDemoModus('', true)).toBe(true);
    expect(istDemoModus('?demo=irgendwas', true)).toBe(true);
  });

  it('ignoriert unbekannte Werte', () => {
    // Sonst könnte ein beliebiger Aufruf die echte Abfrage abschalten.
    expect(istDemoModus('?demo=irgendwas', false)).toBe(false);
  });
});

describe('istEingebettet', () => {
  it('erkennt embed=1', () => {
    expect(istEingebettet('?embed=1')).toBe(true);
  });
  it('ist ohne Parameter aus', () => {
    expect(istEingebettet('?demo=zurich')).toBe(false);
  });
});

describe('entfernungKm', () => {
  it('rechnet Zürich–Bern auf rund 95 km', () => {
    const km = entfernungKm({ lat: 47.3769, lng: 8.5417 }, { lat: 46.948, lng: 7.4474 });
    expect(km).toBeGreaterThan(90);
    expect(km).toBeLessThan(100);
  });

  it('gibt für denselben Punkt null zurück', () => {
    expect(entfernungKm({ lat: 47, lng: 8 }, { lat: 47, lng: 8 })).toBe(0);
  });
});

const daten = {
  standort: { lat: 47.3769, lng: 8.5417 },
  radiusKm: 50,
  orte: [
    { id: '1', name: 'Nahes Restaurant',  category: 'Restaurant', lat: 47.38, lng: 8.54 },
    { id: '2', name: 'Fernes Restaurant', category: 'Restaurant', lat: 47.90, lng: 9.50 },
    { id: '3', name: 'Museum Rietberg',   category: 'Museum',     lat: 47.379, lng: 8.542 },
  ],
} as any;

describe('demoOrteAus', () => {
  it('filtert nach Kategorie', () => {
    const r = demoOrteAus(daten, ['Restaurant'], 200);
    expect(r.map((o) => o.name)).toEqual(['Nahes Restaurant', 'Fernes Restaurant']);
  });

  it('filtert nach oberer Entfernungsgrenze', () => {
    const r = demoOrteAus(daten, ['Restaurant'], 10);
    expect(r.map((o) => o.name)).toEqual(['Nahes Restaurant']);
  });

  it('beachtet auch die untere Grenze', () => {
    // Der Von/Bis-Bereich der App blendet Nahes bewusst aus.
    const r = demoOrteAus(daten, ['Restaurant'], 200, 50);
    expect(r.map((o) => o.name)).toEqual(['Fernes Restaurant']);
  });

  it('gibt bei leerer Kategorienliste nichts zurück', () => {
    expect(demoOrteAus(daten, [], 200)).toEqual([]);
  });

  it('mischt keine fremden Kategorien hinein', () => {
    const r = demoOrteAus(daten, ['Museum'], 200);
    expect(r.map((o) => o.name)).toEqual(['Museum Rietberg']);
  });
});

describe('demoSucheAus', () => {
  it('findet unabhängig von Groß- und Kleinschreibung', () => {
    expect(demoSucheAus(daten, 'rietberg', 200).map((o) => o.name)).toEqual(['Museum Rietberg']);
  });

  it('gibt bei leerer Anfrage nichts zurück', () => {
    expect(demoSucheAus(daten, '   ', 200)).toEqual([]);
  });

  it('beachtet die Entfernungsgrenze', () => {
    expect(demoSucheAus(daten, 'Restaurant', 10).map((o) => o.name)).toEqual(['Nahes Restaurant']);
  });
});
