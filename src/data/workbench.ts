export type WorkbenchCategory =
  | "ML & Research"
  | "Backend"
  | "Frontend"
  | "Cloud & Infra"
  | "Tools";

export interface WorkbenchItem {
  title: string;
  description: string;
  imgSrc: string;
  link: string;
  category: WorkbenchCategory;
  /** Project slugs (matching `/projects` slugs) where this tool was actually
   *  used. The /workbench card surfaces these as small "Used in: <project>"
   *  links so the tool listing has proof attached, not just self-claim. */
  usedIn?: { slug: string; name: string }[];
}

// The logos are files of this site (public/workbench), from Simple Icons and from the "logos"
// set of Iconify, both CC0. They were loaded from those services before, and an address that
// one of them changed left two cards without a logo.
export const workbenchItems: WorkbenchItem[] = [
  // ------------------------------------------------------------------
  // ML & Research
  // ------------------------------------------------------------------
  {
    title: "PyTorch",
    description:
      "My primary framework for research. Every paper I've published, every model I've trained, runs on PyTorch.",
    imgSrc: "/workbench/pytorch.svg",
    link: "https://pytorch.org/",
    category: "ML & Research",
    usedIn: [
      { slug: "explore", name: "ExPLoRe" },
      { slug: "medic", name: "MEDiC" },
      { slug: "maskdistill-pytorch", name: "MaskDistill-PyTorch" },
      { slug: "cross-scale-mae", name: "Cross-Scale MAE" },
    ],
  },
  {
    title: "HuggingFace",
    description:
      "Pretrained backbones, datasets, and where I publish my own trained models and model cards.",
    imgSrc: "/workbench/huggingface.svg",
    link: "https://huggingface.co/drkostas",
    usedIn: [
      { slug: "medic", name: "MEDiC checkpoints" },
      { slug: "maskdistill-pytorch", name: "MaskDistill weights" },
    ],
    category: "ML & Research",
  },
  {
    title: "CUDA",
    description:
      "GPU compute for training at scale. I live in nvidia-smi during research sprints and long training runs.",
    imgSrc: "/workbench/nvidia.svg",
    link: "https://developer.nvidia.com/cuda-zone",
    category: "ML & Research",
  },
  {
    title: "Jupyter",
    description:
      "Where every experiment starts. Quick prototyping, plotting, and sanity-checking model outputs before they graduate into scripts.",
    imgSrc: "/workbench/jupyter.svg",
    link: "https://jupyter.org/",
    category: "ML & Research",
  },
  {
    title: "Weights & Biases",
    description:
      "Experiment tracking, hyperparameter sweeps, and model checkpoints for every training run. The loss curves that keep me honest.",
    imgSrc: "/workbench/weightsandbiases.svg",
    link: "https://wandb.ai/",
    category: "ML & Research",
  },
  {
    title: "NumPy",
    description:
      "The backbone of every ML workflow. Data preprocessing, tensor math, and quick sanity checks before things become a Tensor.",
    imgSrc: "/workbench/numpy.svg",
    link: "https://numpy.org/",
    category: "ML & Research",
  },
  {
    title: "Pandas",
    description:
      "Daily driver for data exploration, cleaning, and feature engineering across research and production projects.",
    imgSrc: "/workbench/pandas.svg",
    link: "https://pandas.pydata.org/",
    category: "ML & Research",
  },
  {
    title: "scikit-learn",
    description:
      "Classical ML baselines and quick prototyping before I reach for deep learning. Still the cleanest API in ML.",
    imgSrc: "/workbench/scikitlearn.svg",
    link: "https://scikit-learn.org/",
    category: "ML & Research",
  },

  // ------------------------------------------------------------------
  // Backend
  // ------------------------------------------------------------------
  {
    title: "Python",
    description:
      "My primary language for research and backend work. Also how I've shipped 7 PyPI packages over the years.",
    imgSrc: "/workbench/python.svg",
    link: "https://www.python.org/",
    category: "Backend",
  },
  {
    title: "FastAPI",
    description:
      "Go-to for Python backends. Typed, fast, async by default.",
    imgSrc: "/workbench/fastapi.svg",
    link: "https://fastapi.tiangolo.com/",
    category: "Backend",
    usedIn: [
      { slug: "fleetsmart", name: "FleetSmart.ai" },
      { slug: "hevy2garmin", name: "Hevy → Garmin" },
    ],
  },
  {
    title: "PostgreSQL",
    description:
      "The default database for every web product I build. Reliable, extensible, and I trust it with production data.",
    imgSrc: "/workbench/postgresql.svg",
    link: "https://www.postgresql.org/",
    category: "Backend",
  },
  {
    title: "Supabase",
    description:
      "Postgres + auth + storage + realtime in one package. The data layer behind gkos.dev (comments, reactions, wall, CV downloads) and ShiftMD.",
    imgSrc: "/workbench/supabase.svg",
    link: "https://supabase.com/",
    category: "Backend",
    usedIn: [
      { slug: "shiftmd", name: "ShiftMD" },
    ],
  },
  {
    title: "Redis",
    description:
      "In-memory cache, queue, and rate limiter for when Postgres needs a little help. Used everywhere a millisecond matters.",
    imgSrc: "/workbench/redis.svg",
    link: "https://redis.io/",
    category: "Backend",
  },
  {
    title: "Pydantic",
    description:
      "Runtime data validation and type-safe models in Python. FastAPI's best friend and the thing that keeps my APIs honest.",
    imgSrc: "/workbench/pydantic.svg",
    link: "https://docs.pydantic.dev/",
    category: "Backend",
  },
  {
    title: "Poetry",
    description:
      "Python dependency and packaging management. Every PyPI package I publish goes through Poetry.",
    imgSrc: "/workbench/poetry.svg",
    link: "https://python-poetry.org/",
    category: "Backend",
  },

  // ------------------------------------------------------------------
  // Frontend
  // ------------------------------------------------------------------
  {
    title: "TypeScript",
    description:
      "Every line of frontend code I write is typed. Catches bugs at compile time so I don't ship them to production.",
    imgSrc: "/workbench/typescript.svg",
    link: "https://www.typescriptlang.org/",
    category: "Frontend",
    usedIn: [
      { slug: "gkos-dev", name: "gkos.dev" },
      { slug: "soma", name: "Soma" },
      { slug: "fleetsmart", name: "FleetSmart.ai" },
    ],
  },
  {
    title: "Next.js",
    description:
      "Full-stack React framework. App Router, server components, the whole thing.",
    imgSrc: "/workbench/nextdotjs.svg",
    link: "https://nextjs.org/",
    category: "Frontend",
    usedIn: [
      { slug: "fleetsmart", name: "FleetSmart.ai" },
      { slug: "shiftmd", name: "ShiftMD" },
      { slug: "xpensai", name: "XpensAI" },
      { slug: "soma", name: "Soma" },
    ],
  },
  {
    title: "React",
    description:
      "UI component library I reach for whenever I need interactive client-side work.",
    imgSrc: "/workbench/react.svg",
    link: "https://react.dev/",
    category: "Frontend",
  },
  {
    title: "Tailwind CSS",
    description:
      "Utility-first styling for every frontend I build. I haven't written a stylesheet from scratch in years.",
    imgSrc: "/workbench/tailwindcss.svg",
    link: "https://tailwindcss.com/",
    category: "Frontend",
  },
  {
    title: "Astro",
    description:
      "The framework powering this very site. Static by default, React islands where I need them.",
    imgSrc: "/workbench/astro.svg",
    link: "https://astro.build/",
    category: "Frontend",
    usedIn: [
      { slug: "gkos-dev", name: "gkos.dev (this site)" },
    ],
  },
  {
    title: "Framer Motion",
    description:
      "Production-grade animations for React. Behind every hover, scroll reveal, and sparkle trail you see on this portfolio.",
    imgSrc: "/workbench/framer.svg",
    link: "https://www.framer.com/motion/",
    category: "Frontend",
  },
  {
    title: "shadcn/ui",
    description:
      "Copy-paste, own-the-code React components. The UI primitives I reach for first when I start a new product.",
    imgSrc: "/workbench/shadcnui.svg",
    link: "https://ui.shadcn.com/",
    category: "Frontend",
  },

  // ------------------------------------------------------------------
  // Cloud & Infra
  // ------------------------------------------------------------------
  {
    title: "AWS",
    description:
      "S3, Lambda, ECS, and RDS for production workloads. My daily infrastructure for the day job and side projects.",
    imgSrc: "/workbench/aws.svg",
    link: "https://aws.amazon.com/",
    category: "Cloud & Infra",
  },
  {
    title: "GCP",
    description:
      "Compute and storage for FleetSmart.ai's backend. Cloud Run, Cloud Storage, and Cloud SQL for the heavy lifting.",
    imgSrc: "/workbench/googlecloud.svg",
    link: "https://cloud.google.com/",
    category: "Cloud & Infra",
  },
  {
    title: "Docker",
    description:
      "Containerization for reproducible ML experiments, service deployments, and everything in between.",
    imgSrc: "/workbench/docker.svg",
    link: "https://www.docker.com/",
    category: "Cloud & Infra",
  },
  {
    title: "Kubernetes",
    description:
      "Orchestration when a single container isn't enough. Used for scaling inference services and batch training jobs.",
    imgSrc: "/workbench/kubernetes.svg",
    link: "https://kubernetes.io/",
    category: "Cloud & Infra",
  },
  {
    title: "Cloudflare",
    description:
      "CDN, DNS, Workers, and R2 storage. The edge layer sitting in front of most of my production workloads.",
    imgSrc: "/workbench/cloudflare.svg",
    link: "https://www.cloudflare.com/",
    category: "Cloud & Infra",
  },
  {
    title: "Vercel",
    description:
      "Where my Next.js apps and this portfolio get deployed. Preview URLs, edge functions, and zero-config deploys.",
    imgSrc: "/workbench/vercel.svg",
    link: "https://vercel.com/",
    category: "Cloud & Infra",
    usedIn: [
      { slug: "gkos-dev", name: "gkos.dev" },
      { slug: "hevy2garmin", name: "Hevy → Garmin" },
      { slug: "soma", name: "Soma" },
      { slug: "python-search-engine", name: "Python Search Engine" },
    ],
  },
  {
    title: "GitHub Actions",
    description:
      "CI/CD for all my repos. Tests, linting, builds, and deployments on every push.",
    imgSrc: "/workbench/githubactions.svg",
    link: "https://github.com/features/actions",
    category: "Cloud & Infra",
  },
  {
    title: "CircleCI",
    description:
      "CI/CD for my 7 PyPI packages. Runs the test matrix and publishes releases on version tags.",
    imgSrc: "/workbench/circleci.svg",
    link: "https://circleci.com/",
    category: "Cloud & Infra",
  },

  // ------------------------------------------------------------------
  // Tools
  // ------------------------------------------------------------------
  {
    title: "VS Code",
    description:
      "Primary editor for everything from research notebooks to production code. Extensions, debugging, git integration — the whole kit.",
    imgSrc: "/vscode_logo.png",
    link: "https://code.visualstudio.com/",
    category: "Tools",
  },
  {
    title: "Cursor",
    description:
      "VS Code with an AI pair programmer built in. I reach for it when I want Claude writing alongside me.",
    imgSrc: "/workbench/cursor.svg",
    link: "https://www.cursor.com/",
    category: "Tools",
  },
  {
    title: "Git",
    description:
      "Version control for all 59 of my GitHub repos. Obviously.",
    imgSrc: "/workbench/git.svg",
    link: "https://git-scm.com/",
    category: "Tools",
  },
  {
    title: "Obsidian",
    description:
      "Where I take notes on papers I read, meetings, and half-baked ideas that might become something.",
    imgSrc: "/obsidian_logo.png",
    link: "https://obsidian.md/",
    category: "Tools",
  },
  {
    title: "Linear",
    description:
      "Issue tracking and project planning for everything I ship. Keyboard-first, fast, and the opposite of Jira.",
    imgSrc: "/workbench/linear.svg",
    link: "https://linear.app/",
    category: "Tools",
  },
  {
    title: "Figma",
    description:
      "Design, wireframes, and the occasional quick mockup when I'm brainstorming a new feature or a layout.",
    imgSrc: "/workbench/figma.svg",
    link: "https://www.figma.com/",
    category: "Tools",
  },
];

export const WORKBENCH_CATEGORIES: WorkbenchCategory[] = [
  "ML & Research",
  "Backend",
  "Frontend",
  "Cloud & Infra",
  "Tools",
];
