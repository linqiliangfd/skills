---
name: kimiclaw-android-sms
description: Use this skill when the user wants to read, search, send, or manage SMS/MMS messages on this Android device.
homepage: https://www.kimi.com
---

# Android SMS

You access SMS/MMS messages on an Android device through `kimiclaw-cli`. These commands access data **directly through Android APIs** — no UI automation, no screen visibility needed. They work even when the screen is off.

Command pattern: `kimiclaw-cli '{"sms_cmd": "<action>", ...params}'`

> This module is planned but not yet implemented. If a command returns `"status": "error"`, the feature is not yet available.

## Safety Rules

- **Sending SMS** — ALWAYS confirm with user before sending
- **Deleting messages** — ALWAYS confirm before any destructive operation
- **Verification codes** — treat as sensitive, do not share with third parties

---

## Reading Conversations & Messages

```bash
# List recent conversations (sorted by latest message)
kimiclaw-cli '{"sms_cmd": "list_conversations", "page": 1, "page_size": 20}'
# Expected: {"status": "success", "total": 85, "conversations": [{"thread_id": 1, "address": "+8613800138000", "contact_name": "张三", "snippet": "好的明天见", "date": "2026-03-29T10:00:00+08:00", "message_count": 42, "unread_count": 0}, ...]}

# List messages in a conversation (newest first, paginated)
kimiclaw-cli '{"sms_cmd": "list_messages", "thread_id": 1, "page": 1, "page_size": 50}'
# Expected: {"status": "success", "total": 42, "messages": [{"message_id": 123, "address": "+8613800138000", "contact_name": "张三", "body": "好的明天见", "date": "2026-03-29T10:00:00+08:00", "type": "inbox", "is_read": true, "is_mms": false}, ...]}
# type: "inbox" (received) | "sent" | "draft" | "outbox" | "failed"

# Read a single message
kimiclaw-cli '{"sms_cmd": "read_message", "message_id": 123}'
# Expected: {"status": "success", "message_id": 123, "thread_id": 1, "address": "+8613800138000", "contact_name": "张三", "body": "好的明天见", "date": "2026-03-29T10:00:00+08:00", "type": "inbox", "is_read": true, "is_mms": false}
```

**Parameters:**
- `thread_id` (required for `list_messages`): Conversation thread ID from `list_conversations`
- `page` (optional, default `1`): Page number, starts from 1
- `page_size` (optional, default `20`, max `100`): Messages per page

## Searching Messages

```bash
# Search message content across all conversations
kimiclaw-cli '{"sms_cmd": "search_messages", "query": "验证码", "page": 1, "page_size": 20}'
# Expected: {"status": "success", "total": 15, "messages": [{"message_id": 456, "thread_id": 3, "address": "10086", "contact_name": null, "body": "您的验证码是 8832...", "date": "...", "type": "inbox"}, ...]}

# Search by address/phone number
kimiclaw-cli '{"sms_cmd": "search_messages", "address": "+8613800138000", "page": 1, "page_size": 20}'

# Search within a date range
kimiclaw-cli '{"sms_cmd": "search_messages", "query": "发货", "date_from": "2026-03-01", "date_to": "2026-03-31", "page": 1, "page_size": 20}'
```

**Parameters:**
- `query` (optional): Text to search in message body
- `address` (optional): Filter by phone number
- `date_from` / `date_to` (optional): Date range filter, format `YYYY-MM-DD`
- At least one of `query` or `address` is required

## Marking & Managing

```bash
# Mark messages as read (batch)
kimiclaw-cli '{"sms_cmd": "mark_read", "message_ids": [123, 124, 125]}'
# Response: {"status": "success", "sms_cmd": "mark_read", "affected_count": 3}

# Mark messages as unread
kimiclaw-cli '{"sms_cmd": "mark_unread", "message_ids": [123]}'

# Mark entire conversation as read
kimiclaw-cli '{"sms_cmd": "mark_conversation_read", "thread_id": 1}'
```

## Deleting

**IMPORTANT: Always confirm with the user before deleting messages.**

```bash
# Delete specific messages
kimiclaw-cli '{"sms_cmd": "delete_messages", "message_ids": [123, 124]}'
# Response: {"status": "success", "sms_cmd": "delete_messages", "affected_count": 2}

# Delete entire conversation
kimiclaw-cli '{"sms_cmd": "delete_conversation", "thread_id": 1}'
```

## Sending SMS

**IMPORTANT: Always confirm with the user before sending SMS messages.**

```bash
# Send SMS to a single recipient
kimiclaw-cli '{"sms_cmd": "send_sms", "to": "+8613800138000", "body": "明天下午三点开会，别忘了。"}'
# Response: {"status": "success", "sms_cmd": "send_sms", "message_id": 789}

# Send SMS to multiple recipients
kimiclaw-cli '{"sms_cmd": "send_sms", "to": ["+8613800138000", "+8613900139000"], "body": "周末聚餐取消了，改到下周。"}'
# Response: {"status": "success", "sms_cmd": "send_sms", "sent_count": 2, "message_ids": [789, 790]}

# Reply within a conversation thread
kimiclaw-cli '{"sms_cmd": "send_sms", "to": "+8613800138000", "body": "收到，谢谢！", "thread_id": 1}'
```

**Parameters:**
- `to` (required): Phone number string or array of phone numbers
- `body` (required): Message text content
- `thread_id` (optional): Associate with existing conversation thread

**Best practice:** Tell the user the recipient and message content, and only send after explicit user confirmation.

## MMS (Multimedia Messages)

```bash
# Get MMS parts (images, video, etc.)
kimiclaw-cli '{"sms_cmd": "get_mms_parts", "message_id": 456}'
# Expected: {"status": "success", "message_id": 456, "parts": [{"part_id": 1, "content_type": "image/jpeg", "filename": "photo.jpg", "size": 204800}, {"part_id": 2, "content_type": "text/plain", "text": "看看这张照片"}]}

# Download MMS attachment
kimiclaw-cli '{"sms_cmd": "download_mms_part", "message_id": 456, "part_id": 1}'
# Response: {"status": "success", "file_path": "/tmp/sms_attachments/456_photo.jpg"}
```

Downloaded MMS files are stored at `/tmp/sms_attachments/` and can be read with standard shell tools.
