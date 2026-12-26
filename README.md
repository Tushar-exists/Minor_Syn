<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/hero-dark.svg">
    <img src="assets/readme/hero-light.svg" alt="Synapse: team chat that turns talk into decisions and action items" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16181d?style=flat-square" alt="Next.js">
  <img src="https://img.shields.io/badge/Node.js-16181d?style=flat-square" alt="Node.js">
  <img src="https://img.shields.io/badge/FastAPI-16181d?style=flat-square" alt="FastAPI">
  <img src="https://img.shields.io/badge/RabbitMQ-16181d?style=flat-square" alt="RabbitMQ">
  <img src="https://img.shields.io/badge/Gemini-16181d?style=flat-square" alt="Gemini">
</p>

<p align="center">Team chat with an analyst sitting behind it. My B.Tech final-year project.</p>

<p align="center"><a href="COMPLETE_TUTORIAL.md"><b>Walkthrough</b></a> &nbsp;·&nbsp; <a href="PROJECT_DESCRIPTION.md"><b>Design</b></a></p>

## How it fits together

```mermaid
flowchart LR
  A[Next.js app] <--> B[Node.js + Socket.IO]
  B --> C[(Postgres + pgvector)]
  B --> D[RabbitMQ]
  D --> E[Athena, in FastAPI]
  E --> C
```

| | |
|---|---|
| **Chat** | Real-time, with search by meaning |
| **Athena** | Pulls out decisions and action items, tracks team sentiment |
| **Scheduler** | “Book a meeting with Sarah tomorrow at 2pm” becomes a calendar event |
| **Meetings** | Paste a transcript, get a summary |

<details>
<summary><b>Run it locally</b></summary>

<br>

On Windows, with Docker, Node and Python installed. It starts in demo mode with sample people and data; the demo logins are in the [walkthrough](COMPLETE_TUTORIAL.md).

> **Save your work first.** `SYNAPSE.bat` closes every running Node and Python program on the machine, not only its own.

```bash
git clone https://github.com/Tushar-exists/Synapse-Chat.git
cd Synapse-Chat
SYNAPSE.bat          # app on http://localhost:3001
SYNAPSE.bat stop
```

</details>

---

<p align="center"><sub>Built by <a href="https://github.com/Tushar-exists">Tushar Kumar Bhushan</a> · MIT licence</sub></p>
