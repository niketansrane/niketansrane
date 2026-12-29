---
slug: "teaching-machines-find-right-reviewers"
title: "Teaching Machines to Find the Right Reviewers"
description: "Building a machine learning recommendation system to intelligently assign code reviewers based on historical patterns, expertise, and context. A deep dive into ML-powered developer tools."
excerpt: "Building a machine learning recommendation system to intelligently assign code reviewers based on historical patterns, expertise, and context instead of static path-based rules."
excerptHome: "Building a machine learning recommendation system to intelligently assign code reviewers based on historical patterns, expertise, and context."
pubDate: 2025-10-01
readingTime: "9 min read"
category: technical
tags:
  - "Machine Learning"
  - "Code Review"
  - "Developer Productivity"
  - "Azure DevOps"
image: "/assets/images/teaching-machines-find-right-reviewers/reviewer-recommender-poster.png"
imageAlt: "Diagram of a reviewer recommender: PR intake, PR-reviewer pairs, four signal families over time windows, a classifier and a ranked list."
mermaid: true
draft: false
---
When you deal with hundreds of pull requests a day, the old way of doing things breaks down pretty fast. Most large codebases on Azure DevOps use path-based assignment rules to pick reviewers or reviewer groups. That works, but only up to a point. As teams and repositories grow, those rules go stale quickly.

On paper, the fix looks simple: make people accountable for reviews. (That quickly goes for a toss unless there is a monetary reward attached to an activity like code review.) But finding the right reviewers is hard when hundreds of pull requests merge every day.

This post walks through the problem, the ML approach, and what I learned while I built a data-driven alternative to configuration files.

_Note: I have used AI to help write portions of this post._

<video src="/assets/images/teaching-machines-find-right-reviewers/reviewer-recommender.mp4" poster="/assets/images/teaching-machines-find-right-reviewers/reviewer-recommender-poster.png" width="1920" height="1080" preload="none" loop muted playsinline controls aria-label="Animated diagram of one PR going through the reviewer recommender. The PR is paired with three candidate reviewers. Signals for sociality, context, interest and expertise are computed over 30, 90 and 180 day windows. A classifier marks reviewers A and B as relevant and the ranker orders them. Reviewer C is new, has no history and is not recommended."></video>

_One illustrative PR. The system pairs the PR with each candidate, computes signals over 30, 90 and 180 day windows, and ranks the reviewers the classifier marks as relevant. Reviewer C is new, has no history in any window and gets no recommendation. Names and signal strengths are examples._

## The problem

Keep in mind that I'm talking about Azure DevOps in a large enterprise (not GitHub), so some of the terms might be new to you. Still, any organization that works at scale runs into this same problem sooner or later.

The enterprise started (rather, got stuck) with a path-based system for assigning reviewers. If you touch a file in `/src/messaging`, you get the messaging team as reviewers. Touch something in `/components/chat` and you get the chat team. As a starting point, it's simple.

But it stops working once you scale up. 🥲

-   What happens with a single PR that touches five different directories?
-   Someone became an expert in a new area six months ago? Too bad, nobody updated the path rules.
-   That one senior engineer who technically owns `/legacy-code` but hasn't looked at it in two years? They get pinged (spammed) anyway.

Worst of all, the people who _should_ review certain changes never even see those PRs. These are the people with context, who recently worked on similar code and could give useful feedback. I'd call this a discoverability problem.

## Learning from review history

The upside of scale is that you have a lot of data lying around. In this case, the enterprise had years of pull request history just sitting there: thousands of reviews, full of patterns we only had to find. So instead of maintaining rigid path-based rules, what if I let a machine learning model work out who the right reviewers are?

The model would go by who does the work, instead of who owns a directory in a config file.

So I built a machine learning recommendation system that uses historical patterns to predict whether a pull request is relevant to a reviewer.

## The core approach

I replaced the hardcoded rules with a classification model. For each PR and reviewer pair, the model answers one question: is this PR relevant for this person?

The model looks at four main dimensions:

**Sociality:** Do you know the person who wrote this code? If you've reviewed their PRs before, there's probably a reason. Maybe you work closely together, or maybe you're both experts in the same domain. Over time, I also realised that this signal indirectly correlates with developers who report to the same leadership, and it gets there without any management chart data.

**Context:** Do you understand what this PR is trying to do? That goes beyond "have you touched these files" to the wider problem space. Have you worked on related features recently?

**Interest alignment:** Does this match your review patterns? Some people lean toward performance work, some toward UI and some toward infrastructure. The model picks up these patterns over time.

**Expertise:** Do you know this area well? Here the model looks at your contributions, your review history and your work on similar code, to judge whether you really know this stuff (owning the directory isn't enough).

This is the whole recommendation pipeline:

```mermaid
---
config:
  theme: neutral
  layout: dagre
  look: classic
---
flowchart TB
    accTitle: How a pull request gets reviewer recommendations
    accDescr: The system pairs a pull request with candidates, computes features, classifies candidate relevance, and ranks the recommended reviewers.
 subgraph Input["📥 Input"]
        PR["New Pull Request"]
        RC["Reviewer Candidates"]
  end
 subgraph Features["🔬 Feature Extraction"]
    direction TB
        FE["Feature Engineering"]
        S["Sociality<br>Author-Reviewer History"]
        C["Context<br>File & Problem Space Overlap"]
        I["Interest<br>Review Pattern Matching"]
        E["Expertise<br>Contribution History"]
  end
 subgraph Temporal["⏱️ Temporal Windows"]
        TW["Rolling Windows<br>30d | 90d | 180d"]
  end
 subgraph Model["🤖 ML Classification"]
        M["Binary Classifier"]
        P{"Is PR relevant<br>for this reviewer?"}
  end
 subgraph Output["📤 Output"]
        RR["Recommended Reviewers"]
        NR["Not Recommended"]
        RANK["Ranked by<br>Relevance Score"]
  end
    PR --> FE
    RC --> FE
    FE --> S & C & I & E
    S --> TW
    C --> TW
    I --> TW
    E --> TW
    TW --> M
    M -- "For each PR-Reviewer pair" --> P
    P -- Yes --> RR
    P -- No --> NR
    RR --> RANK

    style Input fill:#e1f5fe
    style Features fill:#fff3e0
    style Temporal fill:#f3e5f5
    style Model fill:#e8f5e9
    style Output fill:#fce4ec
```

## Rolling time windows

The clever bit (and it took some iteration) is how I handled time. Instead of the complete git history, I used rolling windows of 30, 90 and 180 days.

This way, the model follows you when your focus shifts. If you stop working on auth code and move to API design, you stop getting auth PRs and start seeing API ones. The windows keep the recommendations from going stale as people's expertise changes.

We also retrain the model regularly on recent history only, so it doesn't get stuck in outdated patterns.

## Building the features

Feature engineering was the most important part of this. For each PR-reviewer pair, we extract signals across those four dimensions:

-   How many times has this reviewer worked with this author?
-   What's the overlap between files the reviewer has touched and files in this PR?
-   How recently did the reviewer work on similar changes?
-   What's the reviewer's contribution pattern in related areas?

The pipeline computes each signal over several time windows. So instead of just "this person reviewed 10 PRs from this author," I know "they reviewed 2 in the last month, 5 in the last quarter and 8 in the last six months." That breakdown by time turned out to be really important.

## Avoiding the reinforcement trap

Getting the model to perform well was one goal. I also wanted to avoid the traps that other systems fell into.

Reviewer recommendation systems have a natural self-reinforcing bias. If you review one type of PR once, the system might keep assigning you similar PRs. You review those, so you get assigned more, and suddenly you're pigeonholed.

I tried to break that cycle by looking past file-level interactions. Sociality adds variety based on who you work with, on top of the files you touch. The temporal windows let your expertise profile change naturally. Frequent retraining lets new patterns (say, new teams that form for dedicated areas) show up without old history drowning them out.

It's not perfect, but it's better than pretending we can hardcode expertise in a configuration file.

## What I learned

The biggest lesson: feature engineering matters more than model complexity.

I didn't use anything exotic, just a solid classification model. The hard part was working out which signals predicted review relevance. File overlap alone wasn't enough, and neither was recency. What worked was the combination of sociality, context, interest and expertise across multiple time windows.

The second lesson: systems that change over time need temporal features. Codebases change, and so do people's roles. A static model trained on all-time data gets stale fast. When time is part of the features themselves, the recommendations stay fresh.

The third lesson: test on realistic data. I validated the model on a large set of historical pull requests and checked whether it predicted the real review relationships. Testing against that ground truth caught issues early that would have been painful to find in production.

## What this approach enables

Apart from faster code reviews, this approach has a few other benefits:

-   Less review fatigue, because people only see PRs they're qualified to review.
-   Better spread of knowledge, because junior engineers get matched with senior reviewers who know the relevant domain.
-   Hidden expertise comes to light. The model can surface people who have relevant knowledge but weren't on the hardcoded reviewer lists.
-   As people's skills and focus areas change, the recommendations change with them.

The question changes from "who should review this, given the org structure?" to "who can give useful feedback, given the expertise they've shown?"

## Where this approach falls short

-   New engineers have no review history (the cold start problem). The model can't recommend them or suggest what they should review.
-   If nobody has touched a module before, there's no expertise signal to learn from.
-   The model learns from existing patterns, so it reinforces existing bias. If your review distribution was inequitable before, it'll stay that way.
-   The model can miss rare expertise. Take the one person who knows the legacy billing system but hasn't touched it in six months: the model might not surface them when you need them.
-   Small teams don't need this. With 10 engineers who all know the codebase, simple round-robin works fine. This approach only makes sense at scale.

## Other places this could apply

Code review is just one place where we rely on rigid rules that don't match reality. The same approach could work for:

-   Incident response: who should get paged for this type of issue?
-   Design reviews: who has relevant experience with this architecture?
-   Onboarding: who should a new engineer shadow, based on their interests?

Any time you match people to work based on expertise, a data-driven approach like this beats hardcoded rules.

---

I built this reviewer recommendation system to solve a real scaling problem in large engineering organizations. If you're working on something similar or want to discuss the technical details, I'm always happy to chat about what worked, what didn't, and what I'd do differently next time.
