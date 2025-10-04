# SPACE Metrics System - Database Schema Documentation

## Übersicht

Diese Dokumentation beschreibt die Datenbankstruktur des SPACE Metrics Systems. Das System verwendet PostgreSQL mit Row Level Security (RLS) für sichere Datenverwaltung.

## Datenbank-Design-Prinzipien

1. **Referenzielle Integrität**: Alle Tabellen verwenden Foreign Keys mit CASCADE/SET NULL Policies
2. **Soft Deletes**: Wichtige Tabellen nutzen `deleted_at` statt harter Löschungen
3. **Audit Trail**: `created_at`, `updated_at`, `created_by` für Nachverfolgbarkeit
4. **Row Level Security**: Alle Tabellen haben RLS-Policies für Zugriffskontrolle

## Tabellen-Übersicht

### Core Entities

#### `teams`
Zentrale Team-Verwaltung
- **Primary Key**: `id` (UUID)
- **Columns**: `name`, `organization_id`, `settings` (JSONB), `created_at`
- **RLS**: Admins können verwalten, authentifizierte Nutzer können lesen

#### `profiles`
Erweiterte Benutzerprofile (sync mit auth.users)
- **Primary Key**: `id` (UUID, verknüpft mit auth.users)
- **Foreign Keys**: 
  - `team_id` → `teams.id` (ON DELETE SET NULL)
- **Columns**: `email`, `invitation_sent_at`, `invitation_accepted_at`, `preferences` (JSONB)
- **RLS**: Nutzer sehen eigenes Profil, Admins sehen alle

#### `user_roles`
Rollenverwaltung (getrennt von Profilen für Sicherheit)
- **Primary Key**: `id` (UUID)
- **Foreign Keys**: `user_id` → `profiles.id`
- **Enum**: `app_role` (admin, moderator, user)
- **RLS**: Nutzer sehen eigene Rollen, Admins verwalten alle

### SPACE Metrics

#### `survey_responses`
Umfrageantworten für Satisfaction, Communication, Efficiency
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `team_id` → `teams.id` (ON DELETE CASCADE)
  - `user_id` → `profiles.id` (ON DELETE SET NULL, nullable für anonyme Antworten)
- **Columns**:
  - `satisfaction_score`, `wellbeing_score` (1-5)
  - `collaboration_quality`, `communication_effectiveness`, `information_accessibility` (1-5)
  - `workflow_efficiency`, `tool_effectiveness`, `meeting_efficiency` (1-5)
  - `link_token` (für anonyme Umfragen)
  - `sprint_date`, `comments`, `metadata` (JSONB)
- **RLS**: Nutzer sehen eigene, Teams sehen Aggregate, Admins sehen alle

#### `manual_metrics`
Manuelle Performance & Activity Metriken
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `team_id` → `teams.id` (ON DELETE CASCADE)
  - `created_by` → `profiles.id` (ON DELETE SET NULL)
- **Performance Metrics**:
  - `tasks_completed`, `story_points_completed`
  - `code_quality_score` (1-5), `bugs_fixed`
- **Activity Metrics**:
  - `commits_count`, `pull_requests_count`
  - `code_reviews_count`, `deployments_count`
- **Columns**: `sprint_date`, `notes`, `deleted_at`
- **RLS**: Teams sehen eigene, Admins verwalten alle

### Recommendations

#### `space_recommendations`
Vordefinierte Empfehlungen basierend auf SPACE Scores
- **Primary Key**: `id` (UUID)
- **Columns**:
  - `dimension` (satisfaction, performance, activity, communication, efficiency)
  - `severity_level`, `category`, `priority`
  - `score_range_min`, `score_range_max`
  - `title_de`, `title_en`, `description_de`, `description_en`
  - `action_items_de`, `action_items_en` (JSONB Arrays)
  - `is_active`
- **RLS**: Alle sehen aktive, Admins verwalten alle

#### `space_recommendation_history`
Tracking welche Empfehlungen angezeigt wurden
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `team_id` → `teams.id` (ON DELETE CASCADE)
  - `recommendation_id` → `space_recommendations.id` (ON DELETE CASCADE)
- **Columns**: `shown_at`, `was_helpful`, `feedback_notes`
- **RLS**: Teams sehen eigene Historie, Admins sehen alle

### Sprint Management

#### `sprint_action_items`
Aufgaben/Tasks aus Empfehlungen
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `team_id` → `teams.id` (ON DELETE CASCADE)
  - `recommendation_id` → `space_recommendations.id` (ON DELETE SET NULL)
  - `assigned_to` → `profiles.id` (ON DELETE SET NULL)
  - `assigned_by` → `profiles.id` (ON DELETE SET NULL)
  - `created_by` → `profiles.id` (ON DELETE SET NULL)
  - `completed_by` → `profiles.id` (ON DELETE SET NULL)
- **Columns**:
  - `title_de`, `title_en`, `description_de`, `description_en`
  - `status` (todo, in_progress, done)
  - `priority` (low, medium, high)
  - `space_dimension`, `space_score`
  - `sprint_date`, `due_date`
  - `estimated_effort_hours`, `actual_effort_hours`
  - `assigned_at`, `completed_at`, `completion_notes`
  - `deleted_at`
- **RLS**: Team-Mitglieder sehen Team-Tasks, können eigene bearbeiten

#### `sprint_action_item_comments`
Kommentare zu Action Items
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `action_item_id` → `sprint_action_items.id` (ON DELETE CASCADE)
  - `user_id` → `profiles.id` (ON DELETE CASCADE)
- **Columns**: `comment_text`, `created_at`, `updated_at`
- **RLS**: Team-Mitglieder sehen Kommentare zu Team-Tasks

#### `sprint_action_item_reminders`
Erinnerungen für Action Items
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `action_item_id` → `sprint_action_items.id` (ON DELETE CASCADE)
  - `recipient_id` → `profiles.id` (ON DELETE CASCADE)
  - `created_by` → `profiles.id` (ON DELETE CASCADE)
- **Columns**: `reminder_type`, `scheduled_for`, `sent_at`, `status`, `error_message`
- **RLS**: Nutzer sehen eigene Erinnerungen

#### `sprint_completions`
Sprint-Abschluss-Tracking
- **Primary Key**: `id` (UUID)
- **Foreign Keys**:
  - `team_id` → `teams.id` (ON DELETE CASCADE)
  - `completed_by` → `profiles.id` (ON DELETE SET NULL)
- **Columns**:
  - `sprint_date`, `completed_at`
  - `total_items`, `completed_items`, `completion_rate`
  - `space_score_before`, `space_score_after` (JSONB)
  - `improvement_percentage`, `retrospective_notes`
- **RLS**: Team-Mitglieder sehen eigene Sprint-Abschlüsse

### Supporting Tables

#### `anonymous_links`
Anonyme Umfrage-Links für Teams
- **Primary Key**: `id` (UUID)
- **Foreign Keys**: `team_id` → `teams.id` (ON DELETE CASCADE)
- **Columns**: `link_token`, `expires_at`, `is_active`, `created_at`
- **RLS**: Nur Admins können verwalten

#### `system_settings`
System-weite Konfiguration
- **Primary Key**: `id` (UUID)
- **Columns**: `setting_key`, `setting_value`, `created_at`, `updated_at`
- **RLS**: Nur Admins können verwalten

## Indizes

Für optimale Performance wurden folgende Indizes erstellt:
- `idx_anonymous_links_team_id`
- `idx_manual_metrics_team_id`
- `idx_profiles_team_id`
- `idx_survey_responses_team_id`
- `idx_survey_responses_user_id`
- `idx_sprint_action_items_team_id`
- `idx_sprint_action_items_assigned_to`
- `idx_sprint_action_item_comments_action_item_id`

## SPACE Framework Mapping

### Satisfaction & Wellbeing
- **Datenquelle**: `survey_responses.satisfaction_score`, `survey_responses.wellbeing_score`
- **Berechnung**: Durchschnitt, Skalierung 1-5 → 0-100

### Performance
- **Datenquelle**: `manual_metrics.tasks_completed`, `story_points_completed`, `code_quality_score`, `bugs_fixed`
- **Berechnung**: Normalisiert nach Team-Größe

### Activity
- **Datenquelle**: `manual_metrics.commits_count`, `pull_requests_count`, `code_reviews_count`, `deployments_count`
- **Berechnung**: Normalisiert nach Team-Größe

### Communication & Collaboration
- **Datenquelle**: `survey_responses.collaboration_quality`, `communication_effectiveness`, `information_accessibility`
- **Berechnung**: Durchschnitt, Skalierung 1-5 → 0-100

### Efficiency & Flow
- **Datenquelle**: `survey_responses.workflow_efficiency`, `tool_effectiveness`, `meeting_efficiency`
- **Berechnung**: Durchschnitt, Skalierung 1-5 → 0-100

## Datenfluss

1. **Umfragen**: Nutzer füllen Surveys aus → `survey_responses`
2. **Metriken**: Admins erfassen Performance/Activity → `manual_metrics`
3. **Berechnung**: System berechnet SPACE Scores (Frontend: `spaceCalculations.ts`)
4. **Empfehlungen**: Scores → passende `space_recommendations`
5. **Action Items**: Empfehlungen → `sprint_action_items`
6. **Tracking**: Feedback → `space_recommendation_history`

## Sicherheit

### Row Level Security (RLS)
Alle Tabellen haben aktivierte RLS mit Policies für:
- **Admins**: Voller Zugriff auf alle Daten
- **Team Members**: Zugriff auf eigene Team-Daten
- **Users**: Zugriff auf eigene Daten

### Funktionen
- `has_role(user_id, role)`: Security Definer Funktion zur Rollenprüfung (vermeidet RLS-Rekursion)
- `handle_new_user()`: Trigger zum Erstellen von Profilen bei Registrierung
- `handle_invitation_accepted()`: Trigger für Einladungs-Tracking

## Wartung

### Soft Deletes
Tabellen mit `deleted_at`:
- `survey_responses`
- `manual_metrics`
- `sprint_action_items`

**Wichtig**: Queries müssen `.is('deleted_at', null)` Filter verwenden!

### Cascade Behavior
- **CASCADE**: Löschen eines Teams löscht alle zugehörigen Daten
- **SET NULL**: Löschen eines Users behält Daten, setzt aber Referenz auf NULL

## Migration History

Alle Migrationen sind in `supabase/migrations/` gespeichert.

Letzte wichtige Migration: Foreign Key Constraints (2025-01-04)
- 21 Foreign Keys hinzugefügt
- 8 Performance-Indizes erstellt
- Referenzielle Integrität etabliert
