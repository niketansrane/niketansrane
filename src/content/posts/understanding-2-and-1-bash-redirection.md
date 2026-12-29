---
slug: "understanding-2-and-1-bash-redirection"
title: "Understanding 2>&1 in 3 Minutes"
description: "A 3-minute walkthrough of what 2>&1 actually means in bash. File descriptors, stdout vs stderr, the left-to-right gotcha, and useful patterns like /dev/null."
excerpt: "Breaking down what command > output.log 2>&1 means: file descriptors, stdout vs stderr, and useful patterns like splitting streams and /dev/null."
pubDate: 2026-06-29
readingTime: "3 min read"
category: technical
tags:
  - "Bash"
  - "Shell"
  - "Linux"
  - "Command Line"
image: "/assets/images/understanding-2-and-1-bash-redirection/redirect-poster.png"
imageAlt: "Diagram of how command > output.log 2>&1 routes stdout and stderr through the shell's file descriptor table into one log file."
mermaid: true
draft: false
---
> This article was written with LLM assistance, but enough thought was put into place while writing it.

Every now and then something fails inside the Copilot CLI (or any other agent harness, really), and the fix-it instructions always look something like:

```bash
command > output.log 2>&1
```

I've copied that around for months without really knowing what it meant. I knew it sent the output somewhere for the agent to debug. I knew the `2>&1` only came into the picture when something went wrong. Today I stared at yet another debug-log instruction and finally sat down to understand it. It is much simpler than it looks.

<video src="/assets/images/understanding-2-and-1-bash-redirection/redirect.mp4" poster="/assets/images/understanding-2-and-1-bash-redirection/redirect-poster.png" width="1920" height="1080" preload="none" loop muted playsinline controls aria-label="Animated diagram of output redirection. On the first try, command > output.log sends stdout to the log and the error line to the terminal, so the log has no error. On the second try, 2>&1 points file descriptor 2 at the same file as descriptor 1, and both lines land in output.log."></video>

_An illustrative run. With only `> output.log`, the error goes to the terminal and the log has no error in it. Adding `2>&1` points fd 2 at the same file as fd 1, so both lines land in the log. Output lines are examples._

## Every program has three standard streams

Before any of the syntax makes sense, you have to know about these three:

| File Descriptor | Name | Purpose |
| --- | --- | --- |
| `0` | stdin | Input |
| `1` | stdout | Normal output |
| `2` | stderr | Error output |

By default, both `stdout` and `stderr` end up printed to your terminal, which is why we don't usually think about them as separate things. The shell treats each stream as a file to read from or write to, and gives each one a number. Redirection is just the shell rewiring which "file" each descriptor points at before your program runs.

```mermaid
flowchart LR
    accTitle: The three standard streams
    accDescr: The terminal sends input to the program. Standard output and standard error both go back to the terminal.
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

If you don't name a file descriptor, the shell assumes you meant `1` (stdout).

```mermaid
flowchart LR
    accTitle: Redirecting standard output only
    accDescr: Standard output goes to the file while standard error still goes to the terminal.
    P[Program]
    O["stdout (1)"] --> F[output.txt]
    E["stderr (2)"] --> T[Terminal]
```

Notice that stderr still goes to the terminal. The `>` only redirects stdout.

## So what does `2>&1` mean?

```
2>     Redirect stderr
&1     ...to wherever stdout is currently going
```

So `2>&1` just says: **make stderr follow stdout.** It doesn't name a file at all.

When you put it all together:

```bash
command > output.txt 2>&1
```

The shell reads this left to right. First it points stdout at `output.txt`. Then it points stderr at wherever stdout goes at that moment, so both streams end up in the file.

```mermaid
flowchart LR
    accTitle: Sending both output streams to one file
    accDescr: Standard error follows standard output, so both streams go to the output file.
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

Linux has a special file called `/dev/null` that throws away anything written to it. Combine it with what you already know and you get the classic "shut up completely" command:

```bash
command > /dev/null 2>&1
```

stdout goes into the void, and stderr follows it into the void. It's useful for cron jobs, background tasks, and any command whose output you never want to see.

## That's it

Three minutes of attention saved me from another year of copy-pasting (or nowadays supervising) something I didn't understand. Hopefully it does the same for you.
