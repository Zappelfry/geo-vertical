/**
 * Anfragen-Bremse für die kostenpflichtigen Google-Endpunkte.
 *
 * Sobald die App öffentlich erreichbar ist und den API-Schlüssel trägt, kann
 * jeder, der die Adresse kennt, Abfragen auslösen — und damit Kosten
 * verursachen. Diese Bremse deckelt das je Absender.
 *
 * Sie ersetzt **kein** Nutzerkonto: Sie begrenzt Stoßverkehr, unterscheidet
 * aber keine Personen. Das vollständige Kontingent je Nutzer kommt mit der
 * Registrierung (siehe MVP-Abgrenzung der Webseiten-Spezifikation).
 *
 * Absichtlich im Arbeitsspeicher: Nach einem Neustart ist die Zählung leer.
 * Für den Zweck reicht das, und es hält den Betrieb einfach.
 */

export interface Bremsstand {
  /** Wie viele Anfragen im laufenden Fenster noch frei sind. */
  uebrig: number;
  /** Wann das Fenster endet (Zeitstempel in Millisekunden). */
  bis: number;
}

interface Eintrag {
  anzahl: number;
  fensterStart: number;
}

export interface Bremseinstellung {
  /** Höchstzahl Anfragen je Absender im Fenster. */
  hoechstzahl: number;
  /** Fensterlänge in Millisekunden. */
  fensterMs: number;
}

export const STANDARD: Bremseinstellung = {
  // Großzügig für echte Nutzung, eng genug gegen Dauerabfragen:
  // Eine Sitzung mit Herumprobieren kommt auf wenige Dutzend Anfragen.
  hoechstzahl: 60,
  fensterMs: 60 * 60 * 1000,
};

export function neueBremse(einstellung: Bremseinstellung = STANDARD) {
  const staende = new Map<string, Eintrag>();

  /**
   * Prüft und zählt in einem Schritt.
   * `erlaubt: false` bedeutet: Anfrage abweisen.
   */
  function pruefe(absender: string, jetzt: number = Date.now()): { erlaubt: boolean } & Bremsstand {
    const vorhanden = staende.get(absender);

    if (!vorhanden || jetzt - vorhanden.fensterStart >= einstellung.fensterMs) {
      staende.set(absender, { anzahl: 1, fensterStart: jetzt });
      return {
        erlaubt: true,
        uebrig: einstellung.hoechstzahl - 1,
        bis: jetzt + einstellung.fensterMs,
      };
    }

    const bis = vorhanden.fensterStart + einstellung.fensterMs;

    if (vorhanden.anzahl >= einstellung.hoechstzahl) {
      return { erlaubt: false, uebrig: 0, bis };
    }

    vorhanden.anzahl += 1;
    return {
      erlaubt: true,
      uebrig: einstellung.hoechstzahl - vorhanden.anzahl,
      bis,
    };
  }

  /** Entfernt abgelaufene Einträge, damit die Karte nicht wächst. */
  function aufraeumen(jetzt: number = Date.now()) {
    for (const [absender, eintrag] of staende) {
      if (jetzt - eintrag.fensterStart >= einstellung.fensterMs) staende.delete(absender);
    }
  }

  return { pruefe, aufraeumen, groesse: () => staende.size };
}
