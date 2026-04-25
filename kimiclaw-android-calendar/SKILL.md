---
name: kimiclaw-android-calendar
description: Use this skill when the user wants to read, search, create, or manage calendar events on this Android device.
homepage: https://www.kimi.com
---

# Android Calendar

You access calendar events on an Android device through `kimiclaw-cli`. These commands access data **directly through Android APIs** — no UI automation, no screen visibility needed. They work even when the screen is off.

Command pattern: `kimiclaw-cli '{"calendar_cmd": "<action>", ...params}'`

> This module is planned but not yet implemented. If a command returns `"status": "error"`, the feature is not yet available.

## Safety Rules

- **Deleting events** — ALWAYS confirm before any destructive operation
- **Modifying shared calendars** — confirm with user, changes may affect other attendees

---

## Listing Calendars

```bash
# List calendars on the device
kimiclaw-cli '{"calendar_cmd": "list_calendars"}'
# Expected: {"status": "success", "calendars": [{"id": 1, "name": "My Calendar", "account_name": "user@gmail.com", "color": "#4285F4"}]}
```

## Reading Events

```bash
# List upcoming events in a date range
kimiclaw-cli '{"calendar_cmd": "list_events", "calendar_id": 1, "from": "2026-03-29", "to": "2026-04-05"}'
# Expected: {"status": "success", "events": [{"event_id": 456, "title": "Team Standup", "start": "2026-03-30T09:00:00+08:00", "end": "2026-03-30T09:30:00+08:00", "location": "Meeting Room A", "all_day": false, "calendar_id": 1}, ...]}

# Get event details
kimiclaw-cli '{"calendar_cmd": "get_event", "event_id": 456}'
# Expected: {"status": "success", "event_id": 456, "title": "Team Standup", "start": "...", "end": "...", "location": "...", "description": "Weekly sync", "all_day": false, "recurrence": "FREQ=WEEKLY;BYDAY=MO", "attendees": [{"name": "张三", "email": "zhangsan@example.com", "status": "accepted"}], "reminders": [{"method": "alert", "minutes": 10}]}

# Search events by keyword
kimiclaw-cli '{"calendar_cmd": "search_events", "query": "standup", "from": "2026-03-01", "to": "2026-03-31"}'
```

**Parameters:**
- `calendar_id` (optional): Filter by specific calendar, omit for all calendars
- `from` / `to` (required for `list_events`): Date range, format `YYYY-MM-DD`
- `query` (required for `search_events`): Text to search in event title/description

## Creating Events

```bash
# Create a new event
kimiclaw-cli '{"calendar_cmd": "create_event", "calendar_id": 1, "title": "Lunch with Client", "start": "2026-04-01T12:00:00+08:00", "end": "2026-04-01T13:00:00+08:00", "location": "Restaurant", "description": "Discuss Q2 plans"}'
# Response: {"status": "success", "event_id": 789}

# Create an all-day event
kimiclaw-cli '{"calendar_cmd": "create_event", "calendar_id": 1, "title": "Holiday", "start": "2026-04-05", "end": "2026-04-05", "all_day": true}'

# Create event with reminders
kimiclaw-cli '{"calendar_cmd": "create_event", "calendar_id": 1, "title": "Flight", "start": "2026-04-10T08:00:00+08:00", "end": "2026-04-10T11:00:00+08:00", "reminders": [{"method": "alert", "minutes": 60}, {"method": "alert", "minutes": 1440}]}'
```

## Updating Events

```bash
# Update event (partial update — only provide fields to change)
kimiclaw-cli '{"calendar_cmd": "update_event", "event_id": 456, "title": "Team Standup (Moved)", "start": "2026-03-30T10:00:00+08:00", "end": "2026-03-30T10:30:00+08:00"}'
# Response: {"status": "success", "event_id": 456}
```

## Deleting Events

**IMPORTANT: Always confirm with the user before deleting events.**

```bash
# Delete an event
kimiclaw-cli '{"calendar_cmd": "delete_event", "event_id": 456}'
# Response: {"status": "success", "calendar_cmd": "delete_event", "event_id": 456}
```
