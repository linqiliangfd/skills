---
name: kimiclaw-android-email
description: Use this skill when the user wants to read, search, send, or manage emails on this Android device.
homepage: https://www.kimi.com
---

# Android Email

You access emails on an Android device through `kimiclaw-cli`. These commands access data **directly through Android APIs** — no UI automation, no screen visibility needed. They work even when the screen is off.

Command pattern: `kimiclaw-cli '{"email_cmd": "<action>", ...params}'`

## Safety Rules

- **Financial data** (bank statements, payment records) — NEVER access without explicit user consent
- **Sending emails** — ALWAYS confirm with user before sending
- **Deleting data** — ALWAYS confirm before any destructive operation

---

## Account Management

Add an email account. Connection is tested automatically before saving. Use App Passwords (Gmail) or authorization codes (QQ/163).

```bash
# Add account — provider: GMAIL, QQ, NETEASE_163, NETEASE_126, OUTLOOK, CUSTOM
kimiclaw-cli '{"email_cmd": "add_account", "email": "user@gmail.com", "password": "xxxx-xxxx-xxxx-xxxx", "provider": "GMAIL", "display_name": "My Gmail"}'

# For custom IMAP server
kimiclaw-cli '{"email_cmd": "add_account", "email": "user@company.com", "password": "pass", "provider": "CUSTOM", "imap_host": "imap.company.com", "imap_port": 993, "ssl": true, "display_name": "Work"}'

# List all accounts (passwords masked)
kimiclaw-cli '{"email_cmd": "list_accounts"}'

# Remove account
kimiclaw-cli '{"email_cmd": "remove_account", "account_id": "GMAIL:user@gmail.com"}'

# Test connection
kimiclaw-cli '{"email_cmd": "test_connection", "account_id": "GMAIL:user@gmail.com"}'
```

**Provider-specific notes:**
- **Gmail**: Requires an App Password (Google Account > Security > 2-Step Verification > App Passwords)
- **QQ Mail**: Requires an authorization code (QQ 邮箱设置 > 账户 > POP3/IMAP 服务 > 生成授权码)
- **163/126 Mail**: Requires a client authorization password (设置 > POP3/SMTP/IMAP > 客户端授权密码)

## Reading Emails

```bash
# List mailbox folders
kimiclaw-cli '{"email_cmd": "list_folders", "account_id": "GMAIL:user@gmail.com"}'
# Response: {"status": "success", "folders": [{"name": "INBOX", "full_name": "INBOX", "message_count": 1234, "unread_count": 5}, ...]}

# List emails (newest first, paginated)
kimiclaw-cli '{"email_cmd": "list_emails", "account_id": "GMAIL:user@gmail.com", "folder": "INBOX", "page": 1, "page_size": 20}'
# Response: {"status": "success", "total": 1234, "emails": [{"uid": 5678, "from": "...", "subject": "...", "date": "2026-03-29T10:00:00+08:00", "snippet": "...", "is_read": true, "has_attachments": false}, ...]}

# Get full email content
kimiclaw-cli '{"email_cmd": "get_email", "account_id": "GMAIL:user@gmail.com", "folder": "INBOX", "uid": 5678}'
# Response: {"status": "success", "uid": 5678, "from": "...", "to": [...], "cc": [...], "subject": "...", "date": "...", "body_text": "...", "body_html": "...", "attachments": [{"filename": "doc.pdf", "content_type": "application/pdf", "size": 102400}]}

# Search emails — search_in: subject, from, body, all (default)
kimiclaw-cli '{"email_cmd": "search_emails", "account_id": "GMAIL:user@gmail.com", "folder": "INBOX", "query": "invoice", "search_in": "subject", "page": 1, "page_size": 20}'
```

**Parameters:**
- `account_id` (required): Account identifier from `list_accounts`, format `PROVIDER:email`
- `folder` (optional, default `"INBOX"`): Folder full name from `list_folders`
- `page` (optional, default `1`): Page number, starts from 1
- `page_size` (optional, default `20`, max `100`): Emails per page

## Attachments

```bash
# Download an attachment (returns local file path you can read)
# attachment_index corresponds to the position in get_email's "attachments" array (0-based)
kimiclaw-cli '{"email_cmd": "download_attachment", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uid": 5678, "attachment_index": 0}'
# Response: {"status": "success", "file_path": "/tmp/email_attachments/5678_report.pdf"}

# Then read/analyze the downloaded file
cat /tmp/email_attachments/5678_report.pdf
```

Downloaded files are stored at `/tmp/email_attachments/` and can be read with standard shell tools. Use `read` tool to view images, `cat` for text, etc.

## Marking & Flagging

```bash
# Mark emails as read (batch)
kimiclaw-cli '{"email_cmd": "mark_read", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uids": [5678, 5679, 5680]}'

# Mark emails as unread
kimiclaw-cli '{"email_cmd": "mark_unread", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uids": [5678]}'

# Star/flag emails
kimiclaw-cli '{"email_cmd": "flag", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uids": [5678, 5679]}'

# Remove star/flag
kimiclaw-cli '{"email_cmd": "unflag", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uids": [5678]}'
```

Response: `{"status": "success", "email_cmd": "mark_read", "affected_count": 3}`

## Moving & Deleting

```bash
# Move emails to another folder
kimiclaw-cli '{"email_cmd": "move_email", "account_id": "QQ:user@qq.com", "folder": "INBOX", "target_folder": "Newsletters", "uids": [5678, 5679]}'

# Delete emails (moves to Trash, not permanent)
kimiclaw-cli '{"email_cmd": "delete_email", "account_id": "QQ:user@qq.com", "folder": "INBOX", "uids": [5678]}'

# Create a new folder
kimiclaw-cli '{"email_cmd": "create_folder", "account_id": "QQ:user@qq.com", "folder_name": "Newsletters"}'
```

## Drafting & Sending

**IMPORTANT: Always confirm with the user before sending emails.**

```bash
# Save a draft reply (stored in Drafts folder, user can review before sending)
kimiclaw-cli '{"email_cmd": "draft_reply", "account_id": "QQ:user@qq.com", "to": ["recipient@example.com"], "cc": [], "subject": "Re: Meeting Tomorrow", "body_text": "Thanks, I will attend.", "in_reply_to_uid": 5678, "in_reply_to_folder": "INBOX"}'

# Send email directly
kimiclaw-cli '{"email_cmd": "send_email", "account_id": "QQ:user@qq.com", "to": ["recipient@example.com"], "cc": ["cc@example.com"], "subject": "Hello", "body_text": "Plain text body", "body_html": "<h1>HTML body</h1>"}'

# Send as reply to an existing email
kimiclaw-cli '{"email_cmd": "send_email", "account_id": "QQ:user@qq.com", "to": ["sender@example.com"], "subject": "Re: Original Subject", "body_text": "Reply content", "in_reply_to_uid": 5678, "in_reply_to_folder": "INBOX"}'

# Send with attachments (use proot file paths)
kimiclaw-cli '{"email_cmd": "send_email", "account_id": "QQ:user@qq.com", "to": ["recipient@example.com"], "subject": "Report", "body_text": "Please find attached.", "attachments": ["/tmp/email_attachments/5678_report.pdf", "/root/.openclaw/workspace/output.csv"]}'

# Draft with attachments
kimiclaw-cli '{"email_cmd": "draft_reply", "account_id": "QQ:user@qq.com", "to": ["recipient@example.com"], "subject": "Re: Request", "body_text": "Here is the file.", "attachments": ["/tmp/email_attachments/5678_doc.pdf"]}'
```

**Best practice for replies:** Use `draft_reply` first, tell the user what you drafted, and only use `send_email` after explicit user confirmation.
