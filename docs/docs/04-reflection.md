# AI Reflection Report

## Which AI tool was used?

**Primary tool:** Claude (Anthropic), used through the web chat interface.

**Integration:** Standalone — Claude was used in a browser tab alongside VS Code. I copy-pasted code blocks from Claude into the editor manually rather than using an IDE-integrated AI tool.

## How AI was used

Claude served as a wonderful tool for planning app architecture, explaining design choices, and walking me through code step by step. It is entirely superior to my coding skills, and made a multiple weeks to months project only take hours. 

In accordance with "Using AI to learn" rather than having it just create everything for me mindlessly, I had it break my project down into steps and have me answer comprehension questions before providing the next bit of code. As a result, I had to walk back through my code, reason through its purpose, ask questions, and come to some kind of understanding before proceeding. As a result, this assignment took WAY longer than expected. 

## Key challenges

- **Comprehension Questions took forever** 
The comprehension questions provided by Claude were extremely helpful, and made me realize just how ignorant I am. However, they did take forever. It was a 30 minute process to answer and understand 3 questions, and there were 13 parts to reason through (3 questions per part). Learning came at a cost, and I'm turning this project in late as a result of my poor assessment of the time required and hurdles hit along the way. 
- **Required an entirely new revamp and tuned prompt engineering** 
I found out very quickly that my specificity in prompting either made or broke the project. After reasoning through all of the comprehension questions, I assembled all of the code only to find numerous errors. SSR wasn't compatible with the way my expense tracker had been built, and I was so deep in the weeds debugging was useless. This was all due to poor foundational prompt engineering at the start. As a result, I had the AI generate me a report of everything that went wrong in that instance and it's reasoning behind it. Then, I started a new chat and used the previous errors as a framework for what to avoid and rebuilt the app. The revamp of the original app was wildly successful in comparison, and the code worked perfectly every time. 

- **Understanding the massive amount of code in a small time window** Frankly, the complexity of a project like this was daunting. Although I did my best to understand Claude's explainations, I still feel as though I'm missing things. However, the bright side is I understand Angular's architecture and high level design a lot better than when I started. 

## Impact on the development process

**Positive:**
- The diagnosis phase compressed what would have been days of trial-and-error into two conversations. The previous attempt failed because Claude and I misdiagnosed an SSR problem as the only problem, missing two unrelated bugs. This time, all root causes were identified upfront.
- The atomic-seeding pattern with `writeBatch` and the signal-based reactive pipeline were techniques I learned from this build, not techniques I came in with. AI accelerated learning here.
- Boilerplate code (form definitions, Material imports, dialog components) was generated in seconds. I focused review attention on the architectural decisions.

**Negative / Cautions:**
- AI confidence can mask uncertainty. I found that out the hard way by running head-first into bugged code. I learned I need to steer Claude better. 
- Long sessions accumulate context, and working through all of that was a challenge at times. The utility of the AI breaks down with numerous errors and complicated discussion. As a result a concise chat is optimal.
- Copy-paste error risk. Markdown formatting from chat (auto-linking domain names) once corrupted my Firebase environment file. This is a tooling problem, not an AI problem, but it's worth mentioning.

**Net assessment:** AI shifted the developer's role from "writer of code" to "specifier of requirements and reviewer of output." That's a productive shift for someone who already knows what good code looks like. For a learner, the same shift is risky if they accept AI output without understanding it. I tried to ask "why" before each major architectural choice to mitigate this.