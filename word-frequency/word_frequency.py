"""
Word Frequency Counter
======================

Reads a text file, counts its words and characters, builds a histogram
(word -> frequency) and prints the words from most to least frequent.

Usage
-----
    python word_frequency.py <file.txt>              # words, characters, frequency of each word
    python word_frequency.py <file.txt> --bars       # also draws an ASCII histogram
    python word_frequency.py <file.txt> --top 3      # only the 3 most frequent words
    cat file.txt | python word_frequency.py -        # read the text from standard input

Rules
-----
* A word is a run of letters or digits (any language: "café", "niño", "2026").
* An apostrophe or a hyphen *between* two letters/digits is part of the word,
  so "don't", "it’s" and "well-known" count as one word (same rule as
  wordcounter.net). Any other punctuation separates words and is ignored.
* Words are compared without case: "Lumu" and "lumu" are the same word.
* Characters are every character of the file except line breaks (\\n, \\r):
  letters, digits, spaces, tabs and punctuation all count. This gives the
  116 characters of the example and matches wordcounter.net.
* Words with the same frequency are listed in the order in which they first
  appear in the text, so the output is always the same for the same input.

Computational complexity
------------------------
N = characters in the text, W = words, U = unique words (U <= W <= N).

| Step                                             | Time         |
|--------------------------------------------------|--------------|
| Read the file                                    | O(N)         |
| Count characters (one pass)                      | O(N)         |
| Split into words (one pass, words cut by slices) | O(N)         |
| Build the histogram (dict, O(1) avg per word)    | O(W)         |
| Sort the U unique words by frequency             | O(U log U)   |
| Print the result                                 | O(U)         |

Total time: O(N + U log U). In the worst case (every word different) this is
O(N log N); for real texts U is much smaller than N, so it is close to linear.
Extra space: O(U) for the histogram (plus the O(N) text held in memory).

Only the Python standard library is used (Python 3.8+).
"""

import argparse
import sys

APOSTROPHES = "'’"   # straight ' and typographic ’
JOINERS = APOSTROPHES + "-"
LINE_BREAKS = "\r\n"


def count_characters(text):
    """Every character except line breaks. One pass: O(N)."""
    total = 0
    for char in text:
        if char not in LINE_BREAKS:
            total += 1
    return total


def split_words(text):
    """Return the lowercase words of the text in a single pass: O(N).

    Instead of building each word one character at a time, the loop remembers
    where the current word starts and cuts it with a slice when it ends.
    """
    words = []
    start = None          # index where the current word starts, None = outside a word
    length = len(text)
    for i, char in enumerate(text):
        if char.isalnum():
            if start is None:
                start = i
        elif (char in JOINERS and start is not None
              and i + 1 < length and text[i + 1].isalnum()):
            continue      # "don't", "well-known": the joiner stays inside the word
        elif start is not None:
            words.append(text[start:i])
            start = None
    if start is not None:
        words.append(text[start:])
    return [_normalize(word) for word in words]


def _normalize(word):
    """Lowercase and use one kind of apostrophe, so it’s == it's."""
    return word.replace("’", "'").casefold()


def build_histogram(words):
    """word -> frequency. Python dicts keep insertion order, so the keys are in
    order of first appearance. O(W)."""
    histogram = {}
    for word in words:
        histogram[word] = histogram.get(word, 0) + 1
    return histogram


def sort_by_frequency(histogram):
    """Most frequent first; ties keep first-appearance order. O(U log U)."""
    position = {word: index for index, word in enumerate(histogram)}
    return sorted(histogram.items(), key=lambda item: (-item[1], position[item[0]]))


def analyze(text):
    """Run the whole algorithm and return (words, characters, ranking)."""
    words = split_words(text)
    ranking = sort_by_frequency(build_histogram(words))
    return len(words), count_characters(text), ranking


def format_report(word_count, characters, ranking, top=None, bars=False):
    """Build the text that is printed, in the format of the example."""
    shown = ranking if top is None else ranking[:top]
    lines = [f"{word_count} words", f"{characters} characters"]
    if shown:
        lines.append("")
        width = max(len(word) for word, _ in shown) + 1     # +1 for the colon
        for word, frequency in shown:
            lines.append(f"{(word + ':').ljust(width)} {frequency}")
    if bars and shown:
        lines += ["", "Histogram"]
        width = max(len(word) for word, _ in shown)
        for word, frequency in shown:
            lines.append(f"{word.ljust(width)} | {'*' * frequency} {frequency}")
    return "\n".join(lines)


def read_text(path):
    if path == "-":
        return sys.stdin.read()
    with open(path, "r", encoding="utf-8-sig") as file:   # -sig ignores a BOM
        return file.read()


def parse_args(argv):
    parser = argparse.ArgumentParser(
        description="Count words and characters of a text file and show the frequency of each word.")
    parser.add_argument("file", help="path of the text file, or - to read from standard input")
    parser.add_argument("--bars", action="store_true", help="also draw an ASCII histogram")
    parser.add_argument("--top", type=int, metavar="N",
                        help="show only the N most frequent words")
    args = parser.parse_args(argv)
    if args.top is not None and args.top < 1:
        parser.error("--top must be 1 or greater")
    return args


def main(argv=None):
    args = parse_args(argv)
    try:
        text = read_text(args.file)
    except FileNotFoundError:
        print(f"Error: file not found: {args.file}", file=sys.stderr)
        return 1
    except IsADirectoryError:
        print(f"Error: {args.file} is a folder, not a file", file=sys.stderr)
        return 1
    except UnicodeDecodeError:
        print(f"Error: {args.file} is not a UTF-8 text file", file=sys.stderr)
        return 1

    word_count, characters, ranking = analyze(text)
    print(format_report(word_count, characters, ranking, args.top, args.bars))
    return 0


if __name__ == "__main__":
    sys.exit(main())
