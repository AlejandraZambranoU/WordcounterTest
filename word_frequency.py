"""
Word Frequency Counter
----------------------
Reads a text file, counts total words and characters, builds a histogram
(word -> frequency) and prints the words sorted by number of occurrences,
from most to least frequent.

Usage:
    python word_frequency.py <file.txt>
    python word_frequency.py <file.txt> --bars   # also draws an ASCII histogram

Rules used:
    - Words are sequences of letters, digits or apostrophes; punctuation is ignored.
    - Words are compared in lowercase ("Lumu" and "lumu" are the same word).
    - Characters include letters, digits, spaces and punctuation, but not line
      breaks (this matches the 116 characters of the example).
    - Words with the same frequency keep the order in which they first appear.

Computational complexity (N = characters in the file, W = words, U = unique words):
    - Reading the file and counting characters:        O(N)
    - Splitting the text into words (one pass):        O(N)
    - Building the histogram with a dictionary:        O(W)  (each insert/update is O(1) on average)
    - Sorting the unique words by frequency:           O(U log U)
    - Printing the result:                             O(U)
    Total time:  O(N + U log U). Since U <= W <= N, this is O(N log N) in the worst
                 case, and close to linear O(N) for real texts, where U is much
                 smaller than N.
    Extra space: O(U) for the histogram, plus O(N) for the text read in memory.
"""

import sys


def read_text(path):
    """Read the whole file as text."""
    with open(path, "r", encoding="utf-8") as file:
        return file.read()


def count_characters(text):
    """Count every character except line breaks."""
    total = 0
    for char in text:
        if char != "\n" and char != "\r":
            total += 1
    return total


def split_words(text):
    """Split the text into lowercase words in a single pass over the characters."""
    words = []
    current = ""
    for char in text:
        if char.isalnum() or char == "'":
            current += char.lower()
        else:
            if current:
                words.append(current)
                current = ""
    if current:
        words.append(current)
    return words


def build_histogram(words):
    """Return a dictionary word -> frequency, in order of first appearance."""
    histogram = {}
    for word in words:
        if word in histogram:
            histogram[word] += 1
        else:
            histogram[word] = 1
    return histogram


def sort_by_frequency(histogram):
    """Sort words by frequency, descending. sorted() is stable, so ties keep
    their first-appearance order."""
    return sorted(histogram.items(), key=lambda item: item[1], reverse=True)


def print_report(words, characters, ranking, bars=False):
    print(f"{len(words)} words")
    print(f"{characters} characters")
    for word, frequency in ranking:
        print(f"{word}: {frequency}")

    if bars and ranking:
        print()
        print("Histogram")
        width = max(len(word) for word, _ in ranking)
        for word, frequency in ranking:
            print(f"{word.ljust(width)} | {'*' * frequency} {frequency}")


def main():
    if len(sys.argv) < 2:
        print("Usage: python word_frequency.py <file.txt> [--bars]")
        sys.exit(1)

    path = sys.argv[1]
    bars = "--bars" in sys.argv[2:]

    try:
        text = read_text(path)
    except FileNotFoundError:
        print(f"File not found: {path}")
        sys.exit(1)

    words = split_words(text)
    characters = count_characters(text)
    histogram = build_histogram(words)
    ranking = sort_by_frequency(histogram)
    print_report(words, characters, ranking, bars)


if __name__ == "__main__":
    main()
