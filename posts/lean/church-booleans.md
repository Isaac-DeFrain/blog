---
name: Church booleans
date: 2026-11-30
topics:
  - lambda calculus
  - lean
---

# Church booleans

The basic premise of [Church encoding](https://en.wikipedia.org/wiki/Church_encoding) is that we can express datatypes as terms in [lambda calculus](https://en.wikipedia.org/wiki/Lambda_calculus). This fact may not be surprising as lambda calculus is [Turing complete](https://en.wikipedia.org/wiki/Turing_completeness), but how it is done is fascinating!

## The encoding

Booleans can be represented as functions which select between two arguments. The main idea is:

> `True` selects the first argument, `False` selects the second argument

Following this idea, we define

```text
True  := λx. λy. x
False := λx. λy. y
```

Unsurprisingly, this means that we view the booleans as a collection of functions.

Using these definitions, we can define standard boolean operators as follows:

### NOT

The idea for the `NOT` operator is that it swaps its arguments. We define

```text
NOT := λb. b False True
```

Checking expected properties

- `NOT True → False`

  ```text
  NOT True
  = (λb. b False True) True
  → (b False True)[True / b]
  = True False True
  → ((λy. x) True)[False / x]
  = (λy. False) True
  → False[True / y]
  = False
  ```

- `NOT False → True`

  ```text
  NOT False
  = (λb. b False True) False
  = False False True
  = (λy. y) True
  = True
  ```

### AND

The idea for `AND` is:

- if the first argument is true, it reduces to its second argument
- if the first argument is false, it reduces to false

Thus, we define

```text
AND := λa. λb. a b False
```

Checking expected properties

- `AND True b → b`

  ```text
  AND True b
  = (λx. λy. x y False) True b
  → True b False
  → (λx. λy. x) b False
  → b
  ```

- `AND False b → False`

  ```text
  AND False b
  = (λx. λy. x y False) False b
  → False b False
  → (λx. λy. y) b False
  → False
  ```

### OR

The idea for `OR` is:

- if the first argument is true, it reduces to true
- if the first argument is false, it reduces to its second argument

Thus, we define

```text
OR := λa. λb. a True b
```

Checking expected properties

- `OR True b → True`

  ```text
  OR True b
  = (λa. λb. a True b) True b
  → True True b
  → True
  ```

- `OR False b → b`

  ```text
  OR False b
  = (λa. λb. a True b) False b
  → False True b
  → b
  ```

### ITE

The idea for `ITE` is:

- first argument is the "condition"
- second argument is the "true"/"then" branch
- third argument is the "false"/"else" branch

and

- if the first argument is true, it reduces to its second argument
- if the first argument is false, it reduces to its third argument

Thus, we define

```text
ITE := λb. λt. λf. b t f
```

Checking expected properties

- `ITE True a b → a`

  ```text
  ITE True a b
  = (λb. λt. λf. b t f) True a b
  → True a b
  → a
  ```

- `ITE False a b → b`

  ```text
  ITE False a b
  = (λb. λt. λf. b t f) False a b
  → False a b
  → b
  ```

## Expressing Church booleans in lean

The above presentation inspires the following lean definitions

```lean
def Bool := ∀ (α : Type), α → α → α

def True : Bool := fun _ x _ => x

def False : Bool := fun _ _ y => y
```

The operators are a bit more complicated because we cannot use `True` and `False` directly (why?), and we have an extra type argument.

```lean
def NOT (b : Bool) : Bool := fun α t f => b α f t

def AND (a b : Bool) : Bool := fun α t f => a α (b α t f) f

def OR (a b : Bool) : Bool := fun α t f => a α t (b α t f)

def ITE (a b c : Bool) : Bool := fun α t f => a α (b α t f) (c α t f)
```

### Checking excpected properties

The reductions are all trivial in lean since everything is definitional. Hence,

```lean
-- not
example : NOT True = False := rfl
example : NOT False = True := rfl

-- and
example : AND True b = b := rfl
example : AND False b = False := rfl

-- or
example : OR True b = True := rfl
example : OR False b = b := rfl

-- ite
example : ITE True a b = a := rfl
example : ITE False a b = b := rfl
```

`rfl` is the relfexivity of equality `=` which is just a fancy way of saying that both sides of `=` are definitionally the same.

## Further investigation

- [lean code](https://github.com/Isaac-DeFrain/blog/tree/main/code-for-posts/church-booleans.lean)
- [lambda calculus](https://en.wikipedia.org/wiki/Lambda_calculus)
- [Church encoding](https://en.wikipedia.org/wiki/Church_encoding)
- [Turing completeness](https://en.wikipedia.org/wiki/Turing_completeness)
