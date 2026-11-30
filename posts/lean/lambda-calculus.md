---
name: Lambda calculus
date: 2026-11-29
topics:
  - lambda calculus
  - lean
---

# Lambda calculus

[Lambda calculus](https://en.wikipedia.org/wiki/Lambda_calculus) is a formal system which is concerned with functions. It gives us a way to build functions and do computation.

You can think of lambda caluculus as a collection of _terms_ which are built from simple rules; namely:

- _variable_: `x`
- _abstraction_: `λx. b`
- _application_: `a b`

where `a` and `b` are any terms of lambda calculus.

## Variable

A variable is just a placeholder for a term. We have a notion of substitution of a term for a variable:

```text
x[a / x] = a
```

i.e. if we substitute term `a` for variable `x` in the variable `x`, we get `a`.

## Abstraction

Abstraction is just an anonymous function. In lean, we write `λx. b` as:

```lean
fun x => b
```

We apply abstractions to do computation.

## Application

Application `a b` is only interesting if the applied term, `a`, is an abstraction. In other words, when we apply a function to a term. Then we get computation via β-reduction:

```text
(λx. a) b → a[b / x]
```

E.g. applying the identity function `λx. x` to a term `a`, reduces to `a` as expected:

```text
(λx. x) a
→ x[a / x]
= a
```

What do you get when apply the identity function to itself?

```text
(λx. x) (λy. y) ≡ ?
```

## Further investigation

- [Lambda calculus](https://en.wikipedia.org/wiki/Lambda_calculus)
