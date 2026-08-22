---
slug: "understanding-2-and-1-bash-redirection"
title: "Understanding 2>&1 in 3 Minutes"
description: "A 3-minute walkthrough of what 2>&1 actually means in bash. File descriptors, stdout vs stderr, the left-to-right gotcha, and useful patterns like /dev/null."
excerpt: "Breaking down what command > output.log 2>&1 actually means—file descriptors, stdout vs stderr, and useful patterns like splitting streams and /dev/null."
pubDate: 2026-06-29
readingTime: "3 min read"
category: technical
tags:
  - "Bash"
  - "Shell"
  - "Linux"
  - "Command Line"
image: "/favicon.svg"
mermaid: true
draft: false
---
> This article was written with LLM assistance, but enough thought was put into place while writing it.

Every now and then something fails inside the Copilot CLI (or any other agent harness, really), and the fix-it instructions always look something like:

```bash
command > output.log 2>&1
```

I've copied that around for months without really knowing what it meant. I knew it sent the outputs somewhere for the agent to debug. I knew the `2>&1` came into picture only in case something went wrong. Today, while staring at yet another debug-log instruction, I finally sat down to understand it and it is much simpler than it looks.

## Every program has three standard streams

Before any of the syntax makes sense, you have to know about these three:

| File Descriptor | Name | Purpose |
| --- | --- | --- |
| `0` | stdin | Input |
| `1` | stdout | Normal output |
| `2` | stderr | Error output |

By default, both `stdout` and `stderr` end up printed to your terminal, which is why we don't usually think about them as separate things. Shell treats each stream as file to read/write and map them to numbers. Redirection is really just the shell rewiring which “file” each descriptor points at before your program runs.

```mermaid
flowchart LR
    I[Terminal input] -->|"0 (stdin)"| P[Program]
    P -->|"1 (stdout)"| O[Terminal output]
    P -->|"2 (stderr)"| O
```

## `>` is just shorthand for `1>`

These two commands do exactly the same thing:

```bash
command > output.txt
```

```bash
command 1> output.txt
```

The shell assumes you meant file descriptor `1` (stdout) if you don't say otherwise.

```mermaid
flowchart LR
    P[Program]
    O["stdout (1)"] --> F[output.txt]
    E["stderr (2)"] --> T[Terminal]
```

Notice that stderr is still going to the terminal. The `>` only redirected stdout.

## So what does `2>&1` actually mean?

```
2>     Redirect stderr
&1     ...to wherever stdout is currently going
```

So `2>&1` doesn't reference a file at all. It just says: **Make stderr follow stdout.**

When you put it all together:

```bash
command > output.txt 2>&1
```

stdout gets pointed at `output.txt`, and then stderr is told to go to the same place stdout is pointing to. Both end up in the file.

```mermaid
flowchart LR
    P[Program]
    O["stdout (1)"] --> F[output.txt]
    E["stderr (2)"] -. "follow stdout" .-> F
```

## What if I want errors in their own file?

This sends normal output to one file and errors to another:

```bash
command 1> output.txt 2> errors.txt
```

## And if you don't care about the output at all

Linux has a special file called `/dev/null` that throws away anything written to it. Combine it with what you already know and you get the classic “shut up completely” command:

```bash
command > /dev/null 2>&1
```

stdout goes into the void, and stderr follows it into the void. Useful for cron jobs, background tasks, and any command whose output you genuinely never want to see.

## That's it

Three minutes of attention saved me from another year of copy-pasting (or nowadays supervising) something I didn't understand. Hopefully it does the same for you.
