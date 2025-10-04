# Input-Validierung - Dokumentation

## Übersicht

Alle Benutzereingaben in der SPACE Metrics Anwendung werden mit **Zod** validiert, um SQL-Injection, XSS-Angriffe und Datenkorruption zu verhindern.

## Validierungsschemas

### 1. Survey (Umfrage)

**Datei**: `src/pages/Survey.tsx`

**Schema**:
```typescript
const surveySchema = z.object({
  satisfaction: z.number().int().min(1).max(5),
  wellbeing: z.number().int().min(1).max(5),
  collaboration: z.number().int().min(1).max(5),
  communication: z.number().int().min(1).max(5),
  infoAccess: z.number().int().min(1).max(5),
  meetingEff: z.number().int().min(1).max(5),
  workflowEff: z.number().int().min(1).max(5),
  toolEff: z.number().int().min(1).max(5),
  comments: z.string().max(5000).optional(),
});
```

**Validierte Felder**:
- Alle Bewertungen: 1-5 (Integer)
- Kommentare: Maximal 5000 Zeichen

### 2. Manual Metrics (Manuelle Metriken)

**Datei**: `src/components/admin/ManualMetrics.tsx`

**Schema**:
```typescript
const manualMetricsSchema = z.object({
  tasksCompleted: z.number().int().min(0).max(10000).optional().nullable(),
  storyPoints: z.number().int().min(0).max(10000).optional().nullable(),
  codeQuality: z.number().int().min(1).max(5).optional().nullable(),
  bugsFixed: z.number().int().min(0).max(10000).optional().nullable(),
  commits: z.number().int().min(0).max(100000).optional().nullable(),
  pullRequests: z.number().int().min(0).max(10000).optional().nullable(),
  codeReviews: z.number().int().min(0).max(10000).optional().nullable(),
  deployments: z.number().int().min(0).max(1000).optional().nullable(),
  notes: z.string().max(5000).optional(),
});
```

**Validierte Felder**:
- Performance Metriken: 0-10,000
- Code Quality: 1-5
- Commits: 0-100,000
- Notizen: Maximal 5000 Zeichen

### 3. Action Items (Sprint-Aufgaben)

**Datei**: `src/components/sprint/CreateActionItemDialog.tsx`

**Schema**:
```typescript
const actionItemSchema = z.object({
  titleDe: z.string().min(1).max(200),
  titleEn: z.string().min(1).max(200),
  descriptionDe: z.string().max(5000).optional(),
  descriptionEn: z.string().max(5000).optional(),
  estimatedEffort: z.number().int().min(0).max(1000).optional().nullable(),
});
```

**Validierte Felder**:
- Titel (DE/EN): 1-200 Zeichen (erforderlich)
- Beschreibung (DE/EN): Maximal 5000 Zeichen (optional)
- Geschätzter Aufwand: 0-1000 Stunden

## Client-seitige Validierung

Alle Formulare implementieren:
1. **Echtzeit-Feedback**: Zeichenzähler unter Textfeldern
2. **maxLength-Attribute**: HTML-native Begrenzung
3. **Zod-Validierung**: Vor Submit-Ausführung
4. **Toast-Benachrichtigungen**: Klare Fehlermeldungen

### Beispiel-Implementierung:

```tsx
<Textarea
  id="comments"
  value={comments}
  onChange={(e) => setComments(e.target.value)}
  maxLength={5000}
/>
<p className="text-xs text-muted-foreground">
  {comments.length}/5000 Zeichen
</p>
```

## Server-seitige Validierung

Zusätzlicher Schutz durch:
1. **RLS Policies**: Zugriffskontrolle auf Datenbankebene
2. **Foreign Keys**: Referenzielle Integrität
3. **NOT NULL Constraints**: Pflichtfelder in der Datenbank

## Sicherheitsmaßnahmen

### ✅ Implementiert:

- **SQL-Injection-Schutz**: Supabase verwendet parametrisierte Queries
- **XSS-Schutz**: Keine Verwendung von `dangerouslySetInnerHTML` mit User-Input
- **Längen-Limits**: Alle Textfelder haben maxLength
- **Type-Safety**: TypeScript + Zod für vollständige Typsicherheit
- **Input-Sanitization**: `.trim()` auf allen String-Inputs

### ❌ Nicht erlaubt:

- Direkte HTML-Eingabe
- Unbegrenzte Textfelder
- Unvalidierte Formular-Submissions
- Client-seitige Authentifizierungsprüfungen

## Fehlerbehandlung

Bei Validierungsfehlern:
1. Formular wird **nicht** abgeschickt
2. **Toast-Nachricht** mit spezifischem Fehler
3. Fokus auf fehlerhaftes Feld (optional)
4. **Keine** Daten werden an Datenbank gesendet

### Beispiel:
```typescript
const validation = surveySchema.safeParse(formData);

if (!validation.success) {
  const firstError = validation.error.errors[0];
  toast({
    title: "Validierungsfehler",
    description: firstError.message,
    variant: "destructive",
  });
  return;
}
```

## Maximale Zeichenlimits

| Feldtyp | Limit | Begründung |
|---------|-------|------------|
| Titel | 200 | Lesbarkeit & UI-Constraints |
| Beschreibungen | 5000 | Ausführliche Erklärungen möglich |
| Kommentare | 5000 | Feedback & Notizen |
| Namen (Teams, etc.) | 100 | Standard für Bezeichner |

## Wartung

Bei Änderungen an Formularen:
1. ✅ Zod-Schema aktualisieren
2. ✅ maxLength-Attribut setzen
3. ✅ Zeichenzähler hinzufügen
4. ✅ Fehlermeldungen auf Deutsch/Englisch
5. ✅ Toast-Notifications testen

## Best Practices

1. **Immer validieren**: Client **und** Server
2. **Früh validieren**: Vor API-Calls
3. **Klare Fehler**: Nutzerfreundliche Meldungen
4. **Type-Safety**: TypeScript + Zod kombinieren
5. **DRY-Prinzip**: Schemas wiederverwenden

## Bekannte Einschränkungen

- Zod-Validierung nur auf client-side
- Server-side validation durch Datenbank-Constraints
- Keine Echtzeit-Validierung während Eingabe (nur bei Submit)

## Zukünftige Verbesserungen

- [ ] Echtzeit-Validierung während Eingabe
- [ ] Komplexere Regex-Validierung für Email-Formate
- [ ] Server-side Zod-Validierung in Edge Functions
- [ ] Rate-Limiting für Formular-Submissions
