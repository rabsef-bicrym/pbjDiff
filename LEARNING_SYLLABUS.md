# pbjdiff Learning Syllabus

## Purpose

This document tracks learning assignments and progress for understanding the pbjdiff codebase. It's designed to teach "vibe coding" - the art of exploring, understanding, and working with code through conversation with Claude.

**Instructions:**
- Work with Claude to complete each assignment
- Check off items as you complete them
- Take notes directly in this document under each section
- Claude and you should both add observations and learnings

---

## Assignment 1: Code Exploration & Understanding
**Assigned:** [9/30/2025]
**Due:** Friday [10/5/2025]
**Presentation:** Present back to rabsef-bicrym how the code works

### Objective
Explore the pbjdiff codebase with Claude's help and develop a deep understanding of:
- How the architecture works
- How data flows through the system
- How embeddings and vector search work
- How the seeded data was created

### Tasks

#### Phase 1: High-Level Architecture
- [ ] Read through CLAUDE.md completely
- [ ] Understand the project concept (PB&J instruction experiment)
- [ ] Map out the tech stack (Next.js, LanceDB, Voyage AI)
- [ ] Identify the main components and their purposes

**Notes:**
```
[Add your notes here as you explore]
```

#### Phase 2: Core Services Deep Dive
- [ ] Explore `lib/services/voyage.ts` - How do embeddings work?
- [ ] Explore `lib/services/vectorStore.ts` - How does LanceDB store/retrieve vectors?
- [ ] Explore `lib/services/diffEngine.ts` - How are documents chunked?
- [ ] Explore `lib/services/graphBuilder.ts` - How are similarity graphs built?

**Notes:**
```
[Document your findings about each service]
```

#### Phase 3: Seed Data Investigation
- [ ] Look at examples in `seed-data/` - What styles are represented?
- [ ] Read through `scripts/seed.ts` - How does the seeding process work?
- [ ] Understand the rate limiting strategy (why 20 seconds?)
- [ ] Count the total chunks generated (should be 148)

**Notes:**
```
[Observations about the seeded data]
```

#### Phase 4: Data Flow Understanding
- [ ] Trace: How does text become an embedding?
- [ ] Trace: How are embeddings stored in LanceDB?
- [ ] Trace: How would similarity search work?
- [ ] Understand: What is "hierarchical embedding aggregation"?

**Notes:**
```
[Draw out or describe the data flows you discover]
```

#### Phase 5: Vector Database Deep Dive
- [ ] Explore the `data/lancedb/` directory - What files exist?
- [ ] Understand: What is a vector database?
- [ ] Understand: How does cosine similarity work?
- [ ] Research: Why paragraph-level chunks vs sentence or document level?

**Notes:**
```
[Key learnings about vector databases and embeddings]
```

### Presentation Preparation
- [ ] Create a mental model of the entire system
- [ ] Prepare 3-5 key insights to share
- [ ] Identify 2-3 questions or unclear areas
- [ ] Be ready to explain: "If a user submits a new instruction set, what happens?"

**Presentation Notes:**
```
[Prepare your presentation outline here]

Key Insights:
1.
2.
3.

Questions/Unclear Areas:
1.
2.

User Submission Flow:
[Describe step-by-step what happens when someone submits new instructions]
```

---

## Assignment 2: [TBD]
**Assigned:** [Date]
**Due:** [Date]

[Will be filled in after Assignment 1 is complete]

---

## Assignment 3: [TBD]
**Assigned:** [Date]
**Due:** [Date]

[Will be filled in after Assignment 2 is complete]

---

## Claude's Observations & Teaching Notes

**For Assignment 1:**
```
[Claude: Add your observations as you help the learner explore the code]
[Note interesting questions they ask]
[Note breakthroughs in understanding]
[Note areas where they struggled]
```

---

## Glossary (Build as you go)

Add terms and definitions as you encounter them:

- **Embedding**:
- **Vector Database**:
- **Cosine Similarity**:
- **Chunking**:
- **LanceDB**:
- **Voyage AI**:
- **Force-directed graph**:
- **Lombardi chart**:

---

## Resources Consulted

Track helpful resources you find:

- [ ] CLAUDE.md in this repo
- [ ] [Add other resources as you use them]

---

## Weekly Check-ins

### Week 1
**Date:** [Date]
**Progress:**
**Blockers:**
**Next Steps:**

### Week 2
**Date:** [Date]
**Progress:**
**Blockers:**
**Next Steps:**

---

## Project Ideas (After Learning Phase)

Ideas for extending the project once you understand it:

- [ ] [Ideas will emerge as you learn]
