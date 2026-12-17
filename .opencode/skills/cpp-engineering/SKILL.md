---
name: cpp-engineering
description: "Use for C++ development, C++17 code review, debugging, performance work, memory safety, and modern C++ design."
---

# C++ Engineering (C++17 default)

## Procedure
1. Detect compiler, standard version, build system, platform, warning level, and judge/runtime constraints.
2. Prefer standard C++17 unless the project explicitly requires another standard.
3. Use RAII and standard containers/algorithms. Make ownership and lifetime clear.
4. Prefer `std::vector`, `std::array`, `std::string`, smart pointers, and references over manual allocation.
5. Check integer ranges, signed/unsigned conversions, overflow, iterator invalidation, dangling references, and recursion depth.
6. Use `const` correctness and narrow interfaces. Avoid global mutable state unless justified.
7. Compile with strong warnings where possible; use sanitizers in local debugging when available.
8. Benchmark before claiming a performance improvement.

## Competitive programming mode
- Read constraints before choosing an algorithm.
- Prove correctness and complexity.
- Use `long long` when bounds require it; use wider intermediate arithmetic when proven necessary.
- Validate indexing, initialization, multiple test cases, and maximum memory.
- Keep I/O and data structures appropriate to the judge.

## Guardrails
Do not use non-standard VLAs in portable C++17. Do not assume `int` is sufficient. Do not optimize by obscuring correctness.
