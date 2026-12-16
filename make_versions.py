"""Build workbook versions 2 to 12, each with new numbers and its own key.

    uv run --with sympy python make_versions.py

Version 1 is workbook.tex. Every solved answer is checked with sympy before
its PDF gets built. Needs pdflatex.
"""
import pathlib
import random
import subprocess
import tempfile
from fractions import Fraction
from math import factorial

import sympy as sp

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "docs" / "versions"
VERSIONS = range(2, 13)
t = sp.symbols("t", positive=True)
s = sp.symbols("s")


# ---------- writing math ----------

def num(x):
    x = Fraction(x)
    if x.denominator == 1:
        return str(x.numerator)
    sign = "-" if x < 0 else ""
    return rf"{sign}\tfrac{{{abs(x.numerator)}}}{{{x.denominator}}}"


def add(*terms):
    """add((2, "x"), (-1, "y")) gives 2x-y. An empty body means a plain number."""
    out = ""
    for c, body in terms:
        c = Fraction(c)
        if c == 0:
            continue
        size = num(abs(c))
        if body and abs(c) == 1:
            size = ""
        sign = "-" if c < 0 else ("+" if out else "")
        out += sign + size + body
    return out or "0"


def e(k, v="t"):
    return "e^{" + add((k, v)) + "}" if k else ""


def vec(a, b):
    return rf"\vv{{{a}\\{b}}}"


def mat(rows):
    body = r"\\".join("&".join(str(x) for x in row) for row in rows)
    return rf"\begin{{pmatrix}}{body}\end{{pmatrix}}"


def fill(text, **values):
    for name, value in values.items():
        text = text.replace("@" + name + "@", str(value))
    assert "@" not in text, text
    return text


def yes(x):
    return "Yes" if x else "No"


# ---------- checking ----------

def zero(x):
    return sp.simplify(x) == 0


def check_system(A, x, start=None, f=(0, 0)):
    A = sp.Matrix(A)
    x = sp.Matrix(x)
    left = x.diff(t) - A * x - sp.Matrix(f)
    assert all(zero(v) for v in left)
    if start is not None:
        assert list(x.subs(t, 0)) == list(start)


def check_laplace(f, F):
    assert zero(sp.laplace_transform(f, t, s, noconds=True) - F)


# ---------- pages: each returns (page, key rows) ----------

CHORDS = [
    ("ACEG", "A minor", "C major", "Am7"),
    ("FACE", "F major", "A minor", "Fmaj7"),
    ("DFAC", "D minor", "F major", "Dm7"),
    ("EGBD", "E minor", "G major", "Em7"),
    ("CEGB", "C major", "E minor", "Cmaj7"),
]


def chords(r):
    notes, one, two, big = r.choice(CHORDS)
    n = r.randint(3, 6)
    cases = [(n + r.randint(1, 2), n), (n - 1, n), (n, n)]
    r.shuffle(cases)
    many = r.randint(5, 7)
    asks = r" \\[5pt] ".join(
        rf"{k} vectors in $\mathbb R^{m}$: can they be independent? \blank\quad can they span? \blank"
        for k, m in cases
    )
    answers = " ".join(
        rf"{k} in $\mathbb R^{m}$: independent {'can' if k <= m else 'never'}, span {'can' if k >= m else 'never'}."
        for k, m in cases
    )
    page = fill(
        r"""Use four notes as the slots: (@slots@). A chord gets 1 for each note it has.

@one@ $=(1,1,1,0)$\qquad @two@ $=(0,1,1,1)$\qquad @big@ $=(1,1,1,1)$
\begin{enumerate}
\item Are @one@ and @two@ independent? \blank
\item Can those two chords span $\mathbb R^4$? Why, in five words? \blank
\item Is @big@ in span\{@one@, @two@\}? Solve for the weights.
\end{enumerate}
\work{4.6cm}
\begin{enumerate}[resume]
\item \{@one@, @two@, @big@\}: independent? \blank\quad basis for $\mathbb R^4$? \blank\\[4pt] dimension of the span? \blank
\item Someone plays @many@ different chords in this $\mathbb R^4$. Can they be independent? \blank
\item @asks@
\item Write the count rule for $k$ vectors in $\mathbb R^n$: $k>n$, $k<n$, $k=n$.
\end{enumerate}
\work{4.4cm}""",
        slots=", ".join(notes), one=one, two=two, big=big, many=many, asks=asks,
    )
    key = [
        ("a", "Yes. Neither is a multiple of the other."),
        ("b", "No. 2 vectors, need 4."),
        ("c", rf"No. Slot {notes[0]} forces $a=1$, slot {notes[3]} forces $b=1$, but slot {notes[1]} gives $1+1=2\ne1$."),
        ("d", "Independent: yes. Basis: no, only 3 vectors. Dimension 3."),
        ("e", rf"No. ${many}>4$, so always dependent."),
        ("f", answers),
        ("g", r"$k>n$: dependent. $k<n$: can't span. $k=n$: check det. Nonzero means basis."),
    ]
    return page, key


def subspaces(r):
    rule, words = r.choice([
        ((2, -3, 1), "one third of the way from $x$ to $z$"),
        ((3, -4, 1), "one quarter of the way from $x$ to $z$"),
        ((4, -5, 1), "one fifth of the way from $x$ to $z$"),
        ((1, -2, 1), "exactly halfway between $x$ and $z$"),
    ])
    a, b, c = rule
    assert a + b + c == 0 and c == 1
    sliders = r.randint(3, 6)
    names = "abcdgh"[:sliders]
    total = r.choice([1, 5, 8, 12])
    deg = r.randint(2, 5)
    m = r.randint(2, 5)
    page = fill(
        r"""Test zero first. Then adding, then scaling. Dimension = slots minus independent rules.
\begin{enumerate}
\item Three pitches $(x,y,z)$ with $y$ @words@: $@rule@=0$.\\[4pt] Subspace? \blank\ dim? \blank
\item @n@ volume changes that cancel: $@sum@=0$. Subspace? \blank\ dim? \blank
\item @n@ volumes that total @total@: $@sum@=@total@$. Subspace? \blank
\item Loudness pairs $(a,b)$ with $a\ge 0$, $b\ge 0$. Subspace? \blank\ Which test fails? \blank
\item Pitch slides $p(t)$ in $P_@deg@$ with $p(0)=0$. Subspace? \blank\ dim? \blank
\item How similar @m@ sounds are, as a \textbf{symmetric} $@m@\times@m@$ matrix. dim? \blank
\item Same, but with zeros on the diagonal. dim? \blank
\end{enumerate}
Find a basis for the set in (a). Then explain what $(1,1,1)$ does to three pitches.
\work{8.2cm}""",
        words=words, rule=add((a, "x"), (b, "y"), (c, "z")), n=sliders,
        sum="+".join(names), total=total, deg=deg, m=m,
    )
    key = [
        ("a", "Yes, dim $3-1=2$."),
        ("b", rf"Yes, dim ${sliders}-1={sliders - 1}$."),
        ("c", rf"No. Zero fails: $0\ne{total}$."),
        ("d", r"No. Scaling fails: $-1\cdot(1,1)$ is negative."),
        ("e", rf"Yes, dim ${deg + 1}-1={deg}$."),
        ("f", rf"${m}+{m * (m - 1) // 2}={m * (m + 1) // 2}$: the diagonal plus the ones above it."),
        ("g", rf"{m * (m - 1) // 2}: only the ones above."),
        ("basis", rf"$z={add((-a, 'x'), (-b, 'y'))}$, so $\{{(1,0,{-a}),(0,1,{-b})\}}$. Other bases are fine. $(1,1,1)$ is in the set and moves all three pitches up together."),
    ]
    return page, key


def transpose(r):
    k = r.choice([2, 3, 4, 6, 7])
    n = r.choice([3, 4])
    v = ["x", "y", "z", "w"][:n]
    steps = ",\\ ".join(f"{v[i + 1]}-{v[i]}" for i in range(n - 1))
    while True:
        M = [[r.randint(-2, 3) for _ in range(2)] for _ in range(2)]
        if all(x != 0 for row in M for x in row):
            break
    if r.random() < 0.35:
        M[1] = [2 * x for x in M[0]]
    det = M[0][0] * M[1][1] - M[0][1] * M[1][0]
    mix = [add((row[0], "L"), (row[1], "R")) for row in M]
    items = [
        (rf"Move up {k}: $T(x,y)=(x+{k},\ y+{k})$", False, rf"$T(\vec0)=({k},{k})$"),
        (r"Flip upside down: $T(x,y,z)=(-x,-y,-z)$", True, ""),
        (rf"Steps between notes: $T({','.join(v)})=({steps})$", True, ""),
        (rf"Two speaker mix: $T(L,R)=({mix[0]},\ {mix[1]})$", True, ""),
        r.choice([
            (r"Ring modulator: $T(x,y)=(xy,\ x)$", False, "product $xy$"),
            (r"Power: $T(x,y)=(x^2,\ y^2)$", False, "squares"),
        ]),
        r.choice([
            (r"Rectifier: $T(x,y)=(|x|,|y|)$", False, "absolute value"),
            (r"Distortion: $T(x,y)=(\sin x,\ \sin y)$", False, "sine of a variable"),
        ]),
    ]
    r.shuffle(items)
    lines = "\n".join(rf"\item {text}\hfill linear\quad not" for text, _, _ in items)
    rows = [[(-1 if j == i else 1 if j == i + 1 else 0) for j in range(n)] for i in range(n - 1)]
    assert sp.Matrix(rows).rank() == n - 1
    assert list(sp.Matrix(rows) * sp.ones(n, 1)) == [0] * (n - 1)
    page = fill(
        r"""A melody is a list of pitches in semitones. Your ear mostly keeps the \textbf{steps between} notes.

Circle the linear ones. Quick kill: is $T(\vec 0)=\vec 0$? Any product, square, or absolute value?
\begin{enumerate}
@lines@
\end{enumerate}
For the steps map: write the standard matrix. $T:\mathbb R^n\to\mathbb R^m$ with $n=$ \blank, $m=$ \blank. Find the kernel, the rank, and check rank-nullity. What does the kernel mean in music?
\work{6.6cm}
For the speaker mix: standard matrix, determinant, invertible?
\work{3cm}""",
        lines=lines,
    )
    key = []
    for letter, (_, good, why) in zip("abcdef", items):
        key.append((letter, "Linear." if good else f"Not. {why[0].upper() + why[1:]}."))
    key += [
        ("steps", rf"${mat(rows)}$, $n={n}$, $m={n - 1}$. Kernel $=\text{{span}}\{{({','.join(['1'] * n)})\}}$. Rank {n - 1}, nullity 1, ${n - 1}+1={n}$."),
        ("music", "The kernel is shifting every note by the same amount, so a key change doesn't move the steps."),
        ("mix", rf"${mat(M)}$, det $={det}$. " + ("Invertible, you can get left and right back." if det else "Not invertible, the two outputs say the same thing.")),
    ]
    return page, key


def sort(r):
    a, b = r.randint(2, 6), r.randint(2, 6)
    both = r.sample([rf"y'=-{a}y", rf"y'={a}ty", r"y'=y\cos t", rf"y'=t^{b}y"], 1)
    linear = r.sample([rf"y'={a}t-y", rf"t\,y'+y=\cos t", rf"y'+{b}y=t^2", rf"y'=e^t+{a}y", rf"t\,y'-{b}y=t^3"], 2)
    separable = r.sample([r"y'=y^2\sin t", rf"y'={a}y({b}-y)", r"y'=e^{t-y}", r"y\,y'=t^2", r"y'=t\,y^3", r"y'=\dfrac{t}{y}"], 3)
    neither = r.sample([r"y'=t+y^2", r"y'=t^2-y^3", r"y'=\sin(t+y)", r"y'=t-\sqrt{y}"], 1)
    items = [(q, "separable + linear") for q in both]
    items += [(q, "linear only") for q in linear]
    items += [(q, "separable only") for q in separable]
    items += [(q, "neither") for q in neither]
    r.shuffle(items)
    k, c = r.randint(2, 5), r.randint(1, 6)
    m, n = r.randint(1, 3), r.randint(4, 6)
    y = k * t - k + (c + k) * sp.exp(-t)
    assert zero(y.diff(t) - k * t + y) and y.subs(t, 0) == c
    z = 1 / (n - m * sp.sin(t))
    assert zero(z.diff(t) - m * z**2 * sp.cos(t)) and z.subs(t, 0) == sp.Rational(1, n)
    page = fill(
        r"""Separable: $y'=f(t)\,g(y)$. Linear: $y$ and $y'$ only to the first power, never inside anything. Circle all that apply.
\begin{enumerate}
@lines@
\end{enumerate}
Tension chasing a rising line: solve $y'=@k@t-y$, $y(0)=@c@$. Use an integrating factor.
\work{5.6cm}
Excitement feeding itself: solve $y'=@m@y^2\cos t$, $y(0)=\tfrac1@n@$. Give $y$ by itself.
\work{4.8cm}""",
        lines="\n".join(rf"\item ${q}$\hfill separable\quad linear\quad neither" for q, _ in items),
        k=k, c=c, m="" if m == 1 else m, n=n,
    )
    key = [(letter, kind) for letter, (_, kind) in zip("abcdefg", items)]
    key += [
        ("tension", rf"$\mu=e^t$, $e^ty={k}te^t-{k}e^t+C$, $C={c + k}$. \ $y={k}t-{k}+{c + k}e^{{-t}}$."),
        ("excite", rf"$-\frac1y={add((m, chr(92) + 'sin t'))}+C$, $C=-{n}$. \ $y=\dfrac{{1}}{{{add((n, ''), (-m, chr(92) + 'sin t'))}}}$."),
    ]
    return page, key


def models(r):
    h = r.choice([3, 4, 6, 10])
    start = r.choice([16, 24, 40, 56])
    rate = r.choice(["0.2", "0.3", "0.5", "0.6"])
    K = r.choice([400, 600, 1000, 1400])
    low, high = K // 20, K + r.choice([100, 300])
    a, b = r.sample([2, 3, 4, 5, 6], 2)
    if r.random() < 0.5:
        system = rf"x'=-{a}x+xy,\quad y'={b}y-xy"
        predator, letter = "x", "x"
        point = (b, a)
    else:
        system = rf"x'={a}x-xy,\quad y'=-{b}y+xy"
        predator, letter = "y", "y"
        point = (b, a)
    x, y = point
    if predator == "x":
        assert -a * x + x * y == 0 and b * y - x * y == 0
    else:
        assert a * x - x * y == 0 and -b * y + x * y == 0
    w = r.randint(3, 8)
    off = w + r.choice([-1, 1, 2])
    pair = [w, off]
    r.shuffle(pair)
    q = r.choice([2, 5, 9, 10])
    alone = a if predator == "x" else b
    page = fill(
        r"""\begin{enumerate}
\item \textbf{Memory for a tune.} $M'=-kM$. It halves every @h@ minutes and starts at @start@. Find $k$ and $M(@late@)$.
\end{enumerate}
\work{3.4cm}
\begin{enumerate}[resume]
\item \textbf{A song going viral.} $L'=@rate@L\left(1-\dfrac{L}{@K@}\right)$. Name: \blank\\[4pt]
Long run if $L(0)=@low@$? \blank\quad if $L(0)=@high@$? \blank\\[4pt] Growing fastest at $L=$ \blank
\item \textbf{Owls and mice.} $@system@$. Name: \blank\\[4pt]
Predator is \blank\quad Nonlinear because of \blank\quad Equilibrium that isn't $(0,0)$:
\end{enumerate}
\work{3cm}
\begin{enumerate}[resume]
\item \textbf{Singing at a wine glass.} (Hear it: \href{https://\site/\#resonance}{\site/\#resonance})\\[4pt]
Resonance, yes or no?\quad $x''+@ww@x=3\cos @p@t$ \blank\qquad $x''+@ww@x=3\cos @u@t$ \blank\\[6pt]
$x''+@qq@x=F_0\cos\omega t$ resonates at $\omega=$ \blank
\item With resonance and no damping, what happens to the size of $x(t)$? Which term causes it?
\end{enumerate}
\work{2.6cm}""",
        h=h, start=start, late=3 * h, rate=rate, K=K, low=low, high=high, system=system,
        ww=w * w, p=pair[0], u=pair[1], qq=q * q,
    )
    key = [
        ("a", rf"$k=\frac{{\ln2}}{{{h}}}$. Three halvings: ${start}\to{start // 2}\to{start // 4}\to{start // 8}$. $M({3 * h})={start // 8}$."),
        ("b", f"Logistic. {K}. Also {K}, it falls down to it. Fastest at {K // 2}."),
        ("c", rf"Predator-prey. Predator is ${predator}$ (dies alone, $-{alone}{letter}$). Nonlinear because of $xy$. Equilibrium $({x},{y})$."),
        ("d", rf"{yes(pair[0] == w)}. {yes(pair[1] == w)}. ($\sqrt{{{w * w}}}={w}$.) \ $\omega={q}$."),
        ("e", r"Grows without bound, from the $t\sin(\omega_0t)$ term."),
    ]
    return page, key


def string(r):
    p, q = r.choice([(1, 2), (1, 3), (2, 3), (2, 5), (1, 4), (3, 2), (2, 1), (4, 3)])
    c, d = r.randint(1, 4), r.choice([-2, -1, 1, 2, 3])
    B, C = 2 * p, p * p + q * q
    slope = -p * c + q * d
    y = sp.exp(-p * t) * (c * sp.cos(q * t) + d * sp.sin(q * t))
    assert zero(y.diff(t, 2) + B * y.diff(t) + C * y)
    assert y.subs(t, 0) == c and y.diff(t).subs(t, 0) == slope
    w, m = r.randint(2, 7), r.randint(2, 6)
    u, v = sorted(r.sample([1, 2, 3, 4, 5, 6], 2))
    trio = [
        (rf"y''+{w * w}y=0", rf"$c_1\cos {w}t+c_2\sin {w}t$, rings forever"),
        (rf"y''+{2 * m}y'+{m * m}y=0", rf"$(c_1+c_2t)e^{{-{m}t}}$, fades, no ringing"),
        (rf"y''+{u + v}y'+{u * v}y=0", rf"$c_1{e(-u)}+c_2{e(-v)}$, fades, no ringing"),
    ]
    r.shuffle(trio)
    page = fill(
        r"""$y''+@B@y'+@C@y=0$: the $@B@y'$ is damping, the $@C@y$ is the string pulling back.
\begin{enumerate}
\item Find the roots and the general solution.
\item Solve with $y(0)=@c@$, $y'(0)=@slope@$. (Product rule on $y'$.)
\end{enumerate}
\work{6.8cm}
\begin{enumerate}[resume]
\item Match each string to: rings forever / rings and fades / fades with no ringing. Write each general solution.\\[4pt]
$@one@$\qquad\qquad $@two@$\qquad\qquad $@three@$
\end{enumerate}
\work{4.8cm}
\begin{enumerate}[resume]
\item Let $x_1=y$, $x_2=y'$. Write the first string as $\vec x\,'=A\vec x$. Compare the eigenvalues of $A$ to your roots.
\end{enumerate}
\work{3.4cm}""",
        B=B, C=C, c=c, slope=slope, one=trio[0][0], two=trio[1][0], three=trio[2][0],
    )
    i = "i" if q == 1 else f"{q}i"
    cos, sin = rf"\cos {add((q, 't'))}", rf"\sin {add((q, 't'))}"
    key = [
        ("a", rf"$r=-{p}\pm {i}$. \ $y={e(-p)}(c_1{cos}+c_2{sin})$."),
        ("b", rf"$c_1={c}$. $y'(0)={add((-p, 'c_1'), (q, 'c_2'))}={slope}$, so $c_2={d}$. \ $y={e(-p)}({add((c, cos), (d, sin))})$."),
    ]
    key += [("c" if n == 0 else "", f"${eq}$: {ans}.") for n, (eq, ans) in enumerate(trio)]
    key.append(("d", rf"$A={mat([[0, 1], [-C, -B]])}$. Same numbers: $\lambda=-{p}\pm {i}$."))
    return page, key


def drummers(r):
    a, b = r.choice([(1, 2), (2, 1), (1, 3), (3, 1), (2, 2), (2, 3)])
    g = 2 if a == b else 1
    k = (a // g, -b // g)
    c1, c2 = r.choice([0, 1, 2, 3, 5]), r.choice([-2, -1, 1, 2])
    A = [[-a, a], [b, -b]]
    start = (c1 + c2 * k[0], c1 + c2 * k[1])
    lam = -(a + b)
    x = [c1 + c2 * k[i] * sp.exp(lam * t) for i in (0, 1)]
    check_system(A, x, start)
    page = fill(
        r"""$x_1,x_2$ = how far ahead of the beat each drummer is. Each one drifts toward the other, at their own speed:
\[\vec x\,'=@A@\vec x,\qquad \vec x(0)=@x0@\]
\begin{enumerate}
\item Eigenvalues and eigenvectors.
\item General solution, then use $\vec x(0)$.
\end{enumerate}
\work{9.8cm}
\begin{enumerate}[resume]
\item As $t\to\infty$, $\vec x\to$ \blank. Are they together? Are they \textbf{on the beat}?
\item Which eigenvector is ``we agree''? What happens to the other one over time?
\item Is $A$ invertible? Answer from the eigenvalues only.
\end{enumerate}
\work{4cm}""",
        A=mat(A), x0=vec(*start),
    )
    parts = []
    if c1:
        parts.append((c1, vec(1, 1)))
    parts.append((c2, e(lam) + vec(*k)))
    key = [
        ("a", rf"$\lambda=0$ with $(1,1)$. \ $\lambda={lam}$ with $({k[0]},{k[1]})$."),
        ("b", rf"$c_1={c1}$, $c_2={c2}$. \ $\vec x={add(*parts)}$."),
        ("c", rf"$({c1},{c1})$. Together, yes. On the beat, " + ("yes, both are at 0." if c1 == 0 else f"no, both are {c1} ahead.")),
        ("d", rf"$(1,1)$ is agree, and $\lambda=0$ keeps it. $\lambda={lam}$ makes the other one die out."),
        ("e", "No. 0 is an eigenvalue, so det $=0$."),
    ]
    return page, key


def fade(r):
    a, b = -r.randint(1, 4), r.randint(2, 5)
    u, v = r.choice([1, 2, 3, 4]), r.choice([-2, -1, 1, 2, 3])
    A = [[a, -b], [b, a]]
    C, S = sp.cos(b * t), sp.sin(b * t)
    check_system(A, [sp.exp(a * t) * (u * C - v * S), sp.exp(a * t) * (u * S + v * C)], (u, v))
    cos, sin = rf"\cos {b}t", rf"\sin {b}t"
    page = fill(
        r"""\[\vec x\,'=@A@\vec x,\qquad \vec x(0)=@x0@\]
\begin{enumerate}
\item Find the eigenvalues. Which part sets the fade? Which part sets the pitch?
\item Find an eigenvector for $\lambda=@a@+@b@i$. Split it as $\vec p+i\vec q$.
\end{enumerate}
\work{5.8cm}
\begin{enumerate}[resume]
\item Write $\vec x_1$ and $\vec x_2$ using $\vec x_1=e^{\alpha t}(\cos\beta t\,\vec p-\sin\beta t\,\vec q)$ and $\vec x_2=e^{\alpha t}(\sin\beta t\,\vec p+\cos\beta t\,\vec q)$. Then solve the IVP.
\end{enumerate}
\work{6.6cm}
\begin{enumerate}[resume]
\item Long run? \blank\\[4pt] If both $@a@$s became $0$? \blank\quad If both became $+1$? \blank
\end{enumerate}""",
        A=mat(A), x0=vec(u, v), a=a, b=b,
    )
    key = [
        ("a", rf"$\lambda={a}\pm{b}i$. The ${a}$ is the fade, the {b} is the pitch."),
        ("b", rf"${vec(1, '-i')}$, so $\vec p={vec(1, 0)}$, $\vec q={vec(0, -1)}$. A multiple is fine."),
        ("c", rf"$\vec x_1={e(a)}{vec(cos, sin)}$, $\vec x_2={e(a)}{vec(sin, '-' + cos)}$. $c_1={u}$, $c_2={-v}$."),
        ("", rf"$\vec x={e(a)}{vec(add((u, cos), (-v, sin)), add((u, sin), (v, cos)))}$"),
        ("d", r"Goes to $\vec 0$. Rings forever at the same size. Grows while it rings."),
    ]
    return page, key


def envelopes(r):
    A, b1 = r.randint(2, 6), r.randint(2, 6)
    N, b2 = r.randint(1, 7), r.choice([3, 4, 5])
    c, d, b3 = r.randint(1, 5), r.choice([1, 2, 3, -1, -2]), r.choice([2, 3, 4])
    n, m = r.choice([2, 3]), r.randint(2, 5)
    a, b4 = r.choice([-3, -2, 2, 3]), r.randint(2, 5)
    g = r.randint(1, 5)
    check_laplace(A * sp.sin(b1 * t), sp.Integer(A * b1) / (s**2 + b1**2))
    check_laplace(sp.Rational(N, b2) * sp.sin(b2 * t), N / (s**2 + b2**2))
    check_laplace(c * sp.cos(b3 * t) + d * sp.sin(b3 * t), (c * s + d * b3) / (s**2 + b3**2))
    check_laplace(m * t**n, m * factorial(n) / s ** (n + 1))
    check_laplace(sp.exp(a * t) * sp.sin(b4 * t), b4 / ((s - a) ** 2 + b4**2))
    check_laplace(t * sp.exp(-g * t), 1 / (s + g) ** 2)
    k, rest = r.randint(2, 5), r.randint(2, 4)
    y0 = r.choice([0, 1, 5, 6])
    y = rest + (y0 - rest) * sp.exp(-k * t)
    assert zero(y.diff(t) + k * y - k * rest) and y.subs(t, 0) == y0
    p, w = r.choice([(1, 3), (2, 1), (3, 1), (1, 1), (2, 3)])
    F = p * p + w * w
    z = w * sp.exp(-p * t) - w * sp.cos(w * t) + p * sp.sin(w * t)
    assert zero(z.diff(t) + p * z - F * sp.sin(w * t)) and z.subs(t, 0) == 0
    shift = add((1, "s"), (-a, ""))
    arg = add((w, "t"))
    page = fill(
        r"""Use only the transforms of $1,\ t^n,\ e^{at},\ \cos bt,\ \sin bt$ and $\mathcal L[y']=sY-y(0)$. Remember: \textbf{sine needs $b$ on top.}
\begin{enumerate}
\item $\mathcal L[@A@\sin @b1@t]=$ \blank\qquad\quad (b)\ $\mathcal L^{-1}\!\left[\dfrac{@N@}{s^2+@bb2@}\right]=$ \blank
\item[(c)] $\mathcal L^{-1}\!\left[\dfrac{@top@}{s^2+@bb3@}\right]=$ \blank\qquad (d)\ $\mathcal L^{-1}\!\left[\dfrac{@fact@}{s^@n1@}\right]=$ \blank
\item[(e)] Shift it: $\mathcal L^{-1}\!\left[\dfrac{@b4@}{(@shift@)^2+@bb4@}\right]=$ \blank\quad $\mathcal L^{-1}\!\left[\dfrac{1}{(s+@g@)^2}\right]=$ \blank
\end{enumerate}
\textbf{Synth envelope.} $y'+@k@y=@kr@$, $y(0)=@y0@$. Solve with Laplace. What volume does it settle at?
\work{5.4cm}
\textbf{A filter hears a sine.} $y'+@p@y=@F@\sin @arg@$, $y(0)=0$. Solve with Laplace. Which part dies out?
\work{7.6cm}""",
        A=A, b1=b1, N=N, bb2=b2**2, top=add((c, "s"), (d * b3, "")), bb3=b3**2,
        fact=m * factorial(n), n1=n + 1, b4=b4, shift=shift, bb4=b4**2, g=g,
        k=k, kr=k * rest, y0=y0, p="" if p == 1 else p, F=F, arg=arg,
    )
    top = rf"\tfrac{{{k * rest}}}{{s}}" + (f"+{y0}" if y0 else "")
    key = [
        ("a, b", rf"$\dfrac{{{A * b1}}}{{s^2+{b1**2}}}$, \quad ${add((Fraction(N, b2), rf'{chr(92)}sin {b2}t'))}$"),
        ("c, d", rf"${add((c, rf'{chr(92)}cos {b3}t'), (d, rf'{chr(92)}sin {b3}t'))}$, \quad ${m}t^{n}$"),
        ("e", rf"${e(a)}\sin {b4}t$, \quad $t{e(-g)}$"),
        ("synth", rf"$(s+{k})Y={top}$. \ $y={add((rest, ''), (y0 - rest, e(-k)))}$. Settles at {rest}."),
        ("filter", rf"$Y=\dfrac{{{F * w}}}{{(s+{p})(s^2+{w * w})}}=\dfrac{{{w}}}{{s+{p}}}+\dfrac{{{add((-w, 's'), (p * w, ''))}}}{{s^2+{w * w}}}$."),
        ("", rf"$y={add((w, e(-p)), (-w, rf'{chr(92)}cos {arg}'), (p, rf'{chr(92)}sin {arg}'))}$. The ${add((w, e(-p)))}$ dies out."),
    ]
    return page, key


def defective(r):
    (p, q), (g, h) = r.choice([((1, 2), (0, 1)), ((2, 1), (-1, 0)), ((1, -1), (0, 1)), ((1, 1), (0, 1)), ((1, 3), (0, 1))])
    lam = -r.randint(1, 4)
    N = [[-p * q, p * p], [-q * q, p * q]]
    A = [[N[0][0] + lam, N[0][1]], [N[1][0], N[1][1] + lam]]
    assert N[0][0] * g + N[0][1] * h == p and N[1][0] * g + N[1][1] * h == q
    check_system(A, [p * sp.exp(lam * t), q * sp.exp(lam * t)])
    check_system(A, [(p * t + g) * sp.exp(lam * t), (q * t + h) * sp.exp(lam * t)])
    assert p * h - q * g == 1
    page = fill(
        r"""A string damped just enough that it never wobbles gives a matrix like this:
\[\vec x\,'=@A@\vec x\]
\begin{enumerate}
\item Find the eigenvalue. am $=$ \blank\quad gm $=$ \blank\quad Defective? \blank
\item Find $\vec k$ with $(A-\lambda I)\vec k=\vec 0$, then $\vec p$ with $(A-\lambda I)\vec p=\vec k$.
\item Write the general solution.
\end{enumerate}
\work{10.2cm}
\begin{enumerate}[resume]
\item Show the two solutions are independent. (Determinant at $t=0$ is enough.)
\item Long run? There's a $t$ in there. Why doesn't it blow up?
\end{enumerate}
\work{4.2cm}""",
        A=mat(A),
    )
    square = add((1, r"\lambda^2"), (-2 * lam, r"\lambda"), (lam * lam, ""))
    key = [
        ("a", rf"${square}=0$, $\lambda={lam}$. am 2, gm 1, defective."),
        ("b", rf"$A{add((1, 'x'), (-lam, 'I'))[1:]}={mat(N)}$. $\vec k={vec(p, q)}$, $\vec p={vec(g, h)}$. Adding any multiple of $\vec k$ to $\vec p$ is fine."),
        ("c", rf"$\vec x=c_1{e(lam)}{vec(p, q)}+c_2{e(lam)}\left[t{vec(p, q)}+{vec(g, h)}\right]$"),
        ("d", rf"$\det{mat([[p, g], [q, h]])}=1\ne0$."),
        ("e", rf"Goes to $\vec0$. ${e(lam)}$ shrinks faster than $t$ grows."),
    ]
    return page, key


def ears(r):
    a, b = r.choice([(2, 1), (3, 1), (3, 2), (4, 2), (4, 1), (5, 3)])
    F = r.choice([2, 4, 6, 8])
    A = [[-a, b], [b, -a]]
    lo, hi = a - b, a + b
    D = a * a - b * b
    x = (Fraction(F * a, D), Fraction(F * b, D))
    check_system(A, [sp.Rational(v.numerator, v.denominator) for v in x], f=(F, 0))
    for lam, sign in ((-lo, 1), (-hi, -1)):
        check_system(A, [sp.exp(lam * t), sign * sp.exp(lam * t)])
    one, two = Fraction(F, 2 * lo), Fraction(F, 2 * hi)
    assert one + two == x[0] and one - two == x[1]
    half = F // 2
    page = fill(
        r"""Two linked cells, one per ear. Each leaks and gets a push from the other. A steady sound plays in ear 1 only:
\[\vec x\,'=@A@\vec x+@f@\]
\begin{enumerate}
\item Solve the homogeneous part and write $\Phi$.
\item $\vec x_p=\Phi\int\Phi^{-1}\vec f\,dt$. Go in order: $\Phi^{-1}$, times $\vec f$, integrate, times $\Phi$.
\end{enumerate}
\work{12.4cm}
\begin{enumerate}[resume]
\item General solution \blank\blank\quad Where do both cells settle? \blank
\item Check it: is $A\vec x_p+\vec f=\vec 0$? Ear 2 got no sound. Why isn't it 0?
\end{enumerate}
\work{2.4cm}""",
        A=mat(A), f=vec(F, 0),
    )
    end = vec(num(x[0]), num(x[1]))
    key = [
        ("a", rf"$\lambda=-{lo}$ with $(1,1)$, $\lambda=-{hi}$ with $(1,-1)$. \ $\Phi={mat([[e(-lo), e(-hi)], [e(-lo), '-' + e(-hi)]])}$"),
        ("b", rf"$\Phi^{{-1}}=\frac12{mat([[e(lo), e(lo)], [e(hi), '-' + e(hi)]])}$, \ $\Phi^{{-1}}\vec f={vec(add((half, e(lo))), add((half, e(hi))))}$, \ integral $={vec(add((one, e(lo))), add((two, e(hi))))}$"),
        ("", rf"$\vec x_p={end}$"),
        ("c", rf"$\vec x=c_1{e(-lo)}{vec(1, 1)}+c_2{e(-hi)}{vec(1, -1)}+{end}$. Settles at $\vec x_p$."),
        ("d", rf"$A\vec x_p=(-{F},0)$, plus $\vec f$ is $\vec 0$. Ear 2 gets pushed by ear 1."),
    ]
    return page, key


PAGES = [
    (chords, "chords", "Chords are vectors", "count rule, span, basis"),
    (subspaces, "subspaces", "Which musical sets are subspaces?", "subspace, dimension"),
    (transpose, "transpose", "Why a song in a new key is the same song", "linear T, kernel, rank-nullity"),
    (sort, "sort", "Sort the equations", "separable, linear"),
    (models, "models", "Name that model", "decay, logistic, predator-prey, resonance"),
    (string, "string", "A plucked string", "second order, long run"),
    (drummers, "drummers", "Two drummers lock in", "real eigenvalues, IVP, long run"),
    (fade, "fade", "A tone that rings and fades", "complex eigenvalues"),
    (envelopes, "envelopes", "Envelopes and vibrato", "Laplace"),
    (defective, "defective", "One eigenvector short", "repeated eigenvalue, defective"),
    (ears, "ears", "Sound in one ear", "variation of parameters"),
]


def documents(version):
    r = random.Random(1000 + version)
    head = rf"\newcommand{{\ver}}{{{version}}}" + "\n\\input{preamble.tex}\n"
    book = [head + "\\begin{document}\n{\\LARGE Linear algebra you can hear}\\par\n{\\large Candy Xie}\\par\\vspace{6pt}\n"]
    key = [head + "\\renewcommand{\\arraystretch}{1.5}\n\\begin{document}\n"
           + rf"{{\Large\bfseries KEY for version {version}. Don't open until the page is done.}}" + "\n\n"]
    pages = []
    for n, (make, link, title, topics) in enumerate(PAGES, 1):
        page, rows = make(r)
        pages.append(rf"\pg{{{n}}}{{{title}}}{{{topics}}}" + "\n" + rf"\hear{{{link}}}" + "\n" + page)
        lines = "\\\\\n".join(f"{name} & {text}" for name, text in rows)
        key.append("\\begin{minipage}{\\linewidth}\\setlength{\\parskip}{6pt}\n"
                   + rf"\pg{{{n}}}{{{title}}}{{}}" + "\n"
                   + "\\begin{tabular}{@{}>{\\bfseries}p{1.3cm}p{15.1cm}@{}}\n" + lines
                   + "\n\\end{tabular}\n\\end{minipage}\\par\\vspace{8pt}\n\n")
    book.append("\n\\newpage\n\n".join(pages) + "\n\\end{document}\n")
    key.append("\\end{document}\n")
    return "".join(book), "".join(key)


def build(tex, target):
    with tempfile.TemporaryDirectory() as temp:
        folder = pathlib.Path(temp)
        (folder / "preamble.tex").write_text((HERE / "preamble.tex").read_text())
        (folder / "a.tex").write_text(tex)
        for _ in range(2):
            result = subprocess.run(
                ["pdflatex", "-interaction=nonstopmode", "-halt-on-error", "a.tex"],
                cwd=folder, capture_output=True, text=True, errors="replace",
            )
        if result.returncode:
            raise SystemExit(target.name + "\n" + result.stdout[-1500:])
        wide = result.stdout.count("Overfull")
        target.write_bytes((folder / "a.pdf").read_bytes())
        return wide


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for version in VERSIONS:
        book, key = documents(version)
        wide = build(book, OUT / f"workbook-{version}.pdf")
        wide += build(key, OUT / f"key-{version}.pdf")
        print("version", version, "checked and built", f"({wide} wide lines)" if wide else "")


if __name__ == "__main__":
    main()
