---
title: Why admin passwords get hashed, and what the iteration count does
date: 2026-12-06
summary: A plain explanation of password hashing with PBKDF2, salts and iteration counts, and the trade-off behind the number.
---
A website should never store a password. It should store a hash: the output of a one-way function that is easy to compute from the password but practically impossible to reverse. When someone logs in, the server hashes what they typed and compares it to the stored value. If the stored data ever leaks, the attacker gets hashes instead of passwords, and has to guess their way back to the originals.

## Why a salt is added

Hashing alone is not enough, because the same password always produces the same hash. An attacker can then prepare a huge table of common passwords and their hashes in advance and simply look them up. A salt fixes this. It is a random value generated for each password, stored next to the hash and mixed into the calculation. Two people with the same password end up with different hashes, and the precomputed tables become useless because the attacker would need a separate one for every salt.

## What the iteration count does

Ordinary hash functions are built to be fast, which is exactly wrong for passwords. A fast hash lets someone with a stolen database try billions of guesses per second on a graphics card. PBKDF2 deals with this by repeating the hash many thousands of times on purpose. Each guess now costs the attacker the same extra work that your server does once per login, so a count in the hundreds of thousands slows an offline attack down by that same factor while barely being noticeable to a single user logging in.

OWASP's password storage guidance has recommended at least 600,000 iterations when using PBKDF2 with SHA-256. Newer designs such as Argon2 and scrypt also make each guess expensive in memory, which is harder to speed up with special hardware. PBKDF2 is still common in places like edge runtimes because the Web Crypto API supports it natively.

## The trade-off

The cost is not only paid by attackers. Every real login runs the full calculation as well, and on a platform with a small CPU time limit a very high count can make logins slow or even time out. The right number is therefore a balance between safety and what your hosting allows. It is worth testing a real login on the platform you deploy to, and lowering the count a little if it fails there, rather than assuming the highest number is always best.

## Habits that go with it

The hash is only one part of the setup. Choose a long password, since length does more than clever symbols. Keep the stored hash in an environment variable instead of the repository. Compare hashes in a way that does not leak timing differences, and limit login attempts so that guessing against the live site is slow too.
