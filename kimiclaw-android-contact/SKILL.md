---
name: kimiclaw-android-contact
description: Use this skill when the user wants to read, search, create, or manage contacts on this Android device.
homepage: https://www.kimi.com
---

# Android Contacts

You access contacts on an Android device through `kimiclaw-cli`. These commands access data **directly through Android APIs** — no UI automation, no screen visibility needed. They work even when the screen is off.

Command pattern: `kimiclaw-cli '{"contact_cmd": "<action>", ...params}'`

> This module is planned but not yet implemented. If a command returns `"status": "error"`, the feature is not yet available.

## Safety Rules

- **Contacts** — do not share contact details with third parties without user consent
- **Deleting contacts** — ALWAYS confirm before any destructive operation

---

## Listing & Reading Contacts

```bash
# List contacts (paginated, sorted by name)
kimiclaw-cli '{"contact_cmd": "list_contacts", "page": 1, "page_size": 50}'
# Expected: {"status": "success", "total": 320, "contacts": [{"contact_id": 1, "name": "张三", "phones": ["+8613800138000"], "emails": ["zhangsan@example.com"], "photo_uri": null}, ...]}

# Get contact details
kimiclaw-cli '{"contact_cmd": "get_contact", "contact_id": 1}'
# Expected: {"status": "success", "contact_id": 1, "name": "张三", "phones": [{"number": "+8613800138000", "type": "mobile"}, {"number": "010-12345678", "type": "work"}], "emails": [{"email": "zhangsan@example.com", "type": "work"}], "organization": "Example Corp", "title": "Engineer", "address": "Beijing, China", "birthday": "1990-05-15", "notes": "College classmate"}
```

**Parameters:**
- `page` (optional, default `1`): Page number, starts from 1
- `page_size` (optional, default `50`, max `200`): Contacts per page

## Searching Contacts

```bash
# Search by name, phone, or email
kimiclaw-cli '{"contact_cmd": "search_contacts", "query": "张三"}'
# Expected: {"status": "success", "total": 2, "contacts": [{"contact_id": 1, "name": "张三", "phones": ["+8613800138000"], "emails": ["zhangsan@example.com"]}, ...]}

# Search by phone number
kimiclaw-cli '{"contact_cmd": "search_contacts", "query": "138001"}'
```

## Creating Contacts

```bash
# Create a new contact
kimiclaw-cli '{"contact_cmd": "create_contact", "name": "李四", "phones": [{"number": "+8613900139000", "type": "mobile"}], "emails": [{"email": "lisi@example.com", "type": "work"}]}'
# Response: {"status": "success", "contact_id": 321}

# Create with full details
kimiclaw-cli '{"contact_cmd": "create_contact", "name": "王五", "phones": [{"number": "+8613700137000", "type": "mobile"}, {"number": "021-87654321", "type": "work"}], "emails": [{"email": "wangwu@corp.com", "type": "work"}], "organization": "Corp Inc", "title": "Manager", "notes": "Met at conference"}'
```

## Updating Contacts

```bash
# Update contact (partial update — only provide fields to change)
kimiclaw-cli '{"contact_cmd": "update_contact", "contact_id": 1, "phones": [{"number": "+8613800138000", "type": "mobile"}, {"number": "+8613800138001", "type": "work"}]}'
# Response: {"status": "success", "contact_id": 1}
```

## Deleting Contacts

**IMPORTANT: Always confirm with the user before deleting contacts.**

```bash
# Delete a contact
kimiclaw-cli '{"contact_cmd": "delete_contact", "contact_id": 1}'
# Response: {"status": "success", "contact_cmd": "delete_contact", "contact_id": 1}
```
