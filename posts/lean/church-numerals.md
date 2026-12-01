---
name: Church numerals
date: 2026-12-01
topics:
  - lambda calculus
  - lean
---

# Church numerals

The Church numerals are a way of encoding the natural numbers in [lambda calculus](https://en.wikipedia.org/wiki/Lambda_calculus).

## The encoding

The main idea is that we can represent a natural number `n` as

> apply a function to a value `n` times

essentially

```text
n ↦ λf. λx. fⁿ x
```

Unsurprisingly, this means that we view the natural numbers as a collection of functions.

This inspires the following lean definition

```lean
def Nat := ∀ (α : Type), (α → α) → α → α
```

`Nat` is a collection of functions which take three arguments

- a type `α`
- a function of type `α → α`
- a base value of type `α`

and output a value of type `α` (by applying the function to the base value the specified number of times).

This is a "higher-order" function since it quantifies over all types `α`, i.e. it is polymorphic.

## Constructors

The natural numbers are defined by two constructors:

- `zero` - itself a natural number
- `succ n` - the successor of a natural number `n` (think `n + 1`)

We can encode these as functions using the application idea from above:

```text
zero   := λf. λx. x
succ n := λf. λx. f (n f x)
```

This allows us to recursively build any natural number `n`; see [examples](#examples-of-church-numerals).

In lean, we write this as

```lean
def zero : Nat := fun _ _ x => x

def succ (n : Nat) : Nat := fun α f x => f (n α f x)
```

- `zero` does not apply the function at all
- `succ n` applies the function `n + 1` times

### Examples of Church numerals

```lean
-- 1: apply function once, i.e. λf. λx. f x
def one : Nat := succ zero
example : one = fun _ f x => f x := rfl

-- 2: apply function twice, i.e. λf. λx. f (f x)
def two : Nat := succ one
example : two = fun _ f a => f (f a) := rfl

-- 3: apply function thrice, i.e. λf. λx. f (f (f x))
def three : Nat := succ two
example : three = fun _ f x => f (f (f x)) := rfl
```

## Arithmetic

We can also define arithimetic operations via this encoding:

```text
add m n := λf. λx. m f (n f x)
mul m n := λf. λx. m f (n f) x
```

- `add m n` applies the function `n` times, then applies it `m` more times
- `mul m n` builds the application of `f` `n` times, then repeats that `m` times

Funny how moving the parenthesis to the left one spot is the difference between addition and multiplication!

In lean, we have

```lean
def add (m n : Nat) : Nat := fun α f x => m α f (n α f x)

def mul (m n : Nat) : Nat := fun α f x => m α (n α f) x
```

### Examples of arithmetic

As expected

- `add one one → two`

```text
add one one
= λf. λx. one f (one f x)
= λf. λx. one f ((λg. λy. g y) f x)
→ λf. λx. one f (f x)
= λf. λx. (λg. λy. g y) f (f x)
→ λf. λx. f (f x)
= two
```

and

```text
mul one two
= λf. λx. one f (two f) x
= λf. λx. one f ((λg. λy. g (g y)) f) x
→ λf. λx. (λy. f (f y)) x
→ λf. λx. f (f x)
= two
```

In lean, this is strictly definitional so it's trivial to prove

```lean
example : add one one = two := rfl
example : mul one two = two := rfl
```

`rfl` is the relfexivity of equality `=` which is just a fancy way of saying that both sides of `=` are definitionally the same.

## A few caveats

### The type of `Nat`

We defined `Nat` as a type, but what is the type of `Nat`?

`Nat` quantifies over `Type` so it cannot itself be in `Type`. That would lead to an inconsistency via [Girard's paradox](https://en.wikipedia.org/wiki/System_U) which is basically the type-theoretic version of [Russell's paradox](https://en.wikipedia.org/wiki/Russell%27s_paradox). The type of all types cannot itself be a type.

To resolve this paradox, Lean is based on the [Caluculus of Constructions (CoC)](https://en.wikipedia.org/wiki/Calculus_of_constructions) which has an inifinite hierarchy of type universes (more on this in a later post).

### Induction priniciple

Church numerals indeed give us an encoding of the natural numbers in lambda calculus, but they do not provide a good induction principle. In fact, in 2001, Geuvers showed that you can't derive the full induction principle for Church-encoded naturals in pure CoC (see [Induction Is Not Derivable in Second Order Dependent Type Theory](https://www.researchgate.net/publication/2324359_Induction_Is_Not_Derivable_in_Second_Order_Dependent_Type_Theory)). This was a major motivation for extending CoC with inductive types (the basis of Coq/Rocq and Lean), which adds native inductive types like

```lean
inductive Nat where
  | zero
  | succ : Nat → Nat
```

with built-in induction.

## Further investigation

- [lean code](https://github.com/Isaac-DeFrain/blog/tree/main/code-for-posts/church-numerals.lean)
- [Church encoding](https://en.wikipedia.org/wiki/Church_encoding)
- [Lambda cube](https://en.wikipedia.org/wiki/Lambda_cube)
- [Calculus of constructions](https://en.wikipedia.org/wiki/Calculus_of_constructions)
- [Russell's paradox](https://en.wikipedia.org/wiki/Russell%27s_paradox)
- [Burali-Forti paradox](https://en.wikipedia.org/wiki/Burali-Forti_paradox)
- [Induction Is Not Derivable in Second Order Dependent Type Theory](https://www.researchgate.net/publication/2324359_Induction_Is_Not_Derivable_in_Second_Order_Dependent_Type_Theory)
