/- Church booleans -/

namespace church

-- church booleans

def Bool := ∀ (α : Type), α → α → α

-- constructors

def True : Bool := fun _ x _ => x

def False : Bool := fun _ _ y => y

-- operations

def NOT (b : Bool) : Bool := fun α t f => b α f t

def AND (a b : Bool) : Bool := fun α t f => a α (b α t f) f

def OR (a b : Bool) : Bool := fun α t f => a α t (b α t f)

def ITE (a b c : Bool) : Bool := fun α t f => a α (b α t f) (c α t f)

-- examples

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

end church
