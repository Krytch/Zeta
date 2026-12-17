import { normalizeVietnamese } from "@platform/core";
import { CURRICULUM } from "@platform/curriculum";
import { STL_TOPICS } from "@platform/stl-docs";
import type { EntityId } from "@platform/shared-types";
import {
  ALG0_ALGORITHMS,
  ALG0_CATEGORIES,
  KNOWLEDGE_SOURCES,
  VISUALGO_MODULES,
  getKnowledgeSource,
  type ExternalAlgorithm,
  type KnowledgeSource,
  type KnowledgeSourceId,
} from "./catalog";
import rawRoadmap from "../data/vnoi-roadmap.json?raw";
import rawVnoiEncyclopedia from "../data/vnoi-encyclopedia-index.json?raw";
import rawCses from "../data/cses-problems.json?raw";
import rawOj from "../data/oj-problems.json?raw";

export {
  ALG0_ALGORITHMS,
  ALG0_CATEGORIES,
  KNOWLEDGE_SOURCES,
  VISUALGO_MODULES,
  getKnowledgeSource,
};
export type { ExternalAlgorithm, KnowledgeSource, KnowledgeSourceId };
export type { ExternalAlgorithm as ExternalVisualizer };

/* ------------------------------------------------------------------ */
/* Raw snapshot shapes (metadata only, never full statements/articles) */
/* ------------------------------------------------------------------ */

interface RawRoadmapTopic {
  id: string;
  titleVi: string;
  summaryVi: string;
  difficulty: number;
  articleUrl: string;
  externalUrl: string;
}

interface RawVnoiEncyclopediaIndex {
  sourceUrl: string;
  items: Array<{
    id: string;
    number: number;
    titleVi: string;
    categoryVi: string;
    url: string;
  }>;
}

const vnoiEncyclopediaIndex = JSON.parse(rawVnoiEncyclopedia) as RawVnoiEncyclopediaIndex;

interface RawRoadmapSection {
  id: string;
  titleVi: string;
  sortOrder: number;
  topics: RawRoadmapTopic[];
}

interface RawRoadmap {
  sourceUrl: string;
  fetchedAt: string;
  attributionVi: string;
  sections: RawRoadmapSection[];
}

interface RawCsesProblem {
  externalId: string;
  title: string;
  category: string;
  url: string;
  solvedCount: number;
  solvedRate: number;
}

interface RawCses {
  sourceUrl: string;
  fetchedAt: string;
  items: RawCsesProblem[];
}

interface RawOjProblem {
  externalId: string;
  title: string;
  category: string;
  points: number | null;
  solvedRate: number | null;
  solvedCount: number | null;
  sourceDifficulty: number | null;
  url: string;
}

interface RawOj {
  fetchedAt: string;
  order: string;
  sources: Record<string, { url: string; items: RawOjProblem[] }>;
}

const roadmapRaw = JSON.parse(rawRoadmap) as RawRoadmap;
const csesRaw = JSON.parse(rawCses) as RawCses;
const ojRaw = JSON.parse(rawOj) as RawOj;

/* ------------------------------------------------------------------ */
/* Roadmap                                                             */
/* ------------------------------------------------------------------ */

export interface RoadmapTopic {
  id: string;
  titleVi: string;
  summaryVi: string;
  /** Original VNOI difficulty, 1..5. Kept as-is; never rescaled silently. */
  sourceDifficulty: number;
  articleUrl: string;
  externalUrl: string;
  lessonIds: readonly EntityId[];
}

export interface RoadmapSection {
  id: string;
  titleVi: string;
  sortOrder: number;
  topics: readonly RoadmapTopic[];
}

function suggestLessons(topic: { titleVi: string; summaryVi: string }): EntityId[] {
  const q = normalizeVietnamese(`${topic.titleVi} ${topic.summaryVi}`);
  const out: EntityId[] = [];
  const rules: Array<[string[], EntityId]> = [
    [["do phuc tap", "big o", "big-o", "complexity", "thoi gian", "khong gian"], "complexity"],
    [["de quy", "backtrack", "quay lui"], "recursion"],
    [["chia de tri", "divide and conquer"], "divide-conquer"],
    [["sang", "nguyen to", "eratosthenes"], "sieve-primes"],
    [["dijkstra"], "dijkstra"],
    [["bfs"], "bfs"],
    [["dfs"], "dfs"],
    [["do thi", "graph"], "graph-traversal"],
    [["sap xep", "sort"], "sorting"],
    [["tim kiem nhi phan", "binary search"], "binary-search"],
    [["hai con tro", "two pointer"], "two-pointers"],
    [["stack", "ngan xep"], "stack"],
    [["queue", "hang doi", "deque"], "queue-deque"],
    [["tham lam", "greedy"], "greedy"],
    [["prefix", "tong tien to", "mang cong don"], "prefix-sums"],
    [["dp", "quy hoach dong"], "dp-basic"],
    [["cay", "tree"], "tree-basics"],
  ];
  for (const [keys, lessonId] of rules) {
    if (keys.some((k) => q.includes(k))) out.push(lessonId);
  }
  const lessons = CURRICULUM.lessons;
  for (const l of lessons) {
    if (out.length >= 2) break;
    const hay = normalizeVietnamese(`${l.titleVi} ${l.titleEn} ${l.summaryVi}`);
    if (q && (hay.includes(q) || q.includes(normalizeVietnamese(l.titleVi)))) out.push(l.id);
  }
  return [...new Set(out)].filter((id) => lessons.some((l) => l.id === id)).slice(0, 2);
}

export interface PythonRoadmapItem {
  id: string;
  titleVi: string;
  summaryVi: string;
  lessonId?: string;
  docUrl: string;
}

export interface CppReferenceTopic {
  id: string;
  titleVi: string;
  summaryVi: string;
  docUrl: string;
  lessonIds?: readonly string[];
  level: "C++17" | "C++20" | "STL";
}

export const CPP_REFERENCE_TOPICS: readonly CppReferenceTopic[] = [
  {
    id: "cpp17-structured-bindings",
    titleVi: "Structured bindings (C++17)",
    summaryVi:
      "G\u00e1n nhi\u1ec1u bi\u1ebfn t\u1eeb pair/tuple/struct b\u1eb1ng auto [a,b] = ... gi\u00fap code g\u1ecdn khi duy\u1ec7t map/pair.",
    docUrl: "https://en.cppreference.com/w/cpp/language/structured_binding",
    level: "C++17",
  },
  {
    id: "cpp17-if-init",
    titleVi: "if/switch c\u00f3 b\u1ed9 kh\u1edfi t\u1ea1o (C++17)",
    summaryVi:
      "Vi\u1ebft if (auto it = m.find(x); it != m.end()) \u0111\u1ec3 gi\u1edbi h\u1ea1n ph\u1ea1m vi bi\u1ebfn.",
    docUrl: "https://en.cppreference.com/w/cpp/language/if",
    lessonIds: ["binary-search"],
    level: "C++17",
  },
  {
    id: "cpp17-optional",
    titleVi: "std::optional (C++17)",
    summaryVi:
      "Bi\u1ec3u di\u1ec5n gi\u00e1 tr\u1ecb c\u00f3 th\u1ec3 v\u1eafng m\u1eb7t m\u00e0 kh\u00f4ng d\u00f9ng sentinel d\u1ec5 nh\u1ea7m.",
    docUrl: "https://en.cppreference.com/w/cpp/utility/optional",
    level: "C++17",
  },
  {
    id: "cpp17-variant",
    titleVi: "std::variant (C++17)",
    summaryVi:
      "Ki\u1ec3u h\u1ee3p (union an to\u00e0n ki\u1ec3u) cho d\u1eef li\u1ec7u c\u00f3 nhi\u1ec1u d\u1ea1ng.",
    docUrl: "https://en.cppreference.com/w/cpp/utility/variant",
    level: "C++17",
  },
  {
    id: "cpp17-string-view",
    titleVi: "std::string_view (C++17)",
    summaryVi:
      "Tham chi\u1ebfu ch\u1ec9 \u0111\u1ecdc t\u1edbi chu\u1ed7i, tr\u00e1nh copy khi x\u1eed l\u00fd tham s\u1ed1.",
    docUrl: "https://en.cppreference.com/w/cpp/string/basic_string_view",
    lessonIds: ["string"],
    level: "C++17",
  },
  {
    id: "cpp17-filesystem",
    titleVi: "std::filesystem (C++17)",
    summaryVi:
      "API chu\u1ea9n l\u00e0m vi\u1ec7c v\u1edbi \u0111\u01b0\u1eddng d\u1eabn/t\u1ec7p/th\u01b0 m\u1ee5c.",
    docUrl: "https://en.cppreference.com/w/cpp/filesystem",
    level: "C++17",
  },
  {
    id: "cpp17-any",
    titleVi: "std::any (C++17)",
    summaryVi:
      "Ch\u1ee9a gi\u00e1 tr\u1ecb ki\u1ec3u b\u1ea5t k\u1ef3 (d\u00f9ng c\u1ea9n th\u1eadn, \u01b0u ti\u00ean ki\u1ec3u t\u01b0\u1eddng minh).",
    docUrl: "https://en.cppreference.com/w/cpp/utility/any",
    level: "C++17",
  },
  {
    id: "cpp17-clamp",
    titleVi: "std::clamp (C++17)",
    summaryVi: "Gi\u1edbi h\u1ea1n gi\u00e1 tr\u1ecb trong kho\u1ea3ng [lo, hi].",
    docUrl: "https://en.cppreference.com/w/cpp/algorithm/clamp",
    level: "C++17",
  },
  {
    id: "cpp17-gcd-lcm",
    titleVi: "std::gcd / std::lcm (C++17)",
    summaryVi:
      "H\u00e0m chu\u1ea9n t\u00ednh \u01b0\u1edbc chung l\u1edbn nh\u1ea5t v\u00e0 b\u1ed9i chung nh\u1ecf nh\u1ea5t.",
    docUrl: "https://en.cppreference.com/w/cpp/numeric/gcd",
    lessonIds: ["complexity"],
    level: "C++17",
  },
  {
    id: "cpp17-parallel-alg",
    titleVi: "Thu\u1eadt to\u00e1n song song (C++17)",
    summaryVi:
      "Nhi\u1ec1u thu\u1eadt to\u00e1n STL h\u1ed7 tr\u1ee3 execution policy (tu\u1ef3 tr\u00ecnh bi\u00ean d\u1ecbch/h\u1ec7 th\u1ed1ng).",
    docUrl: "https://en.cppreference.com/w/cpp/algorithm",
    level: "C++17",
  },
  {
    id: "cpp20-ranges",
    titleVi: "Ranges (C++20)",
    summaryVi:
      "T\u1ed5 h\u1ee3p thao t\u00e1c filter/transform theo pipeline; tham chi\u1ebfu \u0111\u1ec3 bi\u1ebft t\u00ednh n\u0103ng.",
    docUrl: "https://en.cppreference.com/w/cpp/ranges",
    level: "C++20",
  },
  {
    id: "cpp20-concepts",
    titleVi: "Concepts (C++20)",
    summaryVi:
      "R\u00e0ng bu\u1ed9c template b\u1eb1ng \u0111i\u1ec1u ki\u1ec7n r\u00f5 r\u00e0ng, l\u1ed7i bi\u00ean d\u1ecbch d\u1ec5 hi\u1ec3u h\u01a1n.",
    docUrl: "https://en.cppreference.com/w/cpp/language/constraints",
    level: "C++20",
  },
  {
    id: "cpp20-span",
    titleVi: "std::span (C++20)",
    summaryVi:
      "View nh\u1eb9 l\u00ean m\u1ea3ng li\u00ean ti\u1ebfp, kh\u00f4ng s\u1edf h\u1eefu d\u1eef li\u1ec7u.",
    docUrl: "https://en.cppreference.com/w/cpp/container/span",
    level: "C++20",
  },
  {
    id: "cpp20-format",
    titleVi: "std::format (C++20)",
    summaryVi:
      "\u0110\u1ecbnh d\u1ea1ng chu\u1ed7i ki\u1ec3u an to\u00e0n; h\u1ed7 tr\u1ee3 tu\u1ef3 tr\u00ecnh bi\u00ean d\u1ecbch.",
    docUrl: "https://en.cppreference.com/w/cpp/utility/format/format",
    level: "C++20",
  },
  {
    id: "cpp-stl-vector",
    titleVi: "std::vector",
    summaryVi:
      "M\u1ea3ng \u0111\u1ed9ng li\u00ean ti\u1ebfp, n\u1ec1n t\u1ea3ng cho h\u1ea7u h\u1ebft b\u00e0i CP.",
    docUrl: "https://en.cppreference.com/w/cpp/container/vector",
    lessonIds: ["sorting"],
    level: "STL",
  },
  {
    id: "cpp-stl-map-set",
    titleVi: "std::map / std::set",
    summaryVi:
      "C\u00e2y c\u00e2n b\u1eb1ng c\u00f3 th\u1ee9 t\u1ef1; t\u00ecm/ch\u00e8n/xo\u00e1 O(log n).",
    docUrl: "https://en.cppreference.com/w/cpp/container",
    level: "STL",
  },
  {
    id: "cpp-stl-unordered",
    titleVi: "unordered_map / unordered_set",
    summaryVi: "B\u1ea3ng b\u0103m trung b\u00ecnh O(1); ch\u00fa \u00fd hash v\u00e0 anti-hash.",
    docUrl: "https://en.cppreference.com/w/cpp/container/unordered_map",
    level: "STL",
  },
  {
    id: "cpp-stl-priority-queue",
    titleVi: "std::priority_queue",
    summaryVi: "Heap d\u00f9ng cho Dijkstra/greedy/top-k.",
    docUrl: "https://en.cppreference.com/w/cpp/container/priority_queue",
    lessonIds: ["dijkstra"],
    level: "STL",
  },
  {
    id: "cpp-stl-algorithms",
    titleVi: "<algorithm>",
    summaryVi: "sort, lower_bound, next_permutation, accumulate...",
    docUrl: "https://en.cppreference.com/w/cpp/algorithm",
    lessonIds: ["sorting", "binary-search"],
    level: "STL",
  },
  {
    id: "cpp-stl-numeric",
    titleVi: "<numeric>",
    summaryVi: "accumulate, iota, gcd/lcm, partial_sum...",
    docUrl: "https://en.cppreference.com/w/cpp/numeric",
    lessonIds: ["prefix-sum"],
    level: "STL",
  },
];
export const PYTHON_ROADMAP: readonly PythonRoadmapItem[] = [
  {
    id: "py-roadmap-intro",
    titleVi: "B\u1eaft \u0111\u1ea7u v\u1edbi Python 3",
    summaryVi:
      "C\u00fa ph\u00e1p c\u01a1 b\u1ea3n, ch\u1ea1y ch\u01b0\u01a1ng tr\u00ecnh \u0111\u1ea7u ti\u00ean, quy t\u1eafc th\u1ee5t l\u1ec1.",
    lessonId: "py-intro",
    docUrl: "https://docs.python.org/3/tutorial/introduction.html",
  },
  {
    id: "py-roadmap-io",
    titleVi: "Bi\u1ebfn v\u00e0 nh\u1eadp/xu\u1ea5t",
    summaryVi: "Ki\u1ec3u d\u1eef li\u1ec7u, input(), print(), \u00e9p ki\u1ec3u.",
    lessonId: "py-io",
    docUrl: "https://docs.python.org/3/tutorial/inputoutput.html",
  },
  {
    id: "py-roadmap-control",
    titleVi: "\u0110i\u1ec1u ki\u1ec7n v\u00e0 v\u00f2ng l\u1eb7p",
    summaryVi: "if/elif/else, for, while, range().",
    lessonId: "py-control",
    docUrl: "https://docs.python.org/3/tutorial/controlflow.html",
  },
  {
    id: "py-roadmap-functions",
    titleVi: "H\u00e0m",
    summaryVi: "\u0110\u1ecbnh ngh\u0129a h\u00e0m, tham s\u1ed1, return, ph\u1ea1m vi bi\u1ebfn.",
    lessonId: "py-functions",
    docUrl: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions",
  },
  {
    id: "py-roadmap-lists",
    titleVi: "List v\u00e0 duy\u1ec7t d\u1eef li\u1ec7u",
    summaryVi: "List, c\u1eaft l\u00e1t, duy\u1ec7t, sort/sum/min/max.",
    lessonId: "py-lists",
    docUrl: "https://docs.python.org/3/tutorial/introduction.html#lists",
  },
  {
    id: "py-roadmap-strings",
    titleVi: "Chu\u1ed7i (str)",
    summaryVi:
      "Chu\u1ed7i b\u1ea5t bi\u1ebfn; c\u1eaft l\u00e1t, f-string, ph\u01b0\u01a1ng th\u1ee9c th\u01b0\u1eddng d\u00f9ng.",
    lessonId: "py-strings",
    docUrl: "https://docs.python.org/3/library/stdtypes.html#text-sequence-type-str",
  },
  {
    id: "py-roadmap-dicts",
    titleVi: "Dict v\u00e0 Set",
    summaryVi: "B\u1ea3ng b\u0103m, tra c\u1ee9u nhanh, \u0111\u1ebfm t\u1ea7n su\u1ea5t.",
    lessonId: "py-dicts",
    docUrl: "https://docs.python.org/3/tutorial/datastructures.html#dictionaries",
  },
  {
    id: "py-roadmap-tuples",
    titleVi: "Tuple v\u00e0 unpacking",
    summaryVi:
      "Tuple b\u1ea5t bi\u1ebfn, g\u00e1n nhi\u1ec1u bi\u1ebfn, tr\u1ea3 nhi\u1ec1u gi\u00e1 tr\u1ecb.",
    docUrl: "https://docs.python.org/3/tutorial/datastructures.html#tuples-and-sequences",
  },
  {
    id: "py-roadmap-comprehensions",
    titleVi: "Comprehension",
    summaryVi: "List/dict/set comprehension gi\u00fap vi\u1ebft g\u1ecdn v\u00e0 r\u00f5.",
    lessonId: "py-comprehensions",
    docUrl: "https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions",
  },
  {
    id: "py-roadmap-files",
    titleVi: "File v\u00e0 with",
    summaryVi: "\u0110\u1ecdc/ghi file an to\u00e0n v\u1edbi context manager.",
    lessonId: "py-files-exceptions",
    docUrl: "https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files",
  },
  {
    id: "py-roadmap-exceptions",
    titleVi: "L\u1ed7i v\u00e0 ngo\u1ea1i l\u1ec7",
    summaryVi: "try/except/else/finally, raise, \u0111\u1ecdc traceback.",
    lessonId: "py-files-exceptions",
    docUrl: "https://docs.python.org/3/tutorial/errors.html",
  },
  {
    id: "py-roadmap-modules",
    titleVi: "Module v\u00e0 import",
    summaryVi: "T\u1ed5 ch\u1ee9c m\u00e3, import, package, __name__.",
    lessonId: "py-modules-venv",
    docUrl: "https://docs.python.org/3/tutorial/modules.html",
  },
  {
    id: "py-roadmap-venv",
    titleVi: "M\u00f4i tr\u01b0\u1eddng \u1ea3o (venv)",
    summaryVi: "T\u1ea1o venv, c\u00e0i g\u00f3i ri\u00eang cho t\u1eebng d\u1ef1 \u00e1n.",
    lessonId: "py-modules-venv",
    docUrl: "https://docs.python.org/3/library/venv.html",
  },
  {
    id: "py-roadmap-typing",
    titleVi: "Type hints (c\u01a1 b\u1ea3n)",
    summaryVi:
      "G\u1ee3i \u00fd ki\u1ec3u v\u1edbi typing \u0111\u1ec3 m\u00e3 d\u1ec5 \u0111\u1ecdc v\u00e0 d\u1ec5 ki\u1ec3m tra.",
    lessonId: "py-oop-dataclass",
    docUrl: "https://docs.python.org/3/library/typing.html",
  },
  {
    id: "py-roadmap-async",
    titleVi: "Asyncio (nh\u1eadp m\u00f4n)",
    summaryVi: "async/await, event loop, t\u00e1c v\u1ee5 I/O b\u1ea5t \u0111\u1ed3ng b\u1ed9.",
    docUrl: "https://docs.python.org/3/library/asyncio.html",
  },
  {
    id: "py-roadmap-stdlib-cp",
    titleVi: "Th\u01b0 vi\u1ec7n chu\u1ea9n cho CP",
    summaryVi: "collections, heapq, bisect, itertools, functools.",
    lessonId: "py-cp-stdlib",
    docUrl: "https://docs.python.org/3/library/",
  },
  {
    id: "py-roadmap-pathlib",
    titleVi: "pathlib v\u00e0 h\u1ec7 th\u1ed1ng file",
    summaryVi:
      "L\u00e0m vi\u1ec7c v\u1edbi \u0111\u01b0\u1eddng d\u1eabn b\u1eb1ng \u0111\u1ed1i t\u01b0\u1ee3ng Path.",
    docUrl: "https://docs.python.org/3/library/pathlib.html",
  },
  {
    id: "py-roadmap-dataclasses",
    titleVi: "Dataclasses",
    summaryVi: "Khai b\u00e1o l\u1edbp d\u1eef li\u1ec7u g\u1ecdn, t\u1ef1 sinh __init__/__repr__.",
    lessonId: "py-oop-dataclass",
    docUrl: "https://docs.python.org/3/library/dataclasses.html",
  },
  {
    id: "py-roadmap-itertools",
    titleVi: "itertools / functools",
    summaryVi: "C\u00f4ng c\u1ee5 l\u1eb7p v\u00e0 h\u00e0m b\u1eadc cao cho gi\u1ea3i thu\u1eadt.",
    lessonId: "py-cp-stdlib",
    docUrl: "https://docs.python.org/3/library/itertools.html",
  },
  {
    id: "py-roadmap-whatsnew315",
    titleVi: "C\u00f3 g\u00ec m\u1edbi trong Python 3.15",
    summaryVi:
      "\u0110i\u1ec3m m\u1edbi ch\u00ednh th\u1ee9c (docs.python.org): lazy import (PEP 810), frozendict/sentinel builtins, UTF-8 m\u1eb7c \u0111\u1ecbnh (PEP 686), unpacking trong comprehension (PEP 798), profiler m\u1edbi (PEP 799), stable ABI cho free-threaded (PEP 803).",
    docUrl: "https://docs.python.org/3/whatsnew/3.15.html",
  },
  {
    id: "py-roadmap-whatsnew314",
    titleVi: "C\u00f3 g\u00ec m\u1edbi trong Python 3.14",
    summaryVi:
      "\u0110i\u1ec3m m\u1edbi ch\u00ednh th\u1ee9c (docs.python.org): template string literals (t-strings), deferred annotations, multiple interpreters trong stdlib, c\u1ea3i thi\u1ec7n l\u1ed7i/typing/stdlib.",
    docUrl: "https://docs.python.org/3/whatsnew/3.14.html",
  },
  {
    id: "py-roadmap-whatsnew313",
    titleVi: "C\u00f3 g\u00ec m\u1edbi trong Python 3.13",
    summaryVi:
      "\u0110i\u1ec3m m\u1edbi ch\u00ednh th\u1ee9c (docs.python.org): REPL t\u01b0\u01a1ng t\u00e1c c\u1ea3i ti\u1ebfn, free-threaded mode th\u1eed nghi\u1ec7m, JIT th\u1eed nghi\u1ec7m, c\u1eadp nh\u1eadt ng\u00f4n ng\u1eef/stdlib.",
    docUrl: "https://docs.python.org/3/whatsnew/3.13.html",
  },
];
export const VNOI_ROADMAP: readonly RoadmapSection[] = roadmapRaw.sections
  .slice()
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((section) => ({
    id: section.id,
    titleVi: section.titleVi,
    sortOrder: section.sortOrder,
    topics: section.topics
      .slice()
      .sort((a, b) => a.difficulty - b.difficulty)
      .map((topic) => ({
        id: topic.id,
        titleVi: topic.titleVi,
        summaryVi: topic.summaryVi,
        sourceDifficulty: topic.difficulty,
        articleUrl: topic.articleUrl,
        externalUrl: topic.externalUrl,
        lessonIds: suggestLessons(topic),
      })),
  }));

export const ROADMAP_TOPIC_COUNT = VNOI_ROADMAP.reduce(
  (total, section) => total + section.topics.length,
  0,
);

const TOPIC_BY_ID = new Map<string, RoadmapTopic>(
  VNOI_ROADMAP.flatMap((section) => section.topics.map((topic) => [topic.id, topic] as const)),
);

export function getRoadmapTopic(id: string): RoadmapTopic | undefined {
  return TOPIC_BY_ID.get(id);
}

/* ------------------------------------------------------------------ */
/* External problems                                                   */
/* ------------------------------------------------------------------ */

export type ProblemSourceId = "cses" | "vnoi-oj" | "chuyentin-oj";
export type DifficultyBasis = "ac-rate" | "source-difficulty" | "unrated";

/** Normalized 0..7 scale from the master spec. This is a derived teaching hint, not a judge verdict. */
export type NormalizedLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ExternalProblem {
  id: string;
  source: ProblemSourceId;
  externalId: string;
  title: string;
  url: string;
  category: string;
  level: NormalizedLevel | null;
  levelBasis: DifficultyBasis;
  points: number | null;
  solvedRate: number | null;
  solvedCount: number | null;
  sourceDifficulty: number | null;
}

const LEVEL_LABELS: readonly string[] = [
  "Khởi đầu",
  "Dễ",
  "Cơ bản",
  "Trung cấp",
  "Trung cấp cao",
  "Nâng cao",
  "Chuyên sâu",
  "Olympiad",
];

export function levelLabel(level: NormalizedLevel | null): string {
  return level === null ? "Chưa xếp" : `${level} · ${LEVEL_LABELS[level] ?? ""}`.trim();
}

/** Map an AC rate to the normalized scale. Higher AC rate means the community finds it easier. */
function levelFromRate(rate: number | null): NormalizedLevel | null {
  if (rate === null || !Number.isFinite(rate)) return null;
  if (rate >= 70) return 0;
  if (rate >= 55) return 1;
  if (rate >= 40) return 2;
  if (rate >= 28) return 3;
  if (rate >= 18) return 4;
  if (rate >= 10) return 5;
  if (rate >= 4) return 6;
  return 7;
}

const SOURCE_DIFFICULTY_TO_LEVEL: Readonly<Record<number, NormalizedLevel>> = {
  1: 1,
  2: 3,
  3: 4,
  4: 6,
  5: 7,
};

function deriveLevel(
  rate: number | null,
  sourceDifficulty: number | null,
): { level: NormalizedLevel | null; basis: DifficultyBasis } {
  const fromRate = levelFromRate(rate);
  if (fromRate !== null) return { level: fromRate, basis: "ac-rate" };
  if (sourceDifficulty !== null && SOURCE_DIFFICULTY_TO_LEVEL[sourceDifficulty]) {
    return { level: SOURCE_DIFFICULTY_TO_LEVEL[sourceDifficulty], basis: "source-difficulty" };
  }
  return { level: null, basis: "unrated" };
}

const CSES_PROBLEMS: readonly ExternalProblem[] = csesRaw.items.map((item) => {
  const { level, basis } = deriveLevel(item.solvedRate, null);
  return {
    id: `cses:${item.externalId}`,
    source: "cses",
    externalId: item.externalId,
    title: item.title,
    url: item.url,
    category: item.category,
    level,
    levelBasis: basis,
    points: null,
    solvedRate: item.solvedRate,
    solvedCount: item.solvedCount,
    sourceDifficulty: null,
  };
});

function ojProblems(source: ProblemSourceId, items: readonly RawOjProblem[]): ExternalProblem[] {
  return items.map((item) => {
    const { level, basis } = deriveLevel(item.solvedRate, item.sourceDifficulty);
    return {
      id: `${source}:${item.externalId}`,
      source,
      externalId: item.externalId,
      title: item.title,
      url: item.url,
      category: item.category,
      level,
      levelBasis: basis,
      points: item.points,
      solvedRate: item.solvedRate,
      solvedCount: item.solvedCount,
      sourceDifficulty: item.sourceDifficulty,
    };
  });
}

export const OJ_PROBLEMS: readonly ExternalProblem[] = [
  ...ojProblems("vnoi-oj", ojRaw.sources["vnoi-oj"]?.items ?? []),
  ...ojProblems("chuyentin-oj", ojRaw.sources["chuyentin-oj"]?.items ?? []),
];

export const EXTERNAL_PROBLEMS: readonly ExternalProblem[] = [...CSES_PROBLEMS, ...OJ_PROBLEMS];

export const PROBLEM_SOURCE_LABELS: Readonly<Record<ProblemSourceId, string>> = {
  cses: "CSES",
  "vnoi-oj": "VNOI OJ",
  "chuyentin-oj": "Chuyên Tin OJ",
};

export interface ProblemCategory {
  source: ProblemSourceId;
  category: string;
  count: number;
}

export const PROBLEM_CATEGORIES: readonly ProblemCategory[] = (() => {
  const counter = new Map<string, ProblemCategory>();
  for (const problem of EXTERNAL_PROBLEMS) {
    const key = `${problem.source}\u0000${problem.category}`;
    const current = counter.get(key);
    if (current) {
      current.count += 1;
    } else {
      counter.set(key, { source: problem.source, category: problem.category, count: 1 });
    }
  }
  return [...counter.values()].sort((a, b) => b.count - a.count);
})();

export interface ProblemQuery {
  query?: string;
  sources?: readonly ProblemSourceId[];
  categories?: readonly string[];
  minLevel?: number;
  maxLevel?: number;
  limit?: number;
  offset?: number;
}

function problemSearchText(problem: ExternalProblem): string {
  return normalizeVietnamese(`${problem.title} ${problem.externalId} ${problem.category}`);
}

const PROBLEM_SEARCH_TEXT = new Map<string, string>(
  EXTERNAL_PROBLEMS.map((problem) => [problem.id, problemSearchText(problem)]),
);

export function searchExternalProblems(query: ProblemQuery = {}): readonly ExternalProblem[] {
  const terms = normalizeVietnamese(query.query ?? "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const sources = query.sources && query.sources.length > 0 ? new Set(query.sources) : null;
  const categories =
    query.categories && query.categories.length > 0 ? new Set(query.categories) : null;
  const minLevel = query.minLevel ?? 0;
  const maxLevel = query.maxLevel ?? 7;
  const offset = Math.max(0, query.offset ?? 0);
  const limit = Math.min(500, Math.max(1, query.limit ?? 60));
  const matches: ExternalProblem[] = [];
  for (const problem of EXTERNAL_PROBLEMS) {
    if (sources && !sources.has(problem.source)) continue;
    if (categories && !categories.has(problem.category)) continue;
    if (problem.level !== null) {
      if (problem.level < minLevel || problem.level > maxLevel) continue;
    } else if (query.minLevel !== undefined || query.maxLevel !== undefined) {
      continue;
    }
    if (terms.length > 0) {
      const text = PROBLEM_SEARCH_TEXT.get(problem.id) ?? "";
      if (!terms.every((term) => text.includes(term))) continue;
    }
    matches.push(problem);
  }
  return matches.slice(offset, offset + limit);
}

export function countExternalProblems(query: ProblemQuery = {}): number {
  // Reuse the same predicate with an effectively unbounded window.
  return searchExternalProblems({ ...query, offset: 0, limit: 500 }).length >= 500
    ? 500
    : searchExternalProblems({ ...query, offset: 0, limit: 500 }).length;
}

/* ------------------------------------------------------------------ */
/* Unified knowledge entries                                           */
/* ------------------------------------------------------------------ */

export type KnowledgeKind =
  "lesson" | "stl" | "roadmap" | "encyclopedia" | "problem" | "algorithm" | "visualizer" | "room";

export interface KnowledgeEntry {
  id: string;
  kind: KnowledgeKind;
  title: string;
  summary: string;
  sourceId: KnowledgeSourceId;
  url?: string;
  lessonId?: string;
  level?: number;
  tags: readonly string[];
  searchText: string;
}

const KIND_PRIORITY: Readonly<Record<KnowledgeKind, number>> = {
  lesson: 0,
  roadmap: 1,
  encyclopedia: 2,
  algorithm: 3,
  visualizer: 4,
  stl: 5,
  problem: 6,
  room: 7,
};

type EntryInput = {
  id: string;
  kind: KnowledgeKind;
  title: string;
  summary: string;
  sourceId: KnowledgeSourceId;
  url?: string | undefined;
  lessonId?: string | undefined;
  level?: number | undefined;
  tags?: readonly string[];
};

function entry(value: EntryInput): KnowledgeEntry {
  const tags = value.tags ?? [];
  const result: KnowledgeEntry = {
    id: value.id,
    kind: value.kind,
    title: value.title,
    summary: value.summary,
    sourceId: value.sourceId,
    tags,
    searchText: normalizeVietnamese(
      `${value.title} ${value.summary} ${tags.join(" ")} ${value.kind}`,
    ),
  };
  if (value.url !== undefined) result.url = value.url;
  if (value.lessonId !== undefined) result.lessonId = value.lessonId;
  if (value.level !== undefined) result.level = value.level;
  return result;
}

const ENTRY_LIST: KnowledgeEntry[] = [];

for (const lesson of CURRICULUM.lessons) {
  ENTRY_LIST.push(
    entry({
      id: `lesson:${lesson.id}`,
      kind: "lesson",
      title: lesson.titleVi,
      summary: lesson.summaryVi,
      sourceId: "native",
      lessonId: lesson.id,
      level:
        lesson.level === "CORE"
          ? 1
          : lesson.level === "INTERMEDIATE"
            ? 3
            : lesson.level === "ADVANCED"
              ? 5
              : 7,
      tags: [lesson.titleEn, lesson.moduleId, lesson.kind],
    }),
  );
}

for (const topic of STL_TOPICS) {
  ENTRY_LIST.push(
    entry({
      id: `stl:${topic.id}`,
      kind: "stl",
      title: topic.titleVi,
      summary: topic.summaryVi,
      sourceId: "native",
      url: topic.references[0],
      tags: [topic.titleEn, topic.category, ...topic.lessonIds],
    }),
  );
}

for (const section of VNOI_ROADMAP) {
  for (const topic of section.topics) {
    ENTRY_LIST.push(
      entry({
        id: `roadmap:${topic.id}`,
        kind: "roadmap",
        title: topic.titleVi,
        summary: topic.summaryVi || `Chủ đề trong lộ trình: ${section.titleVi}`,
        sourceId: "vnoi-roadmap",
        url: topic.articleUrl || topic.externalUrl || "https://wiki.vnoi.info/",
        level: topic.sourceDifficulty,
        tags: [section.titleVi],
      }),
    );
  }
}

for (const item of vnoiEncyclopediaIndex.items) {
  ENTRY_LIST.push(
    entry({
      id: `vnoi-encyclopedia:${item.id}`,
      kind: "encyclopedia",
      title: item.titleVi,
      summary: `${item.categoryVi} · Mục ${item.number} trong danh mục VNOI Wiki. Mở nguồn để đọc nội dung gốc.`,
      sourceId: "vnoi-wiki",
      url: item.url || vnoiEncyclopediaIndex.sourceUrl,
      tags: ["vnoi", "bách khoa", item.categoryVi],
    }),
  );
}

for (const algorithm of ALG0_ALGORITHMS) {
  ENTRY_LIST.push(
    entry({
      id: algorithm.id,
      kind: "algorithm",
      title: algorithm.titleVi,
      summary: `${algorithm.titleEn} · mô phỏng từng bước tại alg0.dev`,
      sourceId: "alg0",
      url: algorithm.url,
      tags: [algorithm.titleEn, algorithm.categoryVi],
    }),
  );
}

for (const module of VISUALGO_MODULES) {
  ENTRY_LIST.push(
    entry({
      id: module.id,
      kind: "visualizer",
      title: module.titleVi,
      summary: `${module.titleEn} — liên kết mô phỏng tương tác tại VisuAlgo (không nhúng).`,
      sourceId: "visualgo",
      url: module.url,
      tags: [module.titleEn, module.categoryVi],
    }),
  );
}

for (const topic of CPP_REFERENCE_TOPICS) {
  ENTRY_LIST.push(
    entry({
      id: `cpp-ref:${topic.id}`,
      kind: "stl",
      title: topic.titleVi,
      summary: topic.summaryVi,
      sourceId: topic.level === "STL" ? "cpp-stdlib" : "cppreference",
      url: topic.docUrl,
      lessonId: topic.lessonIds?.[0],
      tags: ["cpp", topic.level, ...(topic.lessonIds ?? [])],
    }),
  );
}

for (const item of PYTHON_ROADMAP) {
  ENTRY_LIST.push(
    entry({
      id: `py-roadmap:${item.id}`,
      kind: "roadmap",
      title: item.titleVi,
      summary: item.summaryVi,
      sourceId: "python-docs",
      url: item.docUrl,
      lessonId: item.lessonId,
      tags: ["python", "roadmap", "python3", "python-3.15"],
    }),
  );
}

const PYTHON_EXTERNAL_LINKS = [
  {
    id: "py-link-docs",
    title: "Python 3 Documentation",
    summary:
      "Tài liệu chính thức Python 3 (ngôn ngữ, thư viện chuẩn, tutorial). Chỉ lưu link + mô tả ngắn.",
    url: "https://docs.python.org/3/",
  },
  {
    id: "py-link-tutorial",
    title: "Python Tutorial",
    summary: "Hướng dẫn chính thức cho người mới bắt đầu (docs.python.org).",
    url: "https://docs.python.org/3/tutorial/",
  },
  {
    id: "py-link-reference",
    title: "Python Language Reference",
    summary: "Đặc tả ngôn ngữ Python (cú pháp, ngữ nghĩa) từ tài liệu chính thức.",
    url: "https://docs.python.org/3/reference/",
  },
  {
    id: "py-link-stdlib",
    title: "Python Standard Library",
    summary: "Thư viện chuẩn Python (tài liệu chính thức).",
    url: "https://docs.python.org/3/library/",
  },
  {
    id: "py-link-howto",
    title: "Python HOWTOs",
    summary: "Các bài HOWTO chính thức của Python (chủ đề thực hành).",
    url: "https://docs.python.org/3/howto/index.html",
  },
  {
    id: "py-link-faq",
    title: "Python FAQ",
    summary: "Câu hỏi thường gặp chính thức của Python.",
    url: "https://docs.python.org/3/faq/index.html",
  },
  {
    id: "py-link-pypi",
    title: "PyPI",
    summary: "Chỉ mục gói Python (metadata/nguồn gói), mở link gốc.",
    url: "https://pypi.org/",
  },
  {
    id: "py-link-peps",
    title: "Python PEP Index",
    summary: "Đề xuất nâng cấp Python (PEP), nguồn chính thống.",
    url: "https://peps.python.org/",
  },
];

for (const item of PYTHON_EXTERNAL_LINKS) {
  ENTRY_LIST.push(
    entry({
      id: item.id,
      kind: "lesson",
      title: item.title,
      summary: item.summary,
      sourceId: "python-docs",
      url: item.url,
      tags: ["python", "link", "official"],
    }),
  );
}

for (const problem of EXTERNAL_PROBLEMS) {
  ENTRY_LIST.push(
    entry({
      id: problem.id,
      kind: "problem",
      title: problem.title,
      summary: `${PROBLEM_SOURCE_LABELS[problem.source]} · ${problem.category} · ${
        problem.solvedRate === null ? "chưa có tỷ lệ AC" : `AC ${problem.solvedRate}%`
      }`,
      sourceId: problem.source,
      url: problem.url,
      level: problem.level ?? undefined,
      tags: [problem.category, problem.source],
    }),
  );
}

ENTRY_LIST.push(
  entry({
    id: "room:elp",
    kind: "room",
    title: "Phòng học nhóm ELP",
    summary:
      "Mở phòng học cộng tác trên ELP Education (cần đăng nhập). Nền tảng chỉ liên kết, không gọi API riêng tư.",
    sourceId: "elp",
    url: "https://elp-edu.donasky.com/app/rooms?page=0&size=20",
    tags: ["phòng học", "cộng tác", "lớp"],
  }),
);

export const KNOWLEDGE_ENTRIES: readonly KnowledgeEntry[] = ENTRY_LIST;

export interface KnowledgeQuery {
  query?: string;
  kinds?: readonly KnowledgeKind[];
  sources?: readonly KnowledgeSourceId[];
  limit?: number;
}

/** Accent-free multi-term AND search across every curated source. */
export function searchKnowledge(options: KnowledgeQuery = {}): readonly KnowledgeEntry[] {
  const terms = normalizeVietnamese(options.query ?? "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const kinds = options.kinds && options.kinds.length > 0 ? new Set(options.kinds) : null;
  const sources = options.sources && options.sources.length > 0 ? new Set(options.sources) : null;
  const limit = Math.min(500, Math.max(1, options.limit ?? 80));
  const scored: { entry: KnowledgeEntry; score: number }[] = [];
  for (const item of KNOWLEDGE_ENTRIES) {
    if (kinds && !kinds.has(item.kind)) continue;
    if (sources && !sources.has(item.sourceId)) continue;
    if (terms.length > 0) {
      let score = 0;
      let matchedAll = true;
      const titleText = normalizeVietnamese(item.title);
      for (const term of terms) {
        if (!item.searchText.includes(term)) {
          matchedAll = false;
          break;
        }
        score += 1;
        if (titleText.includes(term)) score += 3;
        if (normalizeVietnamese(item.summary).includes(term)) score += 1;
      }
      if (!matchedAll) continue;
      scored.push({ entry: item, score });
    } else {
      scored.push({ entry: item, score: 0 });
    }
  }
  if (terms.length === 0) {
    scored.sort((a, b) => {
      const kindDiff = KIND_PRIORITY[a.entry.kind] - KIND_PRIORITY[b.entry.kind];
      if (kindDiff !== 0) return kindDiff;
      return a.entry.title.localeCompare(b.entry.title, "vi");
    });
    return scored.slice(0, limit).map((item) => item.entry);
  }
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.entry.title.localeCompare(b.entry.title, "vi");
  });
  return scored.slice(0, limit).map((item) => item.entry);
}

export function getKnowledgeEntry(id: string): KnowledgeEntry | undefined {
  return KNOWLEDGE_ENTRIES.find((item) => item.id === id);
}

export interface KnowledgeStats {
  lessons: number;
  stlTopics: number;
  roadmapSections: number;
  roadmapTopics: number;
  csesProblems: number;
  vnoiProblems: number;
  chuyentinProblems: number;
  algorithms: number;
  visualizers: number;
  vnoiEncyclopediaArticles: number;
  entries: number;
  fetchedAt: string;
}

export function knowledgeStats(): KnowledgeStats {
  return {
    lessons: CURRICULUM.lessons.length,
    stlTopics: STL_TOPICS.length,
    roadmapSections: VNOI_ROADMAP.length,
    roadmapTopics: ROADMAP_TOPIC_COUNT,
    csesProblems: CSES_PROBLEMS.length,
    vnoiProblems: ojRaw.sources["vnoi-oj"]?.items.length ?? 0,
    chuyentinProblems: ojRaw.sources["chuyentin-oj"]?.items.length ?? 0,
    algorithms: ALG0_ALGORITHMS.length,
    visualizers: VISUALGO_MODULES.length,
    vnoiEncyclopediaArticles: vnoiEncyclopediaIndex.items.length,
    entries: KNOWLEDGE_ENTRIES.length,
    fetchedAt: ojRaw.fetchedAt,
  };
}

export * from "./wiki";
export * from "./wiki-search";
export * from "./wiki-quality";
