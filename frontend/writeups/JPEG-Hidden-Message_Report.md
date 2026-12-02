---
title: Hidden Message in a JPEG
slug: jpeg-hidden-message
summary: Recover a message hidden in a JPEG by following a clue in its comment field.
topic: misc
difficulty: Easy
platform: CyLab Security Academy
cover: /assets/writeup-covers/hidden-cipher-2.svg
date: 2026-12-02
status: published
---

# Security Assessment Report — Hidden Message in a JPEG

CyLab Security Academy · Image forensics · Easy (portfolio rating)

Recover a message hidden in a JPEG by following a clue in its comment field.

## 1. Read the JPEG comment

Use the original img.jpg. The JPEG comment contains printable text encoded in Base64.

```sh
file img.jpg
```

Output:

```text
comment: "c3RlZ2hpZGU6Y0VGNmVuZHZjbVE9" (excerpt)
```

## 2. Decode both fields

The first decode names the extraction tool. Only the text after the colon needs a second decode.

```sh
clue=$(printf %s c3RlZ2hpZGU6Y0VGNmVuZHZjbVE9 | base64 -d)
printf '%s\n' "$clue"
pass=$(printf %s "${clue#*:}" | base64 -d)
```

Output:

```text
steghide:cEF6endvcmQ=
```

## 3. Extract the message

Pass the decoded password to steghide. It writes the embedded message to standard output.

```sh
steghide extract -sf img.jpg -p "$pass" -xf -
```

Output:

```text
[REDACTED]
```

The extraction succeeded. The recovered flag is withheld.
