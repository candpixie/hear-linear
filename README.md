# hear-linear


A playable website and a write-in workbook. Each page is one linear algebra or differential equations topic, done through a music or hearing problem.

## Website

The playable version is in `docs/`. It has no build step.

```
python3 -m http.server 4634 -d docs
```

Pages and questions live in `docs/pages.js`. Sound and drawing helpers are in `docs/kit.js`. Math is set with KaTeX (MIT license, in `docs/katex/`).

## Handwritten notes

Drop photos or PDFs into `notes-in/<page>/`, then run this. PDFs need poppler installed.

```
uv run --with pillow --with pillow-heif python add_notes.py
```

## Workbook pages

1. Chords are vectors: independence, span, basis
2. Which musical sets are subspaces: dimension
3. Why a song in a new key is the same song: linear maps, kernel, rank-nullity
4. Sort the equations: separable, linear
5. Name that model: decay, logistic, predator-prey, resonance
6. A plucked string: second order equations
7. Two drummers lock in: real eigenvalues
8. A tone that rings and fades: complex eigenvalues
9. Envelopes and vibrato: Laplace transforms
10. One eigenvector short: defective matrices
11. Sound in one ear: variation of parameters

The stories are simplified toy models. They are not claims about how hearing or memory works.

## Build

There are 12 versions with different numbers. Version 1 is `workbook.tex`. This builds the other 11 and checks their answers:

```
uv run --with sympy python make_versions.py
```

Version 1:

```
pdflatex workbook.tex
pdflatex key.tex
```

## Check the answers

```
uv run --with sympy python check_answers.py
```
