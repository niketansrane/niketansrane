---
slug: workflow-ai-assisted-development
title: The Workflow I've Settled On for AI-Assisted Development
description: "The workflow I've settled on for AI-assisted development: using Copilot as a sounding board, separating data from presentation, and turning workflows into reusable skills."
excerpt: Using Copilot as a sounding board, separating data from presentation, and turning successful workflows into reusable skills. AI changed how I think about problems as well as how I write code.
excerptHome: Using Compound Engineering's Ideate and Brainstorm skills as a sounding board, separating data from presentation, and turning successful workflows into reusable skills. AI changed how I think about problems as well as how I write code.
pubDate: 2026-06-09
readingTime: 5 min read
category: technical
tags:
  - AI
  - Copilot
  - Developer Workflow
  - Compound Engineering
image: "/assets/images/workflow-ai-assisted-development/feature-workflow-poster.png"
imageAlt: "Diagram of an AI-assisted development workflow: rough idea, Ideate, Brainstorm, split data from UI, mockups, productionize and reusable skills."
draft: false
---

![Hand-drawn illustration of an AI-assisted development workflow: Ideate, Brainstorm, Plan & Break Down, Implement, Automate & Productionize.](/assets/images/workflow-ai-assisted-development-cover.png)

Whenever I start a new project these days, I usually bring Copilot in from day one.

Like many engineers, I first approached tools like Copilot and Claude as code generators. Back then, I didn't see LLMs as an "engineer" yet. To me they were more like "IntelliSense on steroids."

I didn't expect that the biggest productivity gains (at least for me) would come from having a sounding board. I bounce ideas off it and get more viewpoints on the work I do.

<video src="/assets/images/workflow-ai-assisted-development/feature-workflow.mp4" poster="/assets/images/workflow-ai-assisted-development/feature-workflow-poster.png" width="1920" height="1080" preload="none" loop muted playsinline controls aria-label="Animated diagram of one feature moving through the workflow. A rough idea goes to Ideate, which asks for something simpler, and the first idea goes back. Brainstorm turns the refined problem into a plan. The work splits into data and UI. Copilot builds three mockups of the same page, and the steps that worked become Python scripts, CI and reusable skills."></video>

_One illustrative feature, start to finish. Ideate pushes the rough idea toward something simpler, and Brainstorm turns it into a plan. Data and presentation split into separate parts, Copilot builds three mockups of the same page, and the steps that worked become scripts and reusable skills. Timings and the token meter are examples._

## Refining the idea

When I have an idea for a feature, I usually begin with a rough description of the problem. Then I use Compound Engineering's [Ideate skill](https://github.com/EveryInc/compound-engineering-plugin/tree/main/skills/ce-ideate) to challenge my assumptions. Most of the time, I end my prompt with, *"Is there a simpler way to think about the problem?"* The first version of the idea usually isn't the one I end up building. The back-and-forth refines the problem and helps me find critical gaps in my thinking. It also forces me to gather more information about the problem.

Once I feel I understand the problem well enough, I switch to [Brainstorm](https://github.com/EveryInc/compound-engineering-plugin/tree/main/skills/ce-brainstorm), another Compound Engineering skill (it ends up eating a lot of tokens, though). With it, I discuss possible approaches, design ideas, and my short-term and long-term goals for the feature.

## Separating the data from the interface

When I have a plan, I tend to break the project into independent components.

Recently, I worked on a system to give visibility into our code review process and find review bottlenecks across engineering teams.

Before I wrote any UI, I split the problem into two parts:

1. Generating and maintaining the data (data ingestion).
2. Presenting the data (data visualization).

I now use this separation in almost everything I build, because it gives me a lot of flexibility. I can redesign the whole user experience without touching the data pipeline underneath. I can also improve the data processing logic without worrying about breaking the UI.

Most of these systems start as a collection of small Python scripts. They eventually end up as full-fledged, production-ready services (productionizing the scripts takes a small amount of effort, through automation such as CI).

## Comparing designs before building

Frontend design is probably where Copilot surprises me the most. I don't come from a frontend background. I often know what information I want to show, but not necessarily the best way to present it. So instead of asking for a specific layout, I usually ask Copilot to generate multiple mockups for the same page.

The model often proposes layouts I wouldn't have thought of myself. When I compare multiple designs side by side, I have to think about the user experience instead of the implementation details.

For the Review Insights project, the mockups led to a dashboard design that was much better than my original idea.

Here are some sample layouts I got from Copilot:

<img src="/assets/images/design-layout-mockups.png" alt="Three side-by-side dashboard mockups for the PR-stats site — an editorial brief, an ops command console, and a friendly scoreboard — each a different aesthetic take on the same underlying data" loading="lazy" />

<img src="/assets/images/console-layout.png" alt="A dense ops-console dashboard for PR review stats — left rail of repos, central tables of reviewer groups with bus-factor and trend columns, right rail of open actions like 'bus-factor 1' and 'cycle-time' warnings" loading="lazy" />

<img src="/assets/images/trend-column-coloring.png" alt="Three side-by-side variants of the same reviewer-group trend column — row color from latest month, per-month band, and per-month with a bold current bar — exploring which coloring strategy tells the truth most clearly" loading="lazy" />

## Reusing what works

As projects mature, I try to turn the workflows that work into reusable skills and agents. For example, I have six skills that populate the data and another one just for visualization.

Overall, I spend less time fighting boilerplate and more time thinking about the problem, evaluating alternatives, and refining ideas.

And even though I sometimes feel scared of AI, I do like how it pushes me to think more and helps me in new areas.
