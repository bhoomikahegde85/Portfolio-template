import type { Portfolio } from "./types";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  BhoomikaOS — single source of truth
 * ─────────────────────────────────────────────────────────────────────────────
 *  Every window, the terminal, Spotlight, Finder and Recruiter Mode read from
 *  this file. Edit content here; no component changes are needed.
 *
 *  Sources (in priority order):
 *    1. resume.pdf (Dec 2026)                — primary source of truth
 *    2. bhoomikahegde.com (index.html)        — items not on the resume
 *    3. bhoomikahegde.com/research            — Canine EEG case study
 *
 *  Rules:
 *    • Never add metrics, venues or claims that are not in a source above.
 *    • Sections marked `placeholder: true` render as "still being written".
 *    • The phone number on the resume is intentionally NOT published here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const portfolio: Portfolio = {
  profile: {
    name: "Bhoomika R Hegde",
    shortName: "Bhoomika",
    initials: "BH",
    title: "Machine Learning Engineer & Researcher",
    tagline:
      "I build search and ranking systems, and I check the numbers twice before I believe them.",
    location: "Bengaluru, India",
    photo: "/profile.jpg",
    summary: [
      "I'm an ML Engineer at WLDD, where I build creator search over 100K+ profiles with Gemini models, embeddings and rerankers. A confidence check I added skips the reranker on 34% of queries with no loss in accuracy, and every change is measured on a 79-brief evaluation set.",
      "Before that, at Yugasys, I built the AI orchestration for HeiBuddy, a voice assistant (Whisper, LLM intent extraction, OpenAI and Claude agents over MCP), and cut its end-to-end response time 5x. At Zeru I built bot-detection models over about 150K blockchain transactions.",
      "On the research side, my IJDSA 2026 paper scores credit risk for DeFi wallets from transaction graphs: AUC-ROC 0.8738, and all 100 highest-risk wallets were liquidated in the evaluation period. I also wrote a review of discrete representation learning (ICMLC 2026) and built a validation-first framework for small-sample EEG decoding. B.Tech in CSE (AI & ML), PES University, 2026.",
    ],
    introduction: [
      "I have always had the habit of examining scientific claims to find out how they function.",
      "Studying AI & ML at PES University gave that habit a direction: machine learning research, careful experiments, and the occasional outlandish idea.",
      "These days that means retrieval and ranking at work, and research that asks whether a result is real before asking how good it is.",
    ],
    interests: [
      "Search and ranking, and how to measure them honestly",
      "Discrete and quantised representations",
      "Small-data ML, where one pipeline bug can flip the conclusion",
      "Transaction graphs and credit risk in DeFi",
      "Voice and agent systems that survive bad networks",
    ],
    careerInterests: [
      "Open to collaborations, research discussions, and opportunities :)",
    ],
    philosophy: {
      quote:
        "A score means nothing until you know what produced it.",
      note: "More or less what my canine EEG study ended up being about.",
    },
    email: "bhoomikahegde85@gmail.com",
    links: [
      {
        id: "email",
        kind: "email",
        label: "Email",
        href: "mailto:bhoomikahegde85@gmail.com",
        handle: "bhoomikahegde85@gmail.com",
      },
      {
        id: "linkedin",
        kind: "linkedin",
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/bhoomika-r-hegde-2a1616201/",
        handle: "bhoomika-r-hegde",
      },
      {
        id: "github",
        kind: "github",
        label: "GitHub",
        href: "https://github.com/bhoomikahegde85",
        handle: "bhoomikahegde85",
      },
      {
        id: "scholar",
        kind: "scholar",
        label: "Google Scholar",
        href: "https://scholar.google.com/citations?hl=en&user=3ED7QO0AAAAJ",
        handle: "Publications",
      },
      {
        id: "website",
        kind: "website",
        label: "One-page portfolio",
        href: "https://bhoomikahegde.com/recruiter",
        handle: "bhoomikahegde.com/recruiter",
      },
    ],
    resume: { href: "/resume.pdf", fileName: "Bhoomika-R-Hegde-Resume.pdf", updated: "Dec 2026" },
    availability: { show: true, label: "Open to collaborations & research chats" },
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://bhoomikahegde.com",
    /** Where "Recruiter Mode" goes: the classic one-page portfolio, served at /recruiter. */
    recruiterUrl: "/recruiter",
  },

  experience: [
    {
      id: "wldd",
      organisation: "WLDD",
      role: "ML Engineer - I",
      start: "Aug 2026",
      end: "Present",
      kind: "full-time",
      story: [
        "WLDD is my first full-time job. I joined as an ML Engineer in August 2026 to work on creator search. A brand describes a campaign in plain words, and the system has to find the creators who fit it among more than 100K profiles.",
        "It starts with how a creator is represented. Gemini 3.1 Pro reads a creator's recent posts, including images and videos, and writes summaries of their niche, audience and style. Gemini Flash pulls out how creators describe themselves in their own words, and Gemini Flash-Lite classifies their handles. Early on I found that most posts had no summary at all, so text inside posters and videos never reached search. I made summarisation run for every post.",
        "Each summary is embedded with Gemini Embedding 2 and stored in Qdrant, one vector per facet. A brief is embedded the same way, every facet is searched separately, and the results are merged with weighted reciprocal rank fusion. I tuned the fusion weights on the evaluation set.",
        "For reranking I benchmarked four models: BGE reranker v2 m3, Voyage rerank-3, Qwen3 Reranker 0.6B running locally as a quantised ONNX model, and an LLM reranker. I kept the LLM reranker, then added a margin check that skips it when the first-stage search already has a clear winner. The check skips reranking on 34% of queries with no drop in accuracy.",
        "Gemini Flash-Lite also reads every brief and pulls out the brands, places and languages it mentions. Those become boosts for matching creators, and nobody gets filtered out.",
        "To measure all of this, I built an evaluation set of 79 labelled campaign briefs scored on Recall@1, Recall@5, nDCG and first-hit rank. For each brief I also track whether reranking fixed it or broke it, so a change that helps on average but hurts certain briefs is easy to spot.",
        "Later my focus moved from ranking to data quality. I reviewed 100 creators by hand to check what the models wrote about them, and traced one retrieval regression to Gemini downloading videos instead of reading them directly.",
      ],
      summary: "My first full-time role, building the ML behind creator search with Gemini models, embeddings and rerankers.",
      responsibilities: [
        "Own the ML behind creator search: creator representations, embeddings, retrieval, reranking and evaluation.",
      ],
      contributions: [
        "Built creator representations with Gemini: 3.1 Pro summarises posts (images and video included) into niche, audience and style, Flash extracts how creators describe themselves, and Flash-Lite classifies handles.",
        "Embedded each facet with Gemini Embedding 2 into Qdrant and merged per-facet searches with weighted reciprocal rank fusion, with weights tuned on the evaluation set.",
        "Benchmarked four rerankers (BGE reranker v2 m3, Voyage rerank-3, Qwen3 Reranker 0.6B as a local quantised ONNX model, and an LLM reranker) and kept the LLM reranker.",
        "Added a margin check that skips the reranker on 34% of queries without reducing accuracy.",
        "Used Gemini Flash-Lite to read each campaign brief for brands, places and languages and turn them into ranking boosts.",
        "Built a labelled evaluation set of 79 campaign briefs with Recall@1, Recall@5, nDCG, first-hit rank and a per-brief view of what reranking fixed or broke.",
        "Made every post get a multimodal summary so text inside images and videos reaches search, and fixed a regression where videos were downloaded instead of read directly.",
        "Reviewed 100 creators by hand to check enrichment quality, and kept creators' contact details private until sign-in existed.",
      ],
      achievements: [
        "Became the main contributor to the creator search service within my first few months.",
        "Came fourth in a company-wide hackathon with something I built on my own.",
      ],
      technologies: ["Gemini 3.1 Pro", "Gemini Flash", "Gemini Flash-Lite", "Gemini Embedding 2", "Qdrant", "Reciprocal rank fusion", "BGE / Voyage / Qwen3 rerankers", "LLM reranking", "Recall@k, nDCG", "TypeScript"],
      source: "resume.pdf, bhoomikahegde.com, her WLDD worklog and the model constants in her code (model names approved for publication; internal names, vendors of the LLM reranker, brands, people and metric values left out)",
    },
    {
      id: "yugasys",
      organisation: "Yugasys",
      role: "AI Engineer Intern",
      start: "Feb 2026",
      end: "Jun 2026",
      kind: "internship",
      story: [
        "At Yugasys I worked on HeiBuddy, a voice-based AI assistant that helps people reach everyday services. I mainly worked on the AI orchestration and the backend behind it.",
        "Take doctor booking. A user says, “HeiBuddy, book me an appointment with a gynaecologist tomorrow at 2 PM.” Whisper turns the speech into text, an LLM works out the intent (doctor booking) and pulls out the speciality, date and time, and the request goes to the service that books it. If something required is missing, the system asks for it instead of guessing.",
        "We also tried symptom-based requests, where someone says “I'm experiencing shivering and a sore throat” and doesn't know which doctor they need. I used ClinicalBERT, a BERT model pretrained on clinical text, to read the medical context and map the request to a suitable speciality.",
        "Orchestration is the layer between understanding what the user wants and getting it done. Intent tells me what the user wants; orchestration decides what happens next: which service to call, whether every required detail is there, what state the conversation is in, and what to do with the result. The agents ran on OpenAI and Claude models, and I connected them to the app through MCP, which gives an agent a standard way to discover and call tools and keeps the reasoning layer separate from how each tool works.",
        "When a tool fails, the LLM should never pretend the action worked. The execution layer returns a structured failure, and depending on whether it's temporary or permanent we retry with backoff, ask the user for different details, try another tool, or say plainly that it couldn't be done.",
        "A lot of my time went into speed and reliability. Voice runs in real time over WebSockets and Agora, with connection-state tracking, exponential backoff and heartbeats for weak networks, and I cut end-to-end response time 5x. The assistant covers more than ten workflows, and I ran the live demo at launch.",
        "This is where I got interested in agents. Understanding a request is only the first step. Making sure the action happens, reliably, is the harder engineering problem.",
      ],
      summary: "HeiBuddy, a voice AI assistant built on Whisper, LLM intent extraction, ClinicalBERT and MCP agents, with end-to-end response time cut 5x.",
      responsibilities: [
        "Owned the AI orchestration and backend for HeiBuddy, a voice assistant, across 10+ workflows.",
      ],
      contributions: [
        "Built the voice pipeline: Whisper speech-to-text, LLM intent and entity extraction (speciality, date, time), and routing to the service that performs the action.",
        "Used ClinicalBERT to map symptom descriptions to a suitable medical speciality for doctor booking.",
        "Built the orchestration layer: checks for required details, follow-up questions when something is missing, conversation state, and structured failure handling with retries, fallbacks and honest error messages.",
        "Connected agents running on OpenAI and Claude models to the app's capabilities through MCP, with clear service boundaries and event contracts.",
        "Kept real-time audio reliable over WebSockets and Agora with connection-state tracking, exponential backoff and heartbeats.",
      ],
      achievements: [
        "Cut end-to-end response time 5x.",
        "Ran the live demo at HeiBuddy's launch event.",
      ],
      technologies: ["Whisper", "OpenAI models", "Claude models", "ClinicalBERT", "LLM intent extraction", "AI agents", "Model Context Protocol (MCP)", "WebSockets", "Agora"],
      source: "resume.pdf, her interview notes (HeiBuddy, doctor booking, ClinicalBERT, orchestration, MCP, failure handling) and her answers: Whisper, LLM intent, OpenAI and Claude agents, 5x faster end-to-end response time; HeiBuddy name approved; Zeru = 4 protocols confirmed",
    },
    {
      id: "pes-ta-ada",
      organisation: "PES University",
      role: "Teaching Assistant, Advanced Data Analytics",
      start: "Aug 2025",
      end: "Dec 2025",
      kind: "teaching",
      story: [
        "From August to December 2025 I was a teaching assistant for Advanced Data Analytics at PES University, working with Dr. Bhaskar Jyothi Das on a course of 250 students. I wrote the exercises and case studies.",
        "Most of my time went to student teams building ML projects. I helped them clean data, build features, choose models and evaluate results, and I sat with teams when they were stuck on an architecture decision or a bug that didn't make sense yet.",
        "When I reviewed projects I looked for the problems I now check for in my own research: data leakage, weak baselines, unclear metrics, and claims the results didn't support.",
        "I also helped standardise grading so marks didn't drift across 250 submissions.",
      ],
      summary: "TA for Advanced Data Analytics: 250 students and a lot of ML project debugging.",
      responsibilities: [
        "Supported a 250-student Advanced Data Analytics course with Dr. Bhaskar Jyothi Das.",
        "Wrote the course's exercises, case studies and assignments.",
      ],
      contributions: [
        "Helped student teams through the ML workflow: cleaning data, building features, choosing models and evaluating results.",
        "Reviewed projects for data leakage, weak baselines, unclear metrics and unsupported claims.",
        "Mentored teams on project architecture, debugging and efficient algorithm implementation.",
      ],
      achievements: [
        "Helped standardise grading so assessment stayed consistent across 250 submissions.",
      ],
      technologies: ["Python", "Feature engineering", "Model selection", "Model evaluation", "Leakage checks"],
      source: "resume.pdf, bhoomikahegde.com, earlier resume and her interview notes",
    },
    {
      id: "zeru",
      organisation: "Zeru",
      role: "AI/ML Engineer Intern",
      start: "Jun 2025",
      end: "Aug 2025",
      kind: "internship",
      story: [
        "At Zeru I worked on bot detection for blockchain data, which meant telling automated activity apart from real users across 4 protocols and about 150K transactions.",
        "Each protocol records activity differently, so I built a modular Python pipeline with Pandas and NumPy where every protocol has its own preprocessing step that can change without touching the others.",
        "For the models I started with scikit-learn classifiers and gradient-boosted trees in XGBoost, then explored neural networks and graph-based methods that look at how wallets interact with each other.",
        "Every transaction is tagged from ingestion through to its final classification, so when a prediction looked wrong I could trace it back to the stage that produced it. Validation at each stage boundary and logged error states meant a broken step couldn't quietly feed bad data to the models.",
      ],
      summary: "Bot detection on blockchain data: classifiers over about 150K transactions from 4 protocols.",
      responsibilities: [
        "Built the data and modelling pipeline for bot detection across 4 blockchain protocols, about 150K transactions in total.",
      ],
      contributions: [
        "Benchmarked scikit-learn classifiers and XGBoost, and explored neural networks and graph-based methods for separating bots from real users.",
        "Built protocol-specific preprocessing in a modular Python pipeline (Pandas, NumPy), so each protocol's step could change independently.",
        "Tagged every transaction from ingestion to classification so any prediction could be traced and audited.",
        "Added validation at stage boundaries and logged error states so a failing step couldn't silently feed bad data to the models.",
      ],
      achievements: [
      ],
      technologies: ["Python", "Pandas", "NumPy", "scikit-learn", "XGBoost", "Neural networks", "Graph-based methods", "Classification"],
      source: "resume.pdf (Dec 2026), bhoomikahegde.com, earlier resume; model results not yet confirmed",
    },
    {
      id: "cie-ta",
      organisation: "CIE, PES University",
      role: "Teaching Assistant",
      start: "Jun 2025",
      end: "Jul 2025",
      kind: "teaching",
      story: [
        "In June and July 2025 I was a teaching assistant at CIE, PES University, helping student teams build a blockchain-based learning platform with NFT badges and smart contracts on the Polygon testnet.",
        "Most of my time went into the seam between the smart contracts and the UI: what the contract does, what the user sees, and what happens when a transaction fails.",
        "I also helped the teams with dApp development and product decisions.",
      ],
      summary: "Mentored students building a blockchain learning platform with NFT badges on the Polygon testnet.",
      responsibilities: [
        "Guided student teams building a blockchain-based learning MVP with NFT badges and smart contracts on the Polygon testnet.",
      ],
      contributions: [
        "Helped teams connect smart contract logic to the UI, including how the app handles failed transactions.",
        "Mentored teams on dApp development and product design.",
      ],
      achievements: [
      ],
      technologies: ["Polygon", "Smart contracts", "NFTs", "dApps"],
      source: "resume.pdf, bhoomikahegde.com, earlier resume (NFT badges, the seam between contracts and UI)",
    },
    {
      id: "grain-for-all",
      organisation: "Grain For All",
      role: "Engineer Intern",
      start: "Aug 2024",
      end: "Nov 2024",
      kind: "internship",
      story: [
        "At Grain For All I worked on EPA documents that arrived in inconsistent formats. The goal was to pull the information out of them and turn it into clean, structured data.",
        "I built a Python ETL pipeline with a plugin for each document format, so supporting a new format only needed a new plugin.",
        "The extraction ran as a multi-step reasoning pipeline. ReAct lets an LLM agent alternate between reasoning about a document and taking an action, and AutoGen coordinated several agents through the steps.",
        "Each stage validates its output and logs errors, so incorrect data couldn't silently flow into the next step. I worked with other teams in production to change parts of the pipeline without breaking anything downstream.",
      ],
      summary: "LLM agents and an ETL pipeline that turn messy EPA documents into structured data.",
      responsibilities: [
        "Built a Python ETL system that parses EPA documents in inconsistent formats and normalises them into structured outputs.",
      ],
      contributions: [
        "Designed a plugin architecture with one plugin per document format.",
        "Built a multi-step LLM reasoning pipeline with ReAct and AutoGen agents for information extraction.",
        "Added validation and logging at every stage to stop silent data corruption.",
        "Worked with cross-functional teams in production to update parts of the pipeline without breaking downstream steps.",
      ],
      achievements: [
      ],
      technologies: ["Python", "LLM agents", "ReAct", "AutoGen", "Information extraction", "ETL"],
      source: "resume.pdf, bhoomikahegde.com, earlier resume and her interview notes (plugin architecture, multi-step reasoning, validation between stages)",
    },
    {
      id: "cdsaml",
      organisation: "CDSAML, PES University",
      role: "Summer Intern",
      start: "Jun 2024",
      end: "Jul 2024",
      kind: "internship",
      story: [
        "In the summer of 2024 I interned at CDSAML, PES University, and built a chatbot that uses retrieval-augmented generation (RAG). LlamaIndex indexes the documents and retrieves the passages relevant to each question, and an LLM running locally through Ollama writes the answer from them, so answers stay grounded in the documents.",
        "I compared different RAG setups to see which worked best for which kinds of questions.",
      ],
      summary: "A RAG chatbot built with LlamaIndex and a local LLM through Ollama.",
      responsibilities: [
        "Built a RAG chatbot with LlamaIndex and Ollama that answers from retrieved documents.",
      ],
      contributions: [
        "Compared RAG pipeline setups to find what worked best for different use cases.",
      ],
      achievements: [
      ],
      technologies: ["RAG", "LlamaIndex", "Ollama", "Local LLMs"],
      source: "bhoomikahegde.com (not on the current resume)",
    },
  ],

  research: [
    {
      id: "defi-credit",
      title:
        "Transaction Graph-Based Predictive Hurdle Model for Credit Scoring in DeFi Lending Protocols",
      shortTitle: "DeFi Credit Scoring",
      year: "2026",
      venue: "IJDSA",
      status: "published",
      authors: "B. R. Hegde et al.",
      abstract:
        "A two-stage (hurdle) model that scores credit risk for wallets in DeFi lending, using how each wallet behaves, who it transacts with, and how risky its community is.",
      methodology: [
        "A two-stage hurdle model for credit risk.",
        "Three kinds of features: wallet behaviour, transaction-graph structure and community risk.",
        "Evaluated on 140K+ transactions across 13K+ wallets.",
      ],
      findings: [
        { text: "The integrated score achieved an AUC-ROC of 0.8738.", level: "verified" },
        {
          text: "All 100 highest-risk wallets were liquidated in the evaluation period.",
          level: "verified",
        },
      ],
      metrics: [
        { label: "AUC-ROC", value: "0.8738", detail: "Integrated score", level: "verified" },
        { label: "Transactions", value: "140K+", level: "verified" },
        { label: "Wallets", value: "13K+", level: "verified" },
        {
          label: "Top-100 risk wallets liquidated",
          value: "100 / 100",
          detail: "In the evaluation period",
          level: "verified",
        },
      ],
      technologies: ["Graph features", "Credit-risk modelling", "Hurdle model", "Python"],
      links: [],
      figure: "defi-pipeline",
    },
    {
      id: "canine-eeg",
      title: "Canine EEG Validation before Decoding",
      shortTitle: "Canine EEG Validation",
      year: "2026",
      venue: "arXiv (in preparation)",
      venueFull:
        "Recovering Missing Trial Labels From Randomization Constraints: A Validation Pipeline for Small-Sample EEG Decoding",
      status: "preprint",
      authors: "B. R. Hegde",
      abstract:
        "Before trusting a canine EEG decoder, I checked everything that could fool it: file import bugs, shaky labels, recording artefacts, and the model learning which dog it is instead of the condition. I use the classifier as a probe, and the checks are the result.",
      methodology: [
        "Public canine EEG data from Magyari et al. (2020): 17 Neuroscan CNT recordings, 8 channels at 1000 Hz.",
        "Validation before modelling: CNT import, event stream, candidate label mapping, QC thresholds and subject structure.",
        "Each epoch reduced to 88 features: 8 channels × 11 measures (five band powers, three Hjorth parameters, line length, mean, variance).",
        "Scaled logistic regression per fold with hyperparameters fixed in advance; leave-one-dog-out evaluation.",
        "Within-dog shuffled-label null: 20 permutations per dog, giving each dog its own null distribution.",
        "Every run records raw checksums, config hash, software versions, seed, exact command and report checksums.",
      ],
      findings: [
        {
          text: "17/17 recordings pass the corrected 32-bit CNT import check with checksum agreement (max MNE/header scaling error 2.91e-11 µV).",
          level: "verified",
        },
        {
          text: "9 recordings match the exact event design; 8 require event review.",
          level: "verified",
        },
        {
          text: "Leave-one-dog-out macro AUC is 0.5034 vs a within-dog null mean of 0.4963 (SD 0.0091, p95 0.5095); 0 of 16 dog folds beat their own null p95.",
          level: "verified",
        },
        {
          text: "The original trigger-code-to-stimulus codebook was not recovered locally, so condition labels remain candidate labels.",
          level: "exploratory",
        },
        {
          text: "More dogs and verified labels could change the result; a second dataset is being sought to test whether the same issues recur.",
          level: "ongoing",
        },
      ],
      metrics: [
        { label: "Dogs", value: "16", detail: "Dog 40 excluded (QC / event integrity)", level: "verified" },
        { label: "Epochs", value: "2,820", detail: "Repeated measures, not independent samples", level: "verified" },
        { label: "Macro AUC (LODO)", value: "0.5034", detail: "Chance = 0.5", level: "verified" },
        { label: "Null p95", value: "0.5095", detail: "20 permutations per dog", level: "verified" },
      ],
      technologies: ["Python", "MNE", "scikit-learn", "Logistic regression", "Permutation testing"],
      links: [
        { label: "Manuscript (PDF)", href: "/canine-eeg-manuscript.pdf", kind: "pdf" },
        { label: "Case study", href: "/recruiter/research", kind: "page" },
        {
          label: "Figshare dataset",
          href: "https://figshare.com/articles/dataset/EEG_data_of_experiment_in_paper_manuscript_titled_Event-related_potentials_reveal_limited_readiness_to_access_phonetic_details_during_word_processing_in_dogs_Authors_Magyari_L_Husz_r_Zs_Turz_A_Andics_A/9807758/1",
          kind: "dataset",
        },
        { label: "Source paper (Magyari et al.)", href: "https://pubmed.ncbi.nlm.nih.gov/33489257/", kind: "paper" },
      ],
      figure: "eeg-null",
    },
    {
      id: "discrete-representation",
      title: "Discrete Representation Learning: A Review",
      shortTitle: "Discrete Representation Learning",
      year: "2026",
      venue: "ICMLC",
      status: "accepted",
      authors: "B. R. Hegde et al.",
      abstract:
        "A tour of discrete representation learning: VQ-VAE, product quantisation and other discrete latent models, compared on architecture, training objective and how they're used in generative modelling.",
      methodology: [
        "Comparative review of VQ-VAE, product quantisation and discrete latent models.",
        "Axes of comparison: architectures, training objectives and generative-modelling applications.",
      ],
      findings: [],
      metrics: [],
      technologies: ["VQ-VAE", "Product quantisation", "Generative models"],
      links: [],
    },
    {
      id: "phase-stretch",
      title: "Phase Stretch Transform and Adversarial Perturbations",
      shortTitle: "Phase Stretch Transform",
      year: "2026",
      status: "in-progress",
      authors: "B. R. Hegde",
      abstract: "Do adversarial attacks leave a trace in the phase of the Phase Stretch Transform (PST) that ordinary noise doesn't? I test this on CIFAR-10 with my own differentiable PST, independently trained classifiers and controls matched to each attack's energy.",
      methodology: [
        "A differentiable PST, checked against the PhyCV reference implementation on synthetic inputs.",
        "FGSM and PGD attacks (ε = 8/255) on ResNet-18 classifiers trained on CIFAR-10, across three seeds.",
        "Controls matched to each adversarial example's RMS: random-sign, Gaussian, low-frequency, shuffled and sign-reversed noise.",
        "A linear detector on PST features, a white-box adaptive attack, and image-bootstrap confidence intervals. Calibration uses validation data only; the test split stays untouched.",
      ],
      findings: [
        { text: "In a one-seed pilot, a detector on PST features reached an AUC of 0.897 on FGSM and 0.776 on PGD, and chance (0.509) on a low-frequency control.", level: "exploratory" },
        { text: "Noise with the same RMS and no classifier involved reproduced those AUCs within 0.034, so the detector may be measuring perturbation energy rather than adversarial structure. An adaptive attack evaded it.", level: "exploratory" },
        { text: "Across three seeds the attacks reproducibly change selected PST phase summaries, but they show no attack-specific signal beyond the RMS-matched controls.", level: "exploratory" },
        { text: "Next: whether PST adds anything as an extra classification input (RGB vs PST vs RGB+PST vs RGB+Sobel/Scharr), using an equivalence test with a ±0.5 percentage-point margin.", level: "ongoing" },
      ],
      metrics: [
        { label: "Pilot detector AUC (FGSM)", value: "0.897", detail: "One seed; ResNet-18", level: "exploratory" },
        { label: "Same-energy noise", value: "±0.034", detail: "Reproduced the attack AUCs", level: "exploratory" },
        { label: "Seeds", value: "3", detail: "Independently trained classifiers", level: "exploratory" },
      ],
      technologies: ["Phase Stretch Transform", "PhyCV", "CIFAR-10", "ResNet-18", "FGSM / PGD", "Bootstrap CIs", "Equivalence testing"],
      links: [{ label: "PST paper (Asghari & Jalali, 2015)", href: "https://doi.org/10.1155/2015/687819", kind: "paper" }],
    },
  ],

  projects: [
    {
      id: "pq-vae",
      title: "Image Representation Enhancement using ViT and Product Quantisation",
      year: "2024",
      categories: ["Machine Learning", "Research"],
      overview:
        "VQ-VAE2 left me unconvinced about codebook efficiency, so I built a PQ-VAE that pairs a Vision Transformer encoder with product-quantised codebooks.",
      problem:
        "VQ-VAE2 had limits in representation quality and codebook efficiency.",
      approach: [
        "Proposed a PQ-VAE to get better representations out of a more efficient codebook.",
        "Built the encoding pipeline: a Vision Transformer, a structured split of the latent space, and codebooks learned with gradients.",
      ],
      architecture: ["Image", "ViT encoder", "Latent decomposition", "Product-quantised codebooks", "Decoder"],
      stack: ["PyTorch", "Vision Transformers", "VQ-VAE", "Product quantisation", "SSIM / SNR"],
      outcomes: [
        "Improved reconstruction quality and compression efficiency over baseline models, validated using SNR and SSIM.",
        "Contributed to a companion paper accepted at ICMLC 2026.",
      ],
      links: [
        {
          label: "Open in Google Colab",
          href: "https://drive.google.com/file/d/1oLzT2VzDT0Wc3tvFH_QNETKO6q0KNTtR/view?usp=sharing",
        },
      ],
      relatedResearch: "discrete-representation",
    },
    {
      id: "dog-activity",
      title: "Event-Driven Multimodal Dog Activity Recognition System",
      year: "2024",
      categories: ["Software Engineering", "Machine Learning", "Artificial Intelligence"],
      overview:
        "A system that works out what a dog is doing from video and sensor data, with frames and sensor streams kept in sync through Kafka.",
      problem:
        "Multimodal streams (video frames and sensor data) must stay time-aligned and survive failures for activity recognition to be reliable.",
      approach: [
        "Built an event-driven platform for recognising activity from several data streams at once.",
        "Put CLIP zero-shot inference behind REST APIs.",
      ],
      architecture: ["Video + biosignal streams", "Kafka topics", "FastAPI services", "CLIP zero-shot inference", "PostgreSQL"],
      stack: ["Python", "Kafka", "FastAPI", "PostgreSQL", "Docker", "CLIP"],
      implementation: [
        "Services talk through API contracts and Kafka schemas, with retries and tracing all the way through.",
        "Logs, retries and dead-letter queues, so failures don't silently eat data.",
        "Tests around the inference service.",
      ],
      links: [{ label: "GitHub", href: "https://github.com/bhoomikahegde85/dog-activity-system" }],
    },
    {
      id: "relational-kg",
      title: "Relational Knowledge Graph for Question Answering",
      year: "2024",
      categories: ["Artificial Intelligence", "Data Engineering", "Software Engineering"],
      overview:
        "You ask a database a question in plain English. The system turns the schema into a knowledge graph and answers with graph queries plus semantic search.",
      problem:
        "Structured databases are hard to query in natural language without an explicit model of entities and relationships.",
      approach: [
        "Modelled the database as a knowledge graph with RDF and queried it with SPARQL.",
        "Added transformer embeddings and semantic search on top, so questions don't have to match the schema word for word.",
      ],
      architecture: ["Relational schema", "Entity & relation extraction", "RDF graph", "SPARQL + semantic search", "Answer"],
      stack: ["Python", "SQL", "RDF", "SPARQL", "Transformer embeddings"],
      implementation: [
        "Transformation steps that turn tables and keys into entities and relationships.",
      ],
      links: [
        {
          label: "GitHub",
          href: "https://github.com/bhoomikahegde85/Relational-Knowledge-graph-for-question-answering-on-relational-databases",
        },
      ],
    },
    {
      id: "eeg-pipeline",
      title: "Canine EEG Validation Pipeline",
      year: "2026",
      categories: ["Research", "Machine Learning"],
      overview:
        "The checks behind the canine EEG study, as a reusable pipeline: import, events, labels, QC and confounds, all before any decoding.",
      problem:
        "With 16 dogs and 2,820 epochs, a decoder can easily learn dog identity, session structure or import errors instead of condition signal.",
      approach: [
        "Treat the classifier as a validation probe, not the result.",
        "Leave-one-dog-out evaluation compared against a dog-preserving shuffled-label null.",
      ],
      architecture: ["Raw CNT", "Events", "Labels + QC", "Confounds", "Claim (only if supported)"],
      stack: ["Python", "MNE", "scikit-learn"],
      challenges: [
        "A previous import path treated 32-bit CNT samples as split 16-bit words; fixing it was the first step before anything else could be trusted.",
        "Trigger codes can have the right counts and order even when the stimulus mapping is incomplete, so event consistency and label meaning are checked separately.",
      ],
      outcomes: [
        "17/17 recordings pass the corrected 32-bit import check with checksum agreement.",
        "A calibrated baseline (macro AUC 0.5034 vs null p95 0.5095) for future labels, features and cohorts.",
      ],
      links: [
        { label: "Manuscript (PDF)", href: "/canine-eeg-manuscript.pdf" },
        { label: "Case study", href: "/recruiter/research" },
      ],
      relatedResearch: "canine-eeg",
    },
    {
      id: "academic-management",
      title: "Academic Management System",
      year: "2024",
      categories: ["Software Engineering"],
      overview:
        "A university portal split into separate services for scheduling, feedback and users, so each one can change without breaking the others.",
      approach: [
        "Each service had its own API contract, so one part could change without touching the rest.",
        "Containerised with Docker.",
      ],
      architecture: ["Scheduling service", "Feedback service", "User service", "REST contracts", "Docker"],
      stack: ["Docker", "REST", "Domain-driven design", "Microservices"],
      links: [{ label: "GitHub (team repository)", href: "https://github.com/deekshitasriyaak/CC_SectionA_Team14" }],
    },
  ],

  skills: [
    {
      id: "programming",
      name: "Programming",
      description: "Languages used in production and research work.",
      skills: [
        { name: "Python", evidence: [{ type: "experience", id: "zeru" }, { type: "experience", id: "grain-for-all" }, { type: "project", id: "dog-activity" }, { type: "research", id: "canine-eeg" }] },
        { name: "TypeScript", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "SQL", evidence: [{ type: "project", id: "relational-kg" }] },
      ],
    },
    {
      id: "ml",
      name: "Machine Learning",
      description: "Classical ML, evaluation and statistical validation.",
      skills: [
        { name: "scikit-learn", evidence: [{ type: "experience", id: "zeru" }, { type: "research", id: "canine-eeg" }] },
        { name: "XGBoost", evidence: [{ type: "experience", id: "zeru" }] },
        { name: "Graph-based features", evidence: [{ type: "research", id: "defi-credit" }, { type: "experience", id: "zeru" }] },
        { name: "Credit-risk modelling", evidence: [{ type: "research", id: "defi-credit" }] },
        { name: "Retrieval evaluation (Recall@k, nDCG)", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Permutation / null testing", evidence: [{ type: "research", id: "canine-eeg" }] },
      ],
    },
    {
      id: "dl",
      name: "Deep Learning",
      description: "Representation learning and multimodal models.",
      skills: [
        { name: "PyTorch", evidence: [{ type: "project", id: "pq-vae" }] },
        { name: "Vision Transformers", evidence: [{ type: "project", id: "pq-vae" }] },
        { name: "VQ-VAE & product quantisation", evidence: [{ type: "project", id: "pq-vae" }, { type: "research", id: "discrete-representation" }] },
        { name: "CLIP (zero-shot)", evidence: [{ type: "project", id: "dog-activity" }] },
      ],
    },
    {
      id: "ai",
      name: "Applied AI & LLMs",
      description: "Search, ranking and agentic systems built on language models.",
      skills: [
        { name: "Semantic search", evidence: [{ type: "experience", id: "wldd" }, { type: "project", id: "relational-kg" }] },
        { name: "LLM reranking", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Gemini (Pro, Flash, Flash-Lite, Embedding)", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Rerankers (BGE, Voyage, Qwen3)", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Multimodal summarisation (image, video)", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "RAG (LlamaIndex, Ollama)", evidence: [{ type: "experience", id: "cdsaml" }] },
        { name: "Agent workflows (ReAct, AutoGen)", evidence: [{ type: "experience", id: "grain-for-all" }] },
        { name: "Model Context Protocol (MCP)", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "Whisper speech-to-text & LLM intent extraction", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "ClinicalBERT", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "OpenAI & Claude models (agents)", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "Knowledge graphs (RDF, SPARQL)", evidence: [{ type: "project", id: "relational-kg" }] },
      ],
    },
    {
      id: "data",
      name: "Data Engineering",
      description: "Pipelines, queues and stores that keep data trustworthy.",
      skills: [
        { name: "Pandas & NumPy", evidence: [{ type: "experience", id: "zeru" }] },
        { name: "ETL pipelines", evidence: [{ type: "experience", id: "grain-for-all" }, { type: "experience", id: "zeru" }] },
        { name: "BullMQ & Redis", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Kafka", evidence: [{ type: "project", id: "dog-activity" }] },
        { name: "MongoDB", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "Qdrant (vector DB)", evidence: [{ type: "experience", id: "wldd" }] },
        { name: "PostgreSQL", evidence: [{ type: "project", id: "dog-activity" }] },
      ],
    },
    {
      id: "swe",
      name: "Software Engineering",
      description: "Services, contracts and real-time systems.",
      skills: [
        { name: "FastAPI & REST", evidence: [{ type: "project", id: "dog-activity" }, { type: "project", id: "academic-management" }] },
        { name: "WebSockets & Agora", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "Microservices", evidence: [{ type: "project", id: "academic-management" }, { type: "experience", id: "yugasys" }] },
        { name: "Docker", evidence: [{ type: "project", id: "dog-activity" }, { type: "project", id: "academic-management" }] },
        { name: "CI/CD", evidence: [{ type: "experience", id: "yugasys" }] },
        { name: "Smart contracts (Polygon)", evidence: [{ type: "experience", id: "cie-ta" }] },
      ],
    },
    {
      id: "research",
      name: "Research",
      description: "How results are produced, checked and reported.",
      skills: [
        { name: "EEG analysis (MNE)", evidence: [{ type: "research", id: "canine-eeg" }] },
        { name: "Subject-independent evaluation", evidence: [{ type: "research", id: "canine-eeg" }] },
        { name: "Reproducible pipelines", evidence: [{ type: "research", id: "canine-eeg" }, { type: "experience", id: "wldd" }] },
        { name: "Literature review", evidence: [{ type: "research", id: "discrete-representation" }] },
        { name: "Teaching & mentoring", evidence: [{ type: "experience", id: "pes-ta-ada" }, { type: "experience", id: "cie-ta" }] },
      ],
    },
  ],

  education: [
    {
      id: "pes",
      institution: "PES University",
      degree: "B.Tech",
      field: "Computer Science and Engineering (AI & ML)",
      start: "2022",
      end: "2026",
      location: "Bengaluru",
      highlights: [
        "DAC scholarships",
        "Head of Sponsorship, Aatmatrisha '25",
        "Head of Sponsorship, Chords '24",
        "Head of Social Media, AIKYA",
        "Guinness World Record",
        "State-level Carrom and Yoga awardee",
      ],
    },
  ],

  /** None are listed on the current resume. Add entries here to populate Finder and Recruiter Mode. */
  certifications: [],

  notes: [
    {
      id: "curious",
      title: "Things I'm curious about",
      kicker: "Open questions",
      body: [
        "Whether the problems I hit in canine EEG show up again in a second dataset: the import bug, the uncertain labels, the risk of a model just learning which dog it is.",
        "And once the labels are verified, what can a decoder say about the conditions?",
      ],
    },
    {
      id: "learning",
      title: "What I'm learning right now",
      kicker: "In progress",
      body: [
        "Most of my learning right now happens in a research project on the Phase Stretch Transform (PST). PST comes from the Jalali Lab at UCLA. It is inspired by photonic time stretch and finds edges and texture through a pure phase operation, where most edge detectors work on amplitude. It ships in PhyCV, the lab's open-source library of physics-inspired computer vision.",
        "An attack like FGSM or PGD nudges a CIFAR-10 image just enough to fool a classifier. I wanted to know whether PST phase picks up that change in a way ordinary noise doesn't. I wrote my own differentiable PST, checked it against PhyCV's reference implementation, and tested it on three independently trained classifiers with controls matched to each attack's energy.",
        "So far the answer is a careful no. The attacks shift PST phase reproducibly, and in my pilot a detector on PST features reached an AUC of 0.897 on FGSM. Random noise with the same energy produced almost the same scores, though, so the detector may be measuring perturbation energy rather than adversarial structure, and an adaptive attack got past it. It's the same lesson as my EEG work: a good number needs the right control before it means anything.",
        "Next I'm testing whether PST helps as an extra input for classification, comparing RGB, PST, RGB plus PST, and RGB plus classic edge filters. I'm using an equivalence test, because a deterministic transform can't add information that isn't already in the RGB image.",
        "Outside the lab I'm reading the dermatology literature on the skin barrier. That's in the skincare note.",
      ],
      items: [
        "Phase Stretch Transform: Asghari & Jalali (2015)",
        "PhyCV, Jalali Lab's physics-inspired vision library (PST, PAGE, VEViD)",
        "Adversarial robustness: FGSM, PGD and adaptive attacks",
        "Equivalence testing (TOST) for showing no meaningful difference",
      ],
    },
    {
      id: "interests",
      title: "Off the clock",
      kicker: "Hobbies",
      body: [
        "I used to perform yoga and dance professionally. Yoga went well enough that I won first place at state level.",
        "Then I went to nationals and lost to my own sister, who competes at national level too. The win stayed in the family, just not with me.",
        "I trained in Bharatanatyam and performed it professionally until I stopped dancing.",
        "These days I jog, trek, surf and travel, and nobody's keeping score. I love food more than all of them.",
      ],
      items: [
        "Yoga: first place at state level",
        "Bharatanatyam: trained and performed professionally",
        "Carrom: state-level awardee",
        "Part of a Guinness World Record",
        "Jogging, trekking, surfing, travelling and food",
      ],
    },
    {
      id: "outside",
      title: "Life outside engineering",
      kicker: "Campus & community",
      body: [
        "At PES I spent a lot of time on the people side of things, mostly raising money.",
        "As Head of Sponsorship for Aatmatrisha '25, the college's flagship fest, I led a team of 300 people and raised about ₹15 lakh in total, the highest in the fest's history. Sponsors included PhysicsWallah, Aditya Birla, Aditya Birla Real Estate, Philips and The Belgian Waffle Co., among many others.",
        "A year earlier I was Head of Sponsorship for Chords '24, the flagship event of Ninaada, the music club. I led a group of 50 people and raised ₹1 lakh, the highest Chords had raised up to that year.",
        "I also headed the social media team for AIKYA, a student community, and we grew its followers 2.5x.",
      ],
      items: [
        "Head of Sponsorship, Aatmatrisha '25: about ₹15 lakh raised with a 300-person team",
        "Head of Sponsorship, Chords '24: ₹1 lakh raised with a 50-person team",
        "Head of Social Media, AIKYA: followers grew 2.5x",
      ],
    },
    {
      id: "skincare",
      title: "Skincare & the science of formulations",
      kicker: "A quieter obsession",
      body: [
        "I like the science behind skincare formulations, so I've started reading the dermatology literature the way I'd read an ML paper: what the claim is, what evidence backs it, and what's still uncertain.",
        "The outermost layer of skin, the stratum corneum, works as one defensive system, and learning that changed how I see skin. Hydration, antimicrobial defence, shedding and the permeability barrier share the same lipids and pathways, so disturbing one can affect the others.",
        "A few details that stuck. The upper epidermis sits at a pH of about 4.5 to 5.0, and that acidity shapes lipid processing, barrier repair and how cells shed. Barrier lipids (ceramides, cholesterol and free fatty acids) need the right proportions: in the studies Elias reviews, an incomplete mix delays recovery, an equimolar mix normalises it, and a 3:1:1 ratio can speed it up. I also liked a lesson from the histidine-to-urocanic-acid story: a biologically plausible mechanism isn't necessarily the dominant one.",
        "Sensitive skin turned out to have a precise definition. A 2017 expert consensus describes it as a syndrome of stinging, burning, pain, itch or tingling in response to things that normally shouldn't cause them, and the skin can look completely normal.",
        "This is where it meets ML. If two products contain the same three ingredients in different proportions, will they produce the same response? I'm exploring whether a model could predict how quickly someone's barrier recovers after a formulation, learn how lipid ratios affect that recovery, or describe skin better with measurable barrier traits than with the usual skin-type labels. I still need to check the recent literature before calling any of this a research gap.",
      ],
      items: [
        "Elias (2005): the stratum corneum as an integrated defensive system",
        "Elias & Choi (2005), Experimental Dermatology: interactions among stratum corneum defensive functions",
        "Misery et al. (2017), Acta Dermato-Venereologica: an expert definition of sensitive skin",
      ],
    },
  ],
};

export default portfolio;
