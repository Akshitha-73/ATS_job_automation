export const DEFAULT_RESUME_LATEX = String.raw`%%%%
% Akshitha Chittireddy's Resume
%%%%

\documentclass[letterpaper,10pt]{article}

% Dependencies
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{fancyhdr}
\usepackage{fontawesome5}
\usepackage{multicol}
\usepackage{bookmark}
\usepackage{lastpage}

% Serif
\usepackage{CormorantGaramond}
\usepackage{charter}

% Colors
\usepackage{xcolor}
\definecolor{accentTitle}{HTML}{0e6e55}
\definecolor{accentText}{HTML}{0e6e55}
\definecolor{accentLine}{HTML}{a16f0b}

% Misc. Options
\pagestyle{fancy}
\fancyhf{}
\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}
\urlstyle{same}

% Adjust Margins
\addtolength{\oddsidemargin}{-0.7in}
\addtolength{\evensidemargin}{-0.5in}
\addtolength{\textwidth}{1.19in}
\addtolength{\topmargin}{-0.7in}
\addtolength{\textheight}{1.4in}

\setlength{\multicolsep}{-3.0pt}
\setlength{\columnsep}{-1pt}
\setlength{\tabcolsep}{0pt}
\setlength{\footskip}{3.7pt}
\raggedbottom
\raggedright

% ATS Readability
\input{glyphtounicode}
\pdfgentounicode=1

%-----------------%
% Custom Commands %
%-----------------%

\newcommand{\documentTitle}[2]{
  \begin{center}
    {\Huge\color{accentTitle} #1}
    \vspace{10pt}
    {\color{accentLine} \hrule}
    \vspace{2pt}
    \footnotesize{#2}
    \vspace{2pt}
    {\color{accentLine} \hrule}
  \end{center}
}

\newcommand{\documentFooter}[1]{
  \setlength{\footskip}{10.25pt}
  \fancyfoot[C]{\footnotesize #1}
}

\newcommand{\numberedPages}{
  \documentFooter{\thepage/\pageref{LastPage}}
}

\titleformat{\section}{
  \vspace{-5pt}
  \color{accentText}
  \raggedright\large\bfseries
}{}{0em}{}[\color{accentLine}\titlerule]

\newcommand{\tinysection}[1]{
  \phantomsection
  \addcontentsline{toc}{section}{#1}
  {\large{\bfseries\color{accentText}#1} {\color{accentLine} |}}
}

\newcommand{\heading}[2]{
  \hspace{10pt}#1\hfill#2\\
}

\newcommand{\headingBf}[2]{
  \heading{\textbf{#1}}{\textbf{#2}}
}

\newcommand{\headingIt}[2]{
  \heading{\textit{#1}}{\textit{#2}}
}

\newenvironment{resume_list}{
  \vspace{-7pt}
  \begin{itemize}[itemsep=-2px, parsep=1pt, leftmargin=30pt]
}{
  \end{itemize}
}

\newcommand{\itemTitle}[1]{
  \item[] \underline{#1}\vspace{4pt}
}

\renewcommand\labelitemi{--}

%======================%
% Akshitha's Resume    %
%======================%

\begin{document}

  %---------%
  % Heading %
  %---------%

  \documentTitle{Akshitha Chittireddy}{
    \href{tel:9912141473}{
      \raisebox{-0.05\height} \faPhone\ 9912141473} ~ | ~
    \href{mailto:akshithachittireddy1478@gmail.com}{
      \raisebox{-0.15\height} \faEnvelope\ Email} ~ | ~
    \href{https://www.linkedin.com/in/akshithachittireddy}{
      \raisebox{-0.15\height} \faLinkedin\ linkedin} ~ | ~
    \href{https://github.com/Akshitha-73}{
      \raisebox{-0.15\height} \faGithub\ github}
  }

  %-----------%
  % Summary   %
  %-----------%

  \section{Summary}
  \vspace{5pt}
  AI Engineer with \textbf{2 years of experience} building LLM-powered automation systems, RAG pipelines, and
  multi-agent workflows at production scale. Specialized in \textbf{LangChain, LangGraph, CrewAI, FastAPI}, and
  vector-based semantic search. Experienced in end-to-end AI system design --- from webhook ingestion and async
  processing to Human-in-the-Loop (HITL) review workflows and enterprise deployment.

  %--------%
  % Skills %
  %--------%

   \section{Skills}
  \vspace{5pt}
  \begin{itemize}[itemsep=-3px, parsep=5pt, leftmargin=115pt]
    \item[\textbf{Agentic AI \& LLMs :}]  LangChain, LangGraph, CrewAI, OpenAI APIs, Hugging Face Transformers, Prompt Engineering, Multi-Agent Systems
    \item[\textbf{RAG \& Search :}]        RAG Pipelines, Semantic Search, pgvector, Embedding Models, Vector Databases, FAISS
    \item[\textbf{ML \& NLP :}]            Machine Learning, Deep Learning, NLP, Transformer Fine-tuning, Scikit-learn, BART, T5
    \item[\textbf{Backend \& DBs :}]       FastAPI, REST APIs, PostgreSQL, Redis, MySQL, Python, SQL
    \item[\textbf{Cloud \& DevOps :}]      Docker, Git, GitHub, AWS, Azure
    \item[\textbf{Platforms :}]            OpenAI Platform, Google AI Studio, Anthropic API
  \end{itemize}

  %------------%
  % Experience %
  %------------%

\section{Experience}

\headingBf{Tek Leaders Inc.}{Nov 2025 -- Present}
\headingIt{AI Engineer}{Hyderabad}
\begin{resume_list}
  \item Built \textbf{production LLM-based ticket routing pipelines} using LangChain, LangGraph, and CrewAI ---
        reducing manual triaging effort by \textbf{60\%} through automated classification, priority handling,
        and region-aware assignment across classification, priority, and region-assignment agents.
  \item Built \textbf{RAG-based pipelines} on SAP COPA data to enable context-aware retrieval and financial
        decision support, implementing chunking strategies, embedding generation, and semantic retrieval using
        \textbf{pgvector} for improved grounding and response relevance.
  \item Designed \textbf{Human-in-the-Loop (HITL) review workflows} enabling supervisors to validate, override,
        and audit AI-generated routing decisions --- a key reliability control for enterprise deployment.
  \item Implemented \textbf{real-time webhook ingestion} via Redis Streams with async FastAPI workers for
        scalable background task execution.
  \item Integrated \textbf{pgvector semantic similarity matching} for duplicate ticket detection across support
        categories.
\end{resume_list}

\headingBf{AiSPRY}{Aug 2024 -- Oct 2025}
\headingIt{Junior Data Scientist}{Hyderabad}
\begin{resume_list}
  \item Built a \textbf{legal document analysis system} to identify relevant sections for penalty and bail
        determination, achieving \textbf{80\%+ accuracy} and reducing processing time by \textbf{70\%}.
  \item Developed a \textbf{transformer-based text summarization system} using BART and T5, reducing document
        review time by \textbf{60\%} and improving accessibility.
  \item Implemented \textbf{semantic search using FAISS} for efficient retrieval across large document datasets.
  \item Fine-tuned and optimized \textbf{transformer-based NLP models} for classification and regression across
        enterprise use cases using Scikit-learn and Hugging Face.
  \item Built \textbf{ETL pipelines} integrating REST APIs, third-party services, and PostgreSQL for
        large-scale enterprise data processing.
  \item Developed \textbf{FastAPI backend applications} for ML workflows and internal automation tools.
\end{resume_list}

  %----------%
  % Projects %
  %----------%

\section{Projects}

\headingBf{End-to-End Agentic Recruitment Automation System}{}
\begin{resume_list}
  \item Built a \textbf{fully autonomous recruitment platform} using LangChain and CrewAI --- covering job
        description analysis, resume parsing, candidate ranking, and automated shortlisting.
  \item Implemented \textbf{candidate scoring} using OpenAI embeddings and pgvector similarity matching for
        explainable ranking workflows.
  \item Automated \textbf{candidate screening emails} via Gmail SMTP; integrated calendar agents for
        interviewer and candidate availability checks and multi-round interview scheduling.
  \item Generated \textbf{personalized offer letters} using candidate data from PostgreSQL.
  \item \textbf{Tools:} Python, LangChain, CrewAI, FastAPI, PostgreSQL, pgvector, OpenAI APIs
\end{resume_list}

\headingBf{AI-Powered Ticket Routing \& Automation System}{}
\begin{resume_list}
  \item Independent POC extending enterprise ticket routing concepts --- implemented with
        \textbf{Zoho Desk API sandbox} for priority-based and region-aware assignment.
  \item Implemented \textbf{LLM-based classification pipelines} for automatic ticket categorization, routing,
        and SLA-aware escalation.
  \item Built \textbf{async ingestion workflows} using Redis Streams for real-time ticket processing from
        email and API-based input channels.
  \item Integrated \textbf{vector embedding-based duplicate ticket detection} using pgvector similarity search.
  \item \textbf{Tools:} Python, FastAPI, Redis, PostgreSQL, Zoho Desk API, LangChain, pgvector
\end{resume_list}

  %-----------%
  % Education %
  %-----------%

  \section{Education}

  \headingBf{Kakatiya University, Warangal}{Jun 2020 -- May 2024}
  \headingIt{Bachelor of Technology in Civil Engineering}{CGPA: 8.7 / 10}

  \vspace{5pt}
  \headingBf{360DigiTMG, Hyderabad}{May 2024}
  \headingIt{Machine Learning \& Data Science Program}{}

  %----------------%
  % Certifications %
  %----------------%

  \section{Certifications}

  \begin{resume_list}
    \item \href{https://drive.google.com/file/d/1TqMBDeMF6u3ZcoJ_hkBTqFxpLBnIXN69/view}{%
          The LLM Course -- Hugging Face Instructors}
    \item \href{https://drive.google.com/file/d/1hKhinkMpRFiWO36zBNSVSkK7vpnMBrRd/view}{%
          Data Science using Python Programming}
    \item \href{https://courses.cognitiveclass.ai/certificates/511a78c9c0d44c01a7f77678372352d8}{%
          Python 101 for Data Science -- IBM}
  \end{resume_list}

\end{document}`
