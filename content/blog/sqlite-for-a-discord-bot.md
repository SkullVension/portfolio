---
title: When SQLite is enough for a Discord bot
date: 2026-12-06
summary: Why a single-file database fits a small bot, and the habits that keep it fast and safe.
---
Most Discord bots store simple things: settings for each server, warnings, counters, maybe a list of scheduled reminders. For data like that, a full database server is more machinery than the job needs. SQLite is a database that lives in a single file next to your code. There is nothing to install, nothing to keep running and no password to manage, and a backup is a matter of copying a file.

## Why it fits a small bot

A typical bot makes a handful of reads and writes per command, which SQLite handles easily. In Node.js, the `better-sqlite3` library is a popular choice. Its API is synchronous, so your code reads top to bottom without callbacks or promises for every query. That is simpler to write and to debug. The one thing to remember is that a slow query blocks the whole process while it runs, so keep queries small and add an index on any column you search by often.

## Habits worth building early

Always use parameterized queries and never build SQL by joining strings. Anything a user can type, like a username or a custom message, should be passed as a parameter so it can never be read as SQL. Turn on write-ahead logging with `PRAGMA journal_mode = WAL`, which lets reads continue while a write is happening and generally makes a bot feel smoother under load.

Discord IDs deserve special care. They are 64-bit numbers, which is larger than what a JavaScript number can store exactly, so discord.js gives them to you as strings. Store them as text in your tables too, otherwise two different IDs can silently turn into the same value.

## Backups and changes to the schema

Copying the database file while the bot is writing to it can produce a broken copy. A safer way is to use the backup function in your library or run `VACUUM INTO` to write a clean copy, and to do that on a schedule. Keep the database file out of Git, since it holds real user data. When your tables need to change later, you can track the schema version with `PRAGMA user_version` and run small migration steps at startup.

## When to move on

SQLite is at its best with one process writing to one file. If the bot grows into many shards, or into several machines that all need the same live data, a client-server database such as PostgreSQL is the better fit. Until then, the simpler setup is usually the better one.
