/- Church numerals -/

namespace church

-- type

def Nat := ∀ (α : Type), (α → α) → α → α

-- constructors

def zero : Nat := fun _ _ x => x

def succ (n : Nat) : Nat := fun α f x => f (n α f x)

-- examples

-- 1: apply function once
def one : Nat := succ zero
example : one = fun _ f x => f x := rfl

-- 2: apply function twice
def two : Nat := succ one
example : two = fun _ f a => f (f a) := rfl

-- 3: apply function thrice
def three : Nat := succ two
example : three = fun _ f x => f (f (f x)) := rfl

-- arithmetic

def add (m n : Nat) : Nat := fun α f x => m α f (n α f x)

def mul (m n : Nat) : Nat := fun α f x => m α (n α f) x

-- examples

example : add one one = two := rfl
example : mul one two = two := rfl

end church
