---
slug: "shanashma-claude-code-plugin-azure-devops"
title: "Shanashma - A Claude Code Plugin Marketplace for Azure DevOps"
description: "Building Shanashma, a Claude Code plugin marketplace for Azure DevOps. How a persistent configuration plugin solved the multi-project ADO workflow problem."
excerpt: "Building a Claude Code plugin with persistent configuration to solve the multi-project Azure DevOps workflow problem, packaged as a shareable plugin marketplace."
pubDate: 2026-02-07
readingTime: "5 min read"
category: technical
tags:
  - "Claude Code"
  - "Azure DevOps"
  - "Plugins"
  - "Developer Tools"
image: "/assets/images/shanashma-claude-code-plugin-azure-devops/create-bug-poster.png"
imageAlt: "Diagram of the Shanashma plugin creating an Azure DevOps bug from Claude Code, using a saved config and recent work to pick the right project."
draft: false
---
> This blog post is fully written by hand, in my own words. I hate that I have to say this but especially given the recent trends with LLMization of articles, I want to be explicit about it.

![Shanashma - a whetstone engraved with the name, symbolizing sharpening developer tools](/assets/images/shanashma.png)

I use Azure DevOps every day at my company. My team has the peculiar problem of keeping work items and repos in two different projects under the same organization. This makes sense when you think about who uses each one (the work items project is friendlier to customers and PMs, and the repos project is friendlier to developers). But it is a pain to work with when you switch context 20-30 times a day.

When Claude Code came along, I figured this would get easier. I tried the ADO MCP server, gave it my organization name and pointed it at the right projects. Sometimes it worked, but most of the time it created work items in my repo-oriented project and I had to clean up the LLM's mess.

Next I tried a hard-coded config. It worked slightly better, but as soon as I asked it to handle work items in my existing coding session, the same problem came back. Also, reminding the LLM again and again to use this config felt like a waste of time and tokens.

The MCP server treated every interaction as a fresh start. It had no memory of what I told it yesterday and no idea how my setup was different from the default.

<video src="/assets/images/shanashma-claude-code-plugin-azure-devops/create-bug.mp4" poster="/assets/images/shanashma-claude-code-plugin-azure-devops/create-bug-poster.png" width="1920" height="1080" preload="none" loop muted playsinline controls aria-label="Animated diagram of one plugin run. Claude Code calls the ado-flow plugin. On the first run it saves the org and projects to config.json. It reads recent work, detects the area and iteration paths, asks for confirmation and creates the bug in Project A. Without a saved config, the bug lands in Project B and has to be cleaned up by hand."></video>

_One illustrative run. On the first run the plugin asks for your org and projects and saves them to config.json. After that it reads your recent work, detects the paths, asks you to confirm and creates the bug in the right project. Without a saved config, the bug ends up in the wrong project. Team X and Sprint 12 are example values._

## What I wanted

The MCP server is a general-purpose ADO agent. I wanted one I could customize, with a config that looks like this:

-   Work items go to Project A
-   Pull requests go to Project B
-   Detect the area path and iteration path from my recent work
-   Don't ask me for the same information twice

I would set my config once and never again worry about the LLM finding the right project. Unfortunately, the MCP server isn't designed for this level of customization. I needed something opinionated about my workflow.

> Another disclaimer! The workflows I share here come from my own experiments. They are bound to be highly opinionated and tuned to my liking.

## Why a plugin instead of an MCP server

Claude Code plugins give me persistent configuration and customizable workflows. Even better, I can easily share a plugin with my teams.

With a plugin, I could:

-   Save the organization, work item project, and PR project once to a config file
-   Detect area paths and iteration paths dynamically from my recent work items instead of maintaining a static mapping
-   Build slash commands that feel natural (inspired by the compound-engineering plugin), like `/adoflow:workitems create a bug`, so I don't have to wrestle with API parameters
-   Share the whole thing with teammates who have the same two-project setup

So I built [ado-flow](https://github.com/niketansrane/shanashma/tree/main/plugins/ado-flow) as three slash commands (for now):

-   `/adoflow:workitems`: create, list, query, and update work items
-   `/adoflow:prs`: create, list, review, vote on, and manage pull requests
-   `/adoflow:pipelines`: run, list, and monitor pipelines and builds

The first time you run any of these, it walks you through setup and saves your answers to `~/.config/ado-flow/config.json`.

For fields that change every sprint (the iteration path, for instance), I skipped hardcoding entirely. The plugin fetches your last 10 work items and finds the most common area path and iteration path in them. It confirms with you before it uses them. When your team moves to a new sprint, the plugin picks that up automatically from your recent work.

## Shanashma

I packaged ado-flow into a plugin marketplace I'm calling [Shanashma](https://github.com/niketansrane/shanashma), Sanskrit for whetstone. In my village, people use this stone to sharpen metal tools like knives and axes. The philosophy here is that this marketplace will have tools to sharpen the services you already use (like ADO).

Right now it's just ado-flow, but any team tool that needs persistent configuration and natural language workflows is a good candidate.

The install is two commands:

<div data-copy-install>

```bash
/plugin marketplace add https://github.com/niketansrane/shanashma
/plugin install ado-flow@shanashma
```

</div>

Here's what it looks like once installed:

![ado-flow plugin showing slash commands in Claude Code — /ado-flow, /adoflow:workitems, /adoflow, /adoflow:prs, and /adoflow:pipelines](/assets/images/ado-flow-screenshot.png)

* * *

If your team uses Azure DevOps with a similar multi-project setup, give [Shanashma](https://github.com/niketansrane/shanashma) a try. And if you've built Claude Code plugins for other tools, I'd love to hear about the patterns that worked for you.
